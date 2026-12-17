import { container, deploy, get, patch, template } from "./kube";
import { filesFor } from "./linux";
import { goodHash } from "./shell";
import type { Seed, SimState } from "./model";

const image = "nginx:1.27-alpine";
const digest = "sha256:" + "a139d784".repeat(8);
const forensics = filesFor("audit-log-forensics");
const binaries = filesFor("verify-platform-binaries");
const docker = (s: SimState) => filesFor("dockerfile-hardening")(s, "Dockerfile") ?? "";
const securityPatch = (name: string, securityContext: object) =>
  "kubectl patch deployment/" +
  name +
  " -p '" +
  JSON.stringify(template({ containers: [{ name, securityContext }] })) +
  "'";
const policy = "pod-security.kubernetes.io/enforce";
const labels = (s: SimState) => get(s, "ns/sec-magpie", "metadata.labels") as Record<string, string> | undefined;
const labs: Omit<Seed, "track">[] = [
  {
    id: "serviceaccount-no-token",
    ns: "sec-ibis",
    title: "Remove the unused API token",
    minutes: 5,
    task: "Deployment static-site serves files and needs no API access. Create a dedicated ServiceAccount named static-site, disable automatic token mounting on that account and assign it to the Deployment.",
    resources: { "deploy/static-site": deploy("web", image, 2, {}, { serviceAccountName: "default" }) },
    hints: [
      "Create a serviceaccount and inspect it with kubectl get sa.",
      "automountServiceAccountToken is a top-level boolean on the account. Use set serviceaccount on the Deployment.",
    ],
    solution: [
      "kubectl create serviceaccount static-site",
      patch("sa/static-site", { automountServiceAccountToken: false }),
      "kubectl set serviceaccount deploy/static-site static-site",
    ],
    criteria: [
      [
        "Token policy",
        "Set automountServiceAccountToken to false on the dedicated account.",
        (s) => get(s, "sa/static-site", "automountServiceAccountToken") === false,
      ],
      [
        "Pod identity",
        "The Pod template must select the dedicated account without re-enabling token mounting.",
        (s) =>
          get(s, "deploy/static-site", "spec.template.spec.serviceAccountName") === "static-site" &&
          get(s, "deploy/static-site", "spec.template.spec.automountServiceAccountToken") !== true,
      ],
    ],
  },
  {
    id: "audit-log-forensics",
    title: "Trace a deleted Secret",
    minutes: 5,
    task: "Read the condensed events in audit.log. Identify the successful deletion of payments/db-credentials. Save the user in user, source address in source-ip and the earlier ClusterRoleBinding created by the same identity in binding.",
    files: {
      "audit.log":
        "09:51 audit-bot 192.0.2.3 delete payments/db-credentials 403\n09:53 ci-old 192.0.2.7 create clusterrolebindings/legacy-runner 201\n09:57 ci-old 192.0.2.7 delete payments/db-credentials 200",
    },
    hints: [
      "A 403 is a denied request. Look for a 2xx response.",
      "Correlate the successful delete with the earlier create event. Record the binding name without its type.",
    ],
    solution: [
      "grep db-credentials audit.log",
      "grep ci-old audit.log",
      "echo ci-old > user",
      "echo 192.0.2.7 > source-ip",
      "echo legacy-runner > binding",
    ],
    criteria: [
      ["Identity", "Use the actor of the successful deletion.", (s) => forensics(s, "user") === "ci-old"],
      ["Origin", "Use the same event for the source address.", (s) => forensics(s, "source-ip") === "192.0.2.7"],
      ["Role binding", "Look for a prior create by that actor.", (s) => forensics(s, "binding") === "legacy-runner"],
    ],
  },
  {
    id: "verify-platform-binaries",
    title: "Verify the release binaries",
    minutes: 4,
    task: "Compare the SHA-512 hashes of kubectl-a, kubectl-b and kubectl-c to the trusted kubectl.sha512 file. Record the mismatching filename alone in tampered. Remove only the mismatching file. These are simulated binaries.",
    files: { "kubectl-a": "trusted", "kubectl-b": "untrusted", "kubectl-c": "trusted", "kubectl.sha512": goodHash },
    commands: ["sha512sum", "rm"],
    hints: [
      "Read the reference digest with cat.",
      "Pass all three names to sha512sum. Compare the entire digest before removing any file.",
    ],
    solution: [
      "cat kubectl.sha512",
      "sha512sum kubectl-a kubectl-b kubectl-c",
      "echo kubectl-b > tampered",
      "rm kubectl-b",
    ],
    criteria: [
      [
        "Report",
        "Record the name of the one file whose digest differs.",
        (s) => binaries(s, "tampered") === "kubectl-b",
      ],
      ["Isolation", "Remove the mismatching copy.", (s) => binaries(s, "kubectl-b") == null],
      [
        "Trusted copies",
        "Keep both valid files and the reference digest.",
        (s) =>
          binaries(s, "kubectl-a") === "trusted" &&
          binaries(s, "kubectl-c") === "trusted" &&
          binaries(s, "kubectl.sha512") === goodHash,
      ],
    ],
  },
  {
    id: "dockerfile-hardening",
    title: "Reduce build-time risk",
    minutes: 4,
    task: "Edit Dockerfile in Vim. Pin the base to python:3.13-slim, remove the entire line that sets an example token and run as the existing app user. Preserve the user creation and command lines.",
    files: { Dockerfile: "FROM python:latest\nRUN useradd app\nENV TOKEN=example\nUSER root\nCMD python app.py" },
    hints: [
      "Use Vim line numbers to target a change.",
      ":3d deletes the third line. :%s/old/new/ replaces literal text.",
    ],
    solution: ["vim Dockerfile", ":1s/latest/3.13-slim/", ":3d", ":%s/USER root/USER app/", ":wq"],
    criteria: [
      ["Base", "Pin the specified release variant.", (s) => docker(s).startsWith("FROM python:3.13-slim\n")],
      [
        "Token",
        "Remove the credential instruction entirely.",
        (s) => !!docker(s) && !docker(s).includes("TOKEN") && !docker(s).includes("example"),
      ],
      [
        "Runtime",
        "Use the unprivileged user and retain the startup command.",
        (s) => docker(s).split("\n").slice(1).join("\n") === "RUN useradd app\nUSER app\nCMD python app.py",
      ],
    ],
  },
  {
    id: "drop-capabilities",
    ns: "sec-egret",
    title: "Keep only the required capability",
    minutes: 6,
    task: "Container gateway in Deployment gateway needs CHOWN for startup. Drop ALL capabilities, add back only CHOWN and disable privilege escalation. Preserve its image.",
    resources: {
      "deploy/gateway": deploy("gateway", image, 2, {
        securityContext: { capabilities: { add: ["NET_ADMIN", "SYS_TIME"] }, allowPrivilegeEscalation: true },
      }),
    },
    hints: [
      "Inspect spec.template.spec.containers in kubectl get deploy gateway.",
      "Use a strategic patch with a named container. Put capabilities.drop, capabilities.add and allowPrivilegeEscalation in its securityContext.",
    ],
    solution: [
      securityPatch("gateway", { capabilities: { drop: ["ALL"], add: ["CHOWN"] }, allowPrivilegeEscalation: false }),
    ],
    criteria: [
      [
        "Baseline",
        "Remove the default capabilities with drop: [ALL].",
        (s) => JSON.stringify(container(s, "gateway", "securityContext.capabilities.drop")) === '["ALL"]',
      ],
      [
        "Exception",
        "Grant exactly the startup capability.",
        (s) => JSON.stringify(container(s, "gateway", "securityContext.capabilities.add")) === '["CHOWN"]',
      ],
      [
        "Escalation",
        "Set allowPrivilegeEscalation to false and preserve the image.",
        (s) =>
          container(s, "gateway", "securityContext.allowPrivilegeEscalation") === false &&
          container(s, "gateway", "image") === image,
      ],
    ],
  },
  {
    id: "rogue-listening-service",
    title: "Retire an unexpected listener",
    minutes: 4,
    task: "A retired test service listens on port 9977 on this simulated node. Identify the service with ss, inspect systemctl status, save its executable path in binary, then stop it and disable startup.",
    processes: [{ pid: 332, name: "telemetry-relay", args: "0.0.0.0:9977", enabled: true, active: true }],
    commands: ["ss", "systemctl"],
    hints: [
      "ss -ltnp lists listening processes. Read ExecStart from the service status.",
      "systemctl disable --now NAME changes boot behavior and stops the running service.",
    ],
    solution: [
      "ss -ltnp",
      "systemctl status telemetry-relay",
      "echo /usr/local/sbin/telemetry-relay > binary",
      "systemctl disable --now telemetry-relay",
    ],
    criteria: [
      [
        "Inventory",
        "Record just the absolute executable path.",
        (s) => filesFor("rogue-listening-service")(s, "binary") === "/usr/local/sbin/telemetry-relay",
      ],
      ["Listener", "Stop the active service.", (s) => !s.processes[0].active],
      ["Boot", "Disabling the service prevents it starting at boot.", (s) => !s.processes[0].enabled],
    ],
  },
  {
    id: "pin-image-digest",
    ns: "sec-swift",
    title: "Pin the deployed artifact",
    minutes: 5,
    task: "Inspect Pod edge-0 to discover the running image ID. Save its sha256 digest including the prefix in edge. Replace the mutable tag on container edge in Deployment edge with nginx@ followed by that digest.",
    resources: {
      "deploy/edge": deploy("edge", image),
      "pod/edge-0": { status: { containerStatuses: [{ name: "edge", imageID: "nginx@" + digest }] } },
    },
    hints: [
      "Use kubectl get pod edge-0 -o json to read status.containerStatuses.",
      "A digest reference separates the repository and hash with @. Use kubectl set image.",
    ],
    solution: [
      "kubectl get pod edge-0 -o json",
      "echo " + digest + " > edge",
      "kubectl set image deploy/edge edge=nginx@" + digest,
    ],
    criteria: [
      [
        "Digest record",
        "Write the complete sha256 value without the repository.",
        (s) => filesFor("pin-image-digest")(s, "edge") === digest,
      ],
      [
        "Pinned image",
        "Reference the exact running digest.",
        (s) => container(s, "edge", "image") === "nginx@" + digest,
      ],
    ],
  },
  {
    id: "pod-security-restricted",
    ns: "sec-magpie",
    title: "Prepare for restricted admission",
    minutes: 6,
    task: "Deployment web already drops all capabilities and disables escalation. Set runAsNonRoot to true and seccompProfile.type to RuntimeDefault on its Pod template. Enforce the restricted Pod Security Standard on namespace sec-magpie. Preserve both replicas.",
    resources: {
      "ns/sec-magpie": { metadata: { labels: {} } },
      "deploy/web": deploy("web", "nginxinc/nginx-unprivileged:1.27", 2, {
        securityContext: { capabilities: { drop: ["ALL"] }, allowPrivilegeEscalation: false },
      }),
    },
    hints: [
      "Patch spec.template.spec.securityContext on the Deployment.",
      "The namespace label pod-security.kubernetes.io/enforce selects the enforced profile.",
    ],
    solution: [
      patch(
        "deploy/web",
        template({ securityContext: { runAsNonRoot: true, seccompProfile: { type: "RuntimeDefault" } } }),
      ),
      "kubectl label namespace sec-magpie " + policy + "=restricted",
    ],
    criteria: [
      [
        "Pod identity",
        "Require runAsNonRoot at the Pod level.",
        (s) => get(s, "deploy/web", "spec.template.spec.securityContext.runAsNonRoot") === true,
      ],
      [
        "System calls",
        "Select the runtime's default seccomp profile.",
        (s) => get(s, "deploy/web", "spec.template.spec.securityContext.seccompProfile.type") === "RuntimeDefault",
      ],
      [
        "Enforcement",
        "Set the enforce label on the namespace while retaining both replicas.",
        (s) => labels(s)?.[policy] === "restricted" && get(s, "deploy/web", "spec.replicas") === 2,
      ],
    ],
  },
];
export const cks: Seed[] = labs.map((l) => ({ ...l, track: "cks" }));
