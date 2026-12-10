import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import type { Progress, QuestionMeta, Track } from "../api";
import { cka } from "../fixtures";

const questions: QuestionMeta[] = [
  {
    id: "rbac-viewer", title: "Grant read-only RBAC access", domain: "security", difficulty: "easy",
    type: "task", minutes: 6, environment: "base", driver: "kind", tags: ["rbac", "clusterrole"], track: "cka", points: 4, hints: 2,
  },
  {
    id: "netpol-db", title: "Restrict database ingress traffic", domain: "networking", difficulty: "medium",
    type: "task", minutes: 8, environment: "base", driver: "kind", tags: ["networkpolicy", "dns"], track: "cka", points: 6, hints: 2,
  },
  {
    id: "kubelet-down", title: "Repair a NotReady worker node", domain: "troubleshooting", difficulty: "hard",
    type: "task", minutes: 10, environment: "base", driver: "kind", tags: ["kubelet", "systemd"], track: "cka", points: 8, hints: 3,
  },
];

const richTrack: Track = {
  ...cka,
  domains: [
    { id: "security", title: "Cluster Architecture & RBAC", weight: 25, summary: "Permissions and API" },
    { id: "networking", title: "Services & Networking", weight: 35, summary: "Policies and DNS" },
    { id: "troubleshooting", title: "Troubleshooting", weight: 40, summary: "Nodes and pods" },
  ],
  questions,
};

const trackProgress: Progress = {
  track: "cka",
  readiness: 33,
  passPercent: 66,
  attempts: 3,
  domains: [
    { id: "security", title: "Cluster Architecture & RBAC", weight: 25, questions: 1, attempted: 1, solved: 1, mastery: 100 },
    { id: "networking", title: "Services & Networking", weight: 35, questions: 1, attempted: 1, solved: 0, mastery: 50 },
    { id: "troubleshooting", title: "Troubleshooting", weight: 40, questions: 1, attempted: 0, solved: 0, mastery: 0 },
  ],
  questions: {
    "rbac-viewer": { best: 1, latest: 1, attempts: 1, last: "2026-01-01T00:00:00Z" },
    "netpol-db": { best: 0.5, latest: 0.5, attempts: 2, last: "2026-01-01T00:00:00Z" },
  },
  exams: [],
  recommendations: [],
};

const server = { track: richTrack, progress: trackProgress };

vi.mock("../api", async (original) => ({
  ...(await original<typeof import("../api")>()),
  api: {
    config: async () => ({ version: "test", user: "", maxTerminals: 4 }),
    track: async () => server.track,
    progress: async () => server.progress,
  },
}));

import { TrackPage } from "./Track";

const open = (path = "/t/cka") => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/t/:track" element={<TrackPage />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => {
  server.track = richTrack;
  server.progress = trackProgress;
});
afterEach(cleanup);

describe("TrackPage search and filters", () => {
  it("renders tag pills on question rows and announces total count", async () => {
    open();
    expect(await screen.findByText("Grant read-only RBAC access")).toBeTruthy();
    expect(screen.getByText("Restrict database ingress traffic")).toBeTruthy();
    expect(screen.getByText("Repair a NotReady worker node")).toBeTruthy();

    // Compact tag pills rendered on question rows.
    const rbacLink = screen.getByRole("link", { name: /Grant read-only RBAC access/ });
    expect(rbacLink.textContent).toContain("rbac");
    expect(rbacLink.textContent).toContain("clusterrole");

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("3 questions");
  });

  it("filters by free-text search across title, id, domain and tags", async () => {
    open();
    const search = await screen.findByRole("searchbox", { name: "Search questions" });

    // By ID
    fireEvent.change(search, { target: { value: "kubelet-down" } });
    expect(screen.getByRole("status").textContent).toBe("Showing 1 of 3 questions");
    expect(screen.getByText("Repair a NotReady worker node")).toBeTruthy();
    expect(screen.queryByText("Grant read-only RBAC access")).toBeNull();
    // Non-matching domains are hidden while filtered.
    expect(screen.queryByRole("heading", { name: "Services & Networking" })).toBeNull();

    // By tag
    fireEvent.change(search, { target: { value: "networkpolicy" } });
    expect(screen.getByText("Restrict database ingress traffic")).toBeTruthy();
    expect(screen.queryByText("Repair a NotReady worker node")).toBeNull();

    // By domain title
    fireEvent.change(search, { target: { value: "Cluster Architecture" } });
    expect(screen.getByText("Grant read-only RBAC access")).toBeTruthy();
    expect(screen.queryByText("Restrict database ingress traffic")).toBeNull();

    // Clear search button resets query.
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("status").textContent).toBe("3 questions");
  });

  it("filters by status (all / unsolved / solved), difficulty and tag", async () => {
    open();
    await screen.findByText("Grant read-only RBAC access");

    const statusSelect = screen.getByLabelText("Filter by status");
    fireEvent.change(statusSelect, { target: { value: "solved" } });
    expect(screen.getByRole("status").textContent).toBe("Showing 1 of 3 questions");
    expect(screen.getByText("Grant read-only RBAC access")).toBeTruthy();
    expect(screen.queryByText("Restrict database ingress traffic")).toBeNull();

    fireEvent.change(statusSelect, { target: { value: "unsolved" } });
    expect(screen.getByRole("status").textContent).toBe("Showing 2 of 3 questions");
    expect(screen.queryByText("Grant read-only RBAC access")).toBeNull();
    expect(screen.getByText("Restrict database ingress traffic")).toBeTruthy();
    expect(screen.getByText("Repair a NotReady worker node")).toBeTruthy();

    const diffSelect = screen.getByLabelText("Filter by difficulty");
    fireEvent.change(diffSelect, { target: { value: "hard" } });
    expect(screen.getByRole("status").textContent).toBe("Showing 1 of 3 questions");
    expect(screen.getByText("Repair a NotReady worker node")).toBeTruthy();
    expect(screen.queryByText("Restrict database ingress traffic")).toBeNull();

    fireEvent.change(statusSelect, { target: { value: "all" } });
    fireEvent.change(diffSelect, { target: { value: "all" } });
    const tagSelect = screen.getByLabelText("Filter by tag");
    fireEvent.change(tagSelect, { target: { value: "dns" } });
    expect(screen.getByRole("status").textContent).toBe("Showing 1 of 3 questions");
    expect(screen.getByText("Restrict database ingress traffic")).toBeTruthy();
  });

  it("shows empty state with Clear filters button when zero results match and reads initial URL params", async () => {
    open("/t/cka?difficulty=hard&status=solved");
    expect(await screen.findByRole("heading", { name: "No matching questions" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Showing 0 of 3 questions");

    const clearButtons = screen.getAllByRole("button", { name: "Clear filters" });
    fireEvent.click(clearButtons[clearButtons.length - 1]);
    expect(screen.queryByRole("heading", { name: "No matching questions" })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("3 questions");
    expect(screen.getByText("Grant read-only RBAC access")).toBeTruthy();
    expect(screen.getByText("Repair a NotReady worker node")).toBeTruthy();
  });
});
