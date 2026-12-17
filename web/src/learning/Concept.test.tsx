import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Concept, concepts } from "./Concept";

afterEach(cleanup);

const tracks = import.meta.glob<string>("../../../content/*/track.yaml", { eager: true, import: "default", query: "?raw" });
const examples = Object.entries(concepts).flatMap(([track, lessons]) =>
  Object.entries(lessons).map(([domain, item]) => ({ track, domain, item })));

describe("interactive lessons", () => {
  it("provides an individual diagram, question and source for each shipped domain", () => {
    const expected = Object.values(tracks).flatMap((yaml) => {
      const track = yaml.match(/^id: (\S+)/m)?.[1];
      return [...yaml.matchAll(/^  - id: (\S+)/gm)].map(([, domain]) => track + "/" + domain);
    });
    expect(expected).toHaveLength(36);
    expect(examples.map(({ track, domain }) => track + "/" + domain).sort()).toEqual(expected.sort());
    expect(new Set(examples.map(({ item }) => item.title)).size).toBe(expected.length);
    expect(new Set(examples.map(({ item }) => item.question)).size).toBe(expected.length);
    expect(new Set(examples.map(({ item }) => item.nodes.map(([, label]) => label).join("/"))).size).toBe(expected.length);
  });

  it.each(examples)("lets learners explore $track/$domain and retry a check", ({ track, domain, item }) => {
    render(<Concept track={track} domain={domain} />);
    const source = screen.getByRole("link", { name: item.source[0] });
    expect(source.getAttribute("href")).toBe(item.source[1]);
    expect(new URL(item.source[1]).protocol).toBe("https:");
    const parts = screen.getByRole("figure").querySelectorAll("button");
    expect(parts.length).toBe(3);
    item.nodes.forEach(([, label, , detail], i) => {
      expect(parts[i].textContent).toContain(label);
      fireEvent.click(parts[i]);
      expect(screen.getByText(detail)).toBeTruthy();
      expect(parts[i].getAttribute("aria-pressed")).toBe("true");
    });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: item.options[1 - item.correct] }));
    expect(status.textContent).toContain("Try again.");
    fireEvent.click(screen.getByRole("button", { name: item.options[item.correct] }));
    expect(status.textContent).toContain("Correct.");
    expect(status.textContent).toContain(item.why);
  });

  it("resets the example when navigating between identically named domains", () => {
    const { rerender } = render(<Concept track="cka" domain="services-networking" />);
    fireEvent.click(screen.getByRole("button", { name: "app=web" }));
    expect(screen.getByRole("status").textContent).toContain("Try again.");
    rerender(<Concept track="ckad" domain="services-networking" />);
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("leaves custom lessons without a diagram readable", () => {
    const { container } = render(<Concept track="linux" domain="custom" />);
    expect(container.children.length).toBe(0);
  });
});
