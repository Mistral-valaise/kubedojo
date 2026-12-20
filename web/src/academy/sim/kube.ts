import { edit } from "./vim";
import { fail, type Resource, type Seed, type SimEvent, type SimState } from "./model";

export function parseCpuMilli(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? Math.round(value * 1000) : null;
  if (typeof value !== "string") return null;
  const match = /^(\d+(?:\.\d+)?)(n|u|m|k)?$/.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return null;
  const unit = match[2] ?? "";
  if (unit === "m") return Math.round(amount);
  if (unit === "u") return Math.round(amount / 1000);
  if (unit === "n") return Math.round(amount / 1_000_000);
  if (unit === "k") return Math.round(amount * 1_000_000);
  return Math.round(amount * 1000);
}

export function deploy(
  name: string,
  image: string,
  replicas = 2,
  extra: Resource = {},
  pod: Resource = {},
  labels: Resource = { app: name },
): Resource {
  return {
    spec: { replicas, template: { metadata: { labels }, spec: { containers: [{ name, image, ...extra }], ...pod } } },
  };
}
export function service(selector: Resource, port = 80, targetPort = 80, type = "ClusterIP"): Resource {
  return { spec: { type, selector, ports: [{ port, targetPort }] } };
}
export function get(s: SimState, key: string, field: string) {
  let obj: unknown = s.resources[key];
  for (const part of field.split(".")) {
    if (!obj || typeof obj !== "object" || !Object.hasOwn(obj, part)) return undefined;
    obj = (obj as Resource)[part];
  }
  return obj;
}
export function container(s: SimState, name: string, field: string) {
  return get(s, "deploy/" + name, "spec.template.spec.containers.0." + field);
}
export function patch(key: string, body: Resource) {
  return "kubectl patch " + key + " --type=merge -p '" + JSON.stringify(body) + "'";
}
export function template(spec: Resource) {
  return { spec: { template: { spec } } };
}
function isObject(v: unknown): v is Resource {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function validate(v: unknown, depth = 0) {
  if (depth > 16) fail("Patch too deep.");
  if (v && typeof v === "object")
    for (const [key, value] of Object.entries(v)) {
      if (["__proto__", "constructor", "prototype", "toString", "valueOf"].includes(key)) fail("Invalid field.");
      validate(value, depth + 1);
    }
}
export function saveResource(s: SimState, key: string, raw: string) {
  const data = JSON.parse(raw);
  if (!isObject(data) || !Object.hasOwn(s.resources, key)) fail("Expected a JSON resource.");
  validate(data);
  s.resources[key] = data;
}

function merge(base: Resource, patch: Resource, strategic: boolean) {
  for (const [k, v] of Object.entries(patch)) {
    const prev = base[k];
    if (v === null) delete base[k];
    else if (isObject(prev) && isObject(v)) merge(prev, v, strategic);
    else if (strategic && Array.isArray(prev) && Array.isArray(v) && ["containers", "env"].includes(k)) {
      for (const row of v) {
        if (!isObject(row) || !row.name) fail("Use a named item for a strategic patch.");
        const existing = prev.find((r) => r.name === row.name);
        if (existing) merge(existing, row, true);
        else prev.push(row);
      }
    } else base[k] = v;
  }
}
const aliases: Record<string, string> = {
  nodes: "node",
  no: "node",
  deployment: "deploy",
  deployments: "deploy",
  service: "svc",
  services: "svc",
  pods: "pod",
  po: "pod",
  namespaces: "ns",
  namespace: "ns",
  configmaps: "cm",
  configmap: "cm",
  serviceaccount: "sa",
  serviceaccounts: "sa",
  persistentvolumeclaim: "pvc",
  persistentvolumeclaims: "pvc",
  persistentvolume: "pv",
  persistentvolumes: "pv",
  jobs: "job",
  cj: "cronjob",
  cronjobs: "cronjob",
  events: "event",
  ev: "event",
};
function formatEventsTable(items: SimEvent[]) {
  const cols = ["TYPE", "REASON", "OBJECT", "MESSAGE"];
  const rows = items.map((e) => [e.type, e.reason, e.object, e.message]);
  const widths = [0, 1, 2].map((i) => Math.max(cols[i].length, ...rows.map((r) => r[i].length)));
  const row = (r: string[]) => r.map((c, i) => (i < 3 ? c.padEnd(widths[i]) : c)).join("   ");
  return [row(cols), ...rows.map(row)].join("\n");
}
function formatDescribeEvents(items: SimEvent[]) {
  if (!items.length) return "Events:           <none>";
  const cols = ["Type", "Reason", "From", "Message"];
  const rows = items.map((e) => [e.type, e.reason, e.from ?? "default-scheduler", e.message]);
  const widths = [0, 1, 2].map((i) => Math.max(cols[i].length, ...rows.map((r) => r[i].length)));
  const row = (r: string[]) => "  " + r.map((c, i) => (i < 3 ? c.padEnd(widths[i]) : c)).join("   ");
  const rule = cols.map((c, i) => "-".repeat(c.length).padEnd(i < 3 ? widths[i] : c.length));
  return ["Events:", row(cols), "  " + rule.join("   "), ...rows.map(row)].join("\n");
}
function alias(n: string) {
  return Object.hasOwn(aliases, n) ? aliases[n] : n;
}
function assignments(pairs: string[]) {
  const result: Resource = {};
  for (const item of pairs) {
    const i = item.indexOf("=");
    if (i <= 0) fail("Expected KEY=VALUE");
    const key = item.slice(0, i);
    validate({ [key]: true });
    result[key] = item.slice(i + 1);
  }
  return result;
}
export function kube(s: SimState, args: string[], seed: Seed): string {
  const pos: string[] = [];
  const flags = new Map<string, string>();
  const literals: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith("-")) {
      pos.push(a);
      continue;
    }
    const eq = a.indexOf("=");
    const flag = eq < 0 ? a : a.slice(0, eq);
    const bool = ["--overwrite", "--previous", "--show-labels"].includes(flag) || (pos[0] === "logs" && flag === "-p");
    if (
      !bool &&
      ![
        "-n",
        "--namespace",
        "-o",
        "--output",
        "-p",
        "--patch",
        "--type",
        "-c",
        "--container",
        "-f",
        "--replicas",
        "--requests",
        "--from-literal",
        "--from",
        "--external-name",
        "--cpu",
        "--cpu-percent",
        "--min",
        "--max",
        "-l",
        "--selector",
      ].includes(flag)
    )
      fail("Unsupported flag: " + flag);
    const value = eq >= 0 ? a.slice(eq + 1) : bool ? "true" : args[++i];
    if (value == null) fail("Missing value for " + flag);
    if (flag === "--from-literal") literals.push(value);
    flags.set(flag, value);
  }
  const ns = flags.get("-n") ?? flags.get("--namespace") ?? s.namespace;
  if (ns !== s.namespace) fail("This lab uses namespace " + s.namespace + ".");
  const op = pos.shift();
  if (op === "config" && seed.id === "kubeconfig-contexts") {
    if (pos[0] === "current-context") return "fleet-west";
    if (pos[0] === "get-contexts")
      return flags.get("-o") === "name"
        ? "fleet-east\nfleet-west\nstaging"
        : "CURRENT   NAME\n          fleet-east\n*         fleet-west\n          staging";
  }
  const mode = op === "set" || op === "rollout" ? pos.shift() : undefined;
  const [kind, inlineName] = (pos.shift() ?? "").split("/");
  const type = alias(kind);
  const name = inlineName ?? pos.shift();
  const key = type + "/" + name;
  const data = s.resources[key];
  const status = () => seed.status?.(s) ?? "";
  const events = () => seed.events?.(s) ?? [];
  const apply = (body: Resource, strategic = false) => {
    if (!data) fail(key + " not found");
    validate(body);
    if (type === "pv" || type === "pod") fail("This resource is read-only in the simulation.");
    if (type === "pvc" && body.spec) fail("Delete and recreate this claim from its manifest.");
    merge(data, body, strategic);
    return key + " configured";
  };
  if (op === "edit" && data) {
    if (type === "pvc" || type === "pv" || type === "pod") fail("This resource is read-only in the simulation.");
    s.vim = { path: key, lines: JSON.stringify(data, null, 2).split("\n"), resource: true };
    return "Editing simulated resource as JSON.\n" + edit(s, ":p");
  }
  if (op === "get" || op === "describe") {
    const rows = Object.entries(s.resources).filter(([id]) => (name ? id === key : id.startsWith(type + "/")));
    const out = flags.get("-o") ?? flags.get("--output");
    if (type === "pod" && !rows.length) {
      const selector = flags.get("-l") ?? flags.get("--selector");
      const lines: string[] = [];
      const described: string[] = [];
      for (const id of Object.keys(s.resources).filter((id) => id.startsWith("deploy/"))) {
        const labels = get(s, id, "spec.template.metadata.labels");
        const tags = isObject(labels) ? Object.entries(labels).map(([k, v]) => k + "=" + v) : [];
        if (selector && !selector.split(",").every((t) => tags.includes(t))) continue;
        const replicas = Number(get(s, id, "spec.replicas"));
        const app = id.slice(7);
        const reason =
          status() || (String(container(s, app, "image")).includes("missing") ? "ImagePullBackOff" : "Running");
        const nodeSelector = get(s, id, "spec.template.spec.nodeSelector");
        const selectors = isObject(nodeSelector) ? Object.entries(nodeSelector).map(([k, v]) => k + "=" + v) : [];
        const containers = get(s, id, "spec.template.spec.containers");
        const containerList = Array.isArray(containers) ? containers.filter(isObject) : [];
        for (let i = 0; i < Math.min(replicas, 20); i++) {
          const pod = app + "-" + i;
          if (name && name !== pod) continue;
          const podStatus = reason.startsWith(pod) ? reason.slice(pod.length).trim() : reason;
          lines.push(pod + "   " + podStatus + "   " + tags.join(","));
          if (op === "describe") {
            const podEvents = events().filter((e) => e.object === "pod/" + pod);
            const block = [
              "Name:             " + pod,
              "Namespace:        " + ns,
              "Status:           " + podStatus,
              "Labels:           " + (tags.length ? tags.join(",") : "<none>"),
              "Node-Selectors:   " + (selectors.length ? selectors.join(",") : "<none>"),
              "Containers:",
            ];
            for (const c of containerList) {
              block.push("  " + String(c.name ?? app) + ":");
              block.push("    Image:        " + String(c.image ?? ""));
              const reqs = isObject(c.resources) && isObject(c.resources.requests) ? c.resources.requests : null;
              if (reqs && Object.keys(reqs).length) {
                block.push("    Requests:");
                for (const [rk, rv] of Object.entries(reqs)) block.push("      " + rk + ":        " + String(rv));
              }
            }
            block.push(formatDescribeEvents(podEvents));
            described.push(block.join("\n"));
          }
        }
      }
      if (op === "describe" && described.length) return described.join("\n\n");
      if (lines.length) return "NAME   STATUS   LABELS\n" + lines.join("\n");
    }
    if (type === "event" && !rows.length) {
      const evs = events();
      if (evs.length) return out === "json" || out === "yaml" ? JSON.stringify({ items: evs }, null, 2) : formatEventsTable(evs);
      if (status()) return status();
    }
    if (!rows.length) fail((name ? key : type) + " not found in " + ns);
    if (out === "name") return rows.map(([id]) => id).join("\n");
    const items = rows.map(([id, r]) => ({
      metadata: { name: id.split("/")[1], ...(isObject(r.metadata) ? r.metadata : {}) },
      ...Object.fromEntries(Object.entries(r).filter(([k]) => k !== "metadata")),
    }));
    if (out === "json" || out === "yaml") return JSON.stringify(name ? items[0] : { items }, null, 2);
    return [...rows.map(([id, r]) => id + "  " + JSON.stringify(r, null, 2)), status()].filter(Boolean).join("\n");
  }
  if (op === "logs") {
    const logs = get(s, key, "logs") ?? get(s, "pod/" + kind, "logs");
    if (typeof logs !== "string") fail("No logs available. Use kubectl get pods.");
    return logs;
  }
  if (op === "apply" || (op === "create" && flags.has("-f"))) {
    const file = flags.get("-f");
    if (file !== "claim.json" || seed.id !== "pvc-pending-mismatch") fail("Expected -f claim.json");
    if (s.resources["pvc/ledger-data"]) fail("The claim already exists.");
    const claim = JSON.parse(s.files["/opt/course/pvc-pending-mismatch/claim.json"]);
    validate(claim);
    if (claim.kind !== "PersistentVolumeClaim" || claim.metadata?.name !== "ledger-data" || !claim.spec)
      fail("Invalid claim");
    s.resources["pvc/ledger-data"] = claim;
    return "persistentvolumeclaim/ledger-data created";
  }
  if (op === "delete" && seed.id === "pvc-pending-mismatch" && key === "pvc/ledger-data" && data) {
    delete s.resources[key];
    return key + " deleted";
  }
  if (op === "create") {
    if (type === "svc" && name === "externalname") {
      const svc = "svc/" + pos[0];
      if (!pos[0] || !flags.get("--external-name") || s.resources[svc])
        fail("Specify a new service and --external-name");
      s.resources[svc] = { spec: { type: "ExternalName", externalName: flags.get("--external-name") } };
      return svc + " created";
    }
    if (!name || data) fail("Specify a new resource name.");
    if (type === "sa") s.resources[key] = {};
    else if (type === "cm") s.resources[key] = { data: assignments(literals) };
    else fail("Supported creation: sa, configmap, service externalname or -f claim.json.");
    return key + " created";
  }
  if (!data) fail(key + " not found. Try kubectl get " + (type || "deployments"));
  if (op === "patch") {
    const json = JSON.parse(flags.get("-p") ?? flags.get("--patch") ?? "null");
    if (!isObject(json)) fail("Provide a JSON object after -p");
    const format = flags.get("--type") ?? "strategic";
    if (!["merge", "strategic"].includes(format)) fail("Use merge or strategic patch.");
    return apply(json, format === "strategic");
  }
  if (op === "label") {
    const labels = assignments(pos);
    if (!flags.has("--overwrite") && Object.keys(labels).some((k) => get(s, key, "metadata.labels." + k) !== undefined))
      fail("Use --overwrite to replace a label.");
    return apply({ metadata: { labels } });
  }
  if (op === "scale" && type === "deploy") {
    const replicas = Number(flags.get("--replicas"));
    if (!Number.isInteger(replicas) || replicas < 0) fail("Specify --replicas=N");
    return apply({ spec: { replicas } });
  }
  if (op === "autoscale" && type === "deploy") {
    const target = flags.get("--cpu")?.replace("%", "") ?? flags.get("--cpu-percent");
    if (
      !flags.has("--max") ||
      !target ||
      ![flags.get("--min") ?? 1, flags.get("--max"), target].every(
        (v) => Number.isSafeInteger(Number(v)) && Number(v) > 0,
      )
    )
      fail("Specify --min, --max and --cpu=60%");
    s.resources["hpa/" + name] = {
      spec: {
        minReplicas: Number(flags.get("--min") ?? 1),
        maxReplicas: Number(flags.get("--max")),
        targetCPUUtilizationPercentage: Number(target),
      },
    };
    return "horizontalpodautoscaler/" + name + " created";
  }
  if (op === "rollout" && type === "deploy") {
    if (mode === "status") return status() || key + " reconciled";
    if (mode === "history") return "Revision 1: nginx:1.26-alpine\nRevision 2: " + container(s, name, "image");
    if (mode === "undo" && seed.id === "rollout-rollback-strategy")
      return apply(template({ containers: [{ name, image: "nginx:1.26-alpine" }] }), true);
  }
  if (op === "set" && mode === "selector" && type === "svc") {
    if (!isObject(data.spec)) fail("Missing spec");
    data.spec.selector = assignments(pos.join(",").split(","));
    return key + " selector updated";
  }
  if (op === "set" && type === "deploy") {
    const cname = container(s, name, "name");
    const change = (fields: Resource) => apply(template({ containers: [{ name: cname, ...fields }] }), true);
    if (mode === "image") {
      const values = assignments(pos);
      const image = values[String(cname)] ?? values["*"];
      if (!image) fail("Use " + cname + "=IMAGE");
      return change({ image });
    }
    if (mode === "resources")
      return change({ resources: { requests: assignments((flags.get("--requests") ?? "").split(",")) } });
    if (mode === "env") {
      const from = flags.get("--from");
      if (from) {
        const cm = from.replace(/^configmap\//, "cm/");
        const values = s.resources[cm]?.data;
        if (!isObject(values)) fail("ConfigMap not found.");
        return change({
          env: Object.keys(values).map((k) => ({
            name: k,
            valueFrom: { configMapKeyRef: { name: cm.split("/")[1], key: k } },
          })),
        });
      }
      return change({ env: Object.entries(assignments(pos)).map(([name, value]) => ({ name, value })) });
    }
    if (mode === "serviceaccount" && pos[0]) return apply(template({ serviceAccountName: pos[0] }));
  }
  return fail("Unsupported kubectl operation. Type help.");
}
