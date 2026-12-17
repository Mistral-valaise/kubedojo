import { fail, type SimState } from "./model";

export const vimHelp =
  "Vim subset: :%s/old/new/g (literal, optional ^ or $ anchor), :2s/old/new/, :2d, i to insert a line, Esc, :w, :wq, :q!. Type :p to print.";

export function edit(s: SimState, text: string) {
  const v = s.vim!;
  const cmd = text.trim();
  if (v.insert !== undefined) {
    if (/^(esc|<esc>)$/i.test(cmd)) delete v.insert;
    else v.lines.splice(v.insert++, 0, text);
  } else if (cmd === "i" || cmd === "o" || cmd === "Go") {
    v.insert = cmd === "i" ? 0 : v.lines.length;
  } else if ([":wq", ":x", ":w", ":q!", ":q"].includes(cmd)) {
    const data = v.lines.join("\n");
    if (cmd === ":q" && data !== (v.resource ? JSON.stringify(s.resources[v.path], null, 2) : (s.files[v.path] ?? "")))
      fail("Unsaved changes. Use :wq or :q!");
    if (!v.resource && ![":q!", ":q"].includes(cmd)) s.files[v.path] = data;
    if (cmd !== ":w") delete s.vim;
    return v.path + (cmd.startsWith(":q") ? " closed" : " written");
  } else if (/^:\d+d$/.test(cmd)) {
    const n = Number(cmd.slice(1, -1));
    if (n < 1 || n > v.lines.length) fail("Invalid line number");
    v.lines.splice(n - 1, 1);
  } else if (/^:(%|\d+)?s[^a-zA-Z0-9]/.test(cmd)) {
    const [, range, delimiter, rest] = cmd.match(/^:(%|\d+)?s(.)(.*)$/)!;
    const [search, value, flag, extra] = rest.split(delimiter);
    if (!search || value === undefined || extra !== undefined || (flag && flag !== "g")) fail(vimHelp);
    const from = search.replace(/^\^/, "").replace(/\$$/, "");
    const start = search.startsWith("^");
    const end = search.endsWith("$");
    if (!from) fail("Enter a nonempty search string.");
    let matched = false;
    v.lines = v.lines.map((line, i) => {
      if (range !== "%" && i + 1 !== Number(range || 1)) return line;
      if (
        !line.includes(from) ||
        (start && !line.startsWith(from)) ||
        (end && !line.endsWith(from)) ||
        (start && end && line !== from)
      )
        return line;
      matched = true;
      if (end) return line.slice(0, -from.length) + value;
      if (flag === "g" && !start) {
        const parts = line.split(from);
        if (parts.length * value.length > 32768) fail("Replacement too large.");
        return parts.join(value);
      }
      return line.replace(from, () => value);
    });
    if (!matched) fail("Pattern not found. Use literal text.");
  } else if (cmd !== ":p") return vimHelp;
  return (
    v.lines.map((l, i) => i + 1 + "  " + l).join("\n") +
    "\n" +
    (v.insert == null ? vimHelp : "-- INSERT -- (type Esc on its own line)")
  );
}
