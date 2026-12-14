"""Build the static Kube Dojo Academy bundle from reviewed lessons and question banks (AC-01..AC-05)."""
from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent
CONTENT = REPO / "content"
PUBLIC = ROOT / "public"

# 26 certification lessons (KCNA 4 + KCSA 6 + CKA 5 + CKAD 5 + CKS 6) + 4 Linux/Vim fundamentals = 30 Pareto lessons.
CURATED_LINUX_LESSONS = [
    "shell-navigation",
    "vim",
    "pipes-transformations",
    "incident-troubleshooting",
]

TRACK_ORDER = ["kcna", "kcsa", "cka", "ckad", "cks", "linux"]

# Interactive stepped architecture diagrams per lesson / domain.
DIAGRAMS: dict[str, dict[str, Any]] = {
    "cka/workloads-scheduling": {
        "title": "Kubernetes Pod Scheduling Pipeline",
        "kind": "scheduling",
        "steps": [
            {
                "node": "kubectl",
                "label": "1. Apply Manifest",
                "detail": "Deployment spec declares desired replicas, CPU/memory requests, nodeSelector, tolerations, and topologySpreadConstraints.",
            },
            {
                "node": "apiserver",
                "label": "2. Validate & Persist",
                "detail": "kube-apiserver authenticates, runs admission webhooks (PodSecurity, LimitRange), and writes an unbound Pod (spec.nodeName empty) to etcd.",
            },
            {
                "node": "filter",
                "label": "3. Scheduler Filter",
                "detail": "kube-scheduler eliminates infeasible nodes: insufficient CPU/memory requests, unmatched nodeSelector/affinity, or untolerated NoSchedule taints.",
            },
            {
                "node": "score",
                "label": "4. Scheduler Score",
                "detail": "Surviving nodes are ranked by resource balance, pod anti-affinity, and topologySpreadConstraints (maxSkew: 1); highest score wins.",
            },
            {
                "node": "kubelet",
                "label": "5. Bind & Start",
                "detail": "Scheduler writes Pod.spec.nodeName via Binding API. Target kubelet pulls the image, starts containers, enforces cgroup limits, and runs readiness/liveness probes.",
            },
            {
                "node": "hpa",
                "label": "6. Observe & Autoscale",
                "detail": "metrics-server feeds utilization vs. requests to HPA, which adjusts Deployment replicas; QoS (Guaranteed > Burstable > BestEffort) governs eviction under pressure.",
            },
        ],
    },
    "control-loop": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
            {
                "node": "desired",
                "label": "1. Desired State",
                "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3).",
            },
            {
                "node": "observe",
                "label": "2. Observe Cluster",
                "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift.",
            },
            {
                "node": "act",
                "label": "3. Diff & Reconcile",
                "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired.",
            },
            {
                "node": "status",
                "label": "4. Report Status",
                "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability.",
            },
        ],
    },
    "security": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
            {
                "node": "authn",
                "label": "1. Authentication",
                "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected.",
            },
            {
                "node": "authz",
                "label": "2. RBAC Authorization",
                "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace.",
            },
            {
                "node": "admission",
                "label": "3. Admission & PSA",
                "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence.",
            },
            {
                "node": "runtime",
                "label": "4. Runtime Isolation",
                "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius.",
            },
        ],
    },
    "networking": {
        "title": "Ingress, Service & Pod Traffic Path",
        "kind": "networking",
        "steps": [
            {
                "node": "ingress",
                "label": "1. Edge Ingress / TLS",
                "detail": "Ingress controller (e.g. Traefik/NGINX) terminates TLS, matches exact Host/Path rules, and rejects unknown hosts.",
            },
            {
                "node": "service",
                "label": "2. ClusterIP Service",
                "detail": "CoreDNS resolves svc.namespace.svc.cluster.local; kube-proxy/eBPF load-balances across Ready EndpointSlices only.",
            },
            {
                "node": "netpol",
                "label": "3. NetworkPolicy Gate",
                "detail": "CNI enforces default-deny ingress/egress policies, allowing only explicit namespace and podSelector peers.",
            },
            {
                "node": "pod",
                "label": "4. Target Container",
                "detail": "Traffic reaches the Pod IP only while readinessProbe succeeds; failing probes remove the EndpointSlice without killing active requests abruptly.",
            },
        ],
    },
    "storage": {
        "title": "Dynamic Persistent Volume Binding",
        "kind": "storage",
        "steps": [
            {
                "node": "sc",
                "label": "1. StorageClass Policy",
                "detail": "StorageClass defines provisioner, reclaimPolicy (Delete/Retain), and WaitForFirstConsumer volumeBindingMode.",
            },
            {
                "node": "pvc",
                "label": "2. PVC Request",
                "detail": "PersistentVolumeClaim requests capacity and access mode (ReadWriteOnce = single node, ReadWriteMany = multi-node).",
            },
            {
                "node": "pv",
                "label": "3. Provision & Bind",
                "detail": "CSI driver provisions backing storage in the Pod's scheduled topology zone and binds PV 1:1 to the PVC.",
            },
            {
                "node": "mount",
                "label": "4. Node Mount",
                "detail": "Kubelet attaches and mounts the volume into the container path with fsGroup permissions while preserving data across Pod restarts.",
            },
        ],
    },
    "linux": {
        "title": "Linux Exam & Incident Triage Flow",
        "kind": "linux",
        "steps": [
            {
                "node": "nav",
                "label": "1. Fast Context",
                "detail": "Use shell shortcuts, aliases, and Vim motions (:set nu, /, ciw, :%s) to inspect and edit manifests accurately under exam time pressure.",
            },
            {
                "node": "inspect",
                "label": "2. Inspect Processes & Logs",
                "detail": "Combine ss -tulpn, ps aux, systemctl status, and journalctl -u <unit> to isolate failed services or port conflicts.",
            },
            {
                "node": "pipe",
                "label": "3. Filter with Pipes",
                "detail": "Chain grep, awk, sort, uniq -c, and jq/jsonpath to extract exact signals without scrolling through thousands of lines.",
            },
            {
                "node": "verify",
                "label": "4. Verify Fix",
                "detail": "Re-test service health, exit codes, and permissions before moving to the next task.",
            },
        ],
    },
}

# Curated concept-check single-choice quizzes for practical tracks (CKA/CKAD/CKS/Linux)
# derived directly from the reviewed Markdown lessons in content/<track>/lessons/.
PRACTICAL_QUIZZES: dict[str, list[dict[str, Any]]] = {
    "cka/workloads-scheduling": [
        {
            "title": "Taints, tolerations, and control-plane placement",
            "difficulty": "medium",
            "stem": "You add a toleration for `node-role.kubernetes.io/control-plane:NoSchedule` to a Pod spec without any nodeSelector or nodeAffinity. Where can kube-scheduler place the Pod?",
            "options": [
                {
                    "text": "Guaranteed to run only on control-plane nodes",
                    "explain": "A toleration allows placement onto a tainted node, but never attracts a Pod to it.",
                },
                {
                    "text": "On any feasible worker or control-plane node",
                    "correct": True,
                    "explain": "Tolerations only remove the taint veto; you also need nodeSelector or nodeAffinity to attract the Pod to control-plane nodes.",
                },
                {
                    "text": "Rejected by the API server because control-plane nodes cannot run Pods",
                    "explain": "Control-plane nodes run Pods when the taint is tolerated.",
                },
                {
                    "text": "Bypasses kube-scheduler completely",
                    "explain": "Only setting spec.nodeName directly bypasses kube-scheduler.",
                },
            ],
            "explanation": "Taints repel and tolerations permit; attraction requires nodeSelector or nodeAffinity. During scheduling, kube-scheduler filters by requests, selectors, and taints, then scores surviving nodes.",
        },
        {
            "title": "QoS class eviction priority under node memory pressure",
            "difficulty": "easy",
            "stem": "A node enters memory pressure. Which Pod QoS class does kubelet evict LAST?",
            "options": [
                {"text": "BestEffort (no requests or limits)", "explain": "BestEffort Pods are evicted first under node memory pressure."},
                {"text": "Burstable (requests lower than limits)", "explain": "Burstable Pods are evicted after BestEffort, before Guaranteed."},
                {
                    "text": "Guaranteed (every container has CPU & memory requests == limits)",
                    "correct": True,
                    "explain": "Guaranteed Pods have the highest protection and are evicted last.",
                },
                {"text": "Pods with the lowest restartCount", "explain": "Eviction ranking is governed by QoS class and memory usage above request, not restartCount."},
            ],
            "explanation": "kube-scheduler uses requests for placement while kubelet enforces limits and evicts BestEffort first, Burstable second, and Guaranteed last.",
        },
    ],
    "cka/cluster-architecture": [
        {
            "title": "Safely restoring an etcd snapshot with kubeadm",
            "difficulty": "medium",
            "stem": "When restoring an etcd snapshot taken with `etcdctl snapshot save`, what must you update after running `etcdctl snapshot restore --data-dir /var/lib/etcd-restored`?",
            "options": [
                {"text": "Only restart kube-proxy", "explain": "kube-proxy does not mount the etcd data directory."},
                {
                    "text": "Point the static Pod manifest `/etc/kubernetes/manifests/etcd.yaml` hostPath volume to the new data directory",
                    "correct": True,
                    "explain": "kubelet watches /etc/kubernetes/manifests and restarts etcd against the restored data directory.",
                },
                {"text": "Delete all ClusterRoles first", "explain": "RBAC lives inside etcd and is restored from the snapshot."},
                {"text": "Run `kubeadm init --force`", "explain": "Re-initializing creates a new cluster rather than restoring the snapshot."},
            ],
            "explanation": "Always restore into a fresh `--data-dir` and update the etcd static Pod manifest volume path so kubelet cleanly restarts etcd on the restored state.",
        },
    ],
    "cka/services-networking": [
        {
            "title": "Service selector mismatch diagnosis",
            "difficulty": "easy",
            "stem": "A ClusterIP Service exists, but traffic to it times out and `kubectl get endpointslices -l kubernetes.io/service-name=web` shows zero addresses. What is the first thing to verify?",
            "options": [
                {"text": "Whether CoreDNS is using TCP port 443", "explain": "DNS does not populate EndpointSlices."},
                {
                    "text": "Whether the Service selector matches the labels on Ready Pods in the same namespace",
                    "correct": True,
                    "explain": "EndpointSlices only include Ready Pods whose labels match the Service selector.",
                },
                {"text": "Whether the Ingress uses HTTP/2", "explain": "Ingress routes to Services, which still need backing endpoints."},
                {"text": "Whether kube-scheduler is running on worker nodes", "explain": "kube-scheduler runs on control-plane nodes."},
            ],
            "explanation": "An empty EndpointSlice almost always means either a label selector typo or Pods failing their readinessProbe.",
        },
    ],
    "cka/storage": [
        {
            "title": "WaitForFirstConsumer volume binding",
            "difficulty": "medium",
            "stem": "A newly created PVC stays in `Pending` state even though its StorageClass is valid and has capacity. The StorageClass sets `volumeBindingMode: WaitForFirstConsumer`. Why is it Pending?",
            "options": [
                {"text": "The CSI driver crashed", "explain": "WaitForFirstConsumer intentionally delays binding until a Pod uses the PVC."},
                {
                    "text": "No Pod referencing the PVC has been scheduled yet",
                    "correct": True,
                    "explain": "Delaying binding ensures the volume is provisioned in the same topology zone where the Pod lands.",
                },
                {"text": "ReadWriteOnce cannot be dynamically provisioned", "explain": "ReadWriteOnce is the most common dynamically provisioned mode."},
                {"text": "The PVC needs a manual PV with matching UID", "explain": "Dynamic provisioning creates the PV automatically once a Pod claims it."},
            ],
            "explanation": "WaitForFirstConsumer avoids cross-zone scheduling deadlocks by waiting until kube-scheduler picks a node for the consuming Pod.",
        },
    ],
    "cka/troubleshooting": [
        {
            "title": "Static Pod control-plane recovery",
            "difficulty": "medium",
            "stem": "After editing `/etc/kubernetes/manifests/kube-apiserver.yaml`, `kubectl` returns `connection refused`. How do you inspect the failing apiserver container when the API server itself is down?",
            "options": [
                {"text": "Run `kubectl logs -n kube-system kube-apiserver`", "explain": "kubectl talks to kube-apiserver, which is currently down."},
                {
                    "text": "Inspect the container runtime directly on the control-plane node with `crictl ps -a` and `crictl logs` (or `/var/log/pods`)",
                    "correct": True,
                    "explain": "crictl and pod log files talk directly to containerd/disk without needing kube-apiserver.",
                },
                {"text": "Scale the kube-apiserver Deployment to 2", "explain": "In kubeadm clusters, kube-apiserver is a kubelet-managed static Pod, not a Deployment."},
                {"text": "Flush iptables on every worker node", "explain": "Static Pod syntax errors live in the manifest on the control-plane node."},
            ],
            "explanation": "When kube-apiserver is unreachable, drop to the control-plane node and use `crictl ps -a`, `crictl logs`, and `journalctl -u kubelet` to pinpoint the broken flag or mount.",
        },
    ],
    "ckad/application-design-build": [
        {
            "title": "Native sidecar containers vs. standard initContainers",
            "difficulty": "medium",
            "stem": "You need a log-shipping sidecar that starts before the main container and stays running for the Pod's lifetime, without blocking a Job from completing. How do you declare it?",
            "options": [
                {"text": "A normal container under `spec.containers`", "explain": "Standard containers start in parallel and prevent Jobs from terminating if they keep running."},
                {
                    "text": "An entry in `spec.initContainers` with `restartPolicy: Always`",
                    "correct": True,
                    "explain": "Native sidecar containers start in order before app containers and terminate cleanly once Job main containers finish.",
                },
                {"text": "A separate DaemonSet with hostPath", "explain": "A DaemonSet does not share the Pod's ephemeral emptyDir volumes."},
                {"text": "An initContainer without restartPolicy", "explain": "Standard initContainers must exit 0 before the main container starts."},
            ],
            "explanation": "Kubernetes native sidecars (`initContainers` + `restartPolicy: Always`) guarantee startup ordering and clean shutdown for Jobs.",
        },
    ],
    "ckad/application-deployment": [
        {
            "title": "Zero-downtime RollingUpdate controls",
            "difficulty": "easy",
            "stem": "Which Deployment strategy settings ensure that a 3-replica Deployment never drops below 3 Ready Pods during a rollout?",
            "options": [
                {"text": "strategy.type: Recreate", "explain": "Recreate terminates all existing Pods before creating new ones."},
                {
                    "text": "maxUnavailable: 0 and maxSurge: 1",
                    "correct": True,
                    "explain": "A new Pod must become Ready before any old Pod is terminated.",
                },
                {"text": "maxUnavailable: 1 and maxSurge: 0", "explain": "This terminates an old Pod first, dropping capacity to 2."},
                {"text": "revisionHistoryLimit: 0", "explain": "revisionHistoryLimit only controls retained ReplicaSets for rollback."},
            ],
            "explanation": "Setting `maxUnavailable: 0` with `maxSurge >= 1` creates replacement Pods first and waits for readinessProbe before draining old Pods.",
        },
    ],
    "ckad/application-observability-maintenance": [
        {
            "title": "Readiness vs. Liveness probe impact",
            "difficulty": "easy",
            "stem": "A Pod's HTTP endpoint temporarily fails while a downstream database reconnects. Which probe removes the Pod from Service traffic WITHOUT restarting the container?",
            "options": [
                {"text": "livenessProbe", "explain": "A failing livenessProbe causes kubelet to kill and restart the container."},
                {
                    "text": "readinessProbe",
                    "correct": True,
                    "explain": "A failing readinessProbe marks the Pod NotReady and removes it from Service EndpointSlices without restarting it.",
                },
                {"text": "startupProbe", "explain": "startupProbe failure also restarts the container."},
                {"text": "terminationGracePeriodSeconds", "explain": "This only sets the SIGTERM-to-SIGKILL window during shutdown."},
            ],
            "explanation": "Use readinessProbe to gate traffic during transient dependency blips; reserve livenessProbe for unrecoverable deadlocks.",
        },
    ],
    "ckad/application-environment-configuration-security": [
        {
            "title": "Least-privilege container securityContext",
            "difficulty": "easy",
            "stem": "Which container securityContext combination enforces non-root execution, immutable root filesystem, and zero Linux capabilities?",
            "options": [
                {"text": "privileged: true, runAsUser: 0", "explain": "This grants full host root privileges."},
                {
                    "text": "runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: {drop: [ALL]}",
                    "correct": True,
                    "explain": "These four settings align with the Kubernetes Restricted Pod Security Standard.",
                },
                {"text": "hostNetwork: true, automountServiceAccountToken: true", "explain": "Both expand the container's attack surface."},
                {"text": "readOnlyRootFilesystem: false, capabilities: {add: [NET_ADMIN]}", "explain": "NET_ADMIN grants elevated network privileges."},
            ],
            "explanation": "Dropping ALL capabilities, disabling privilege escalation, running non-root, and mounting the root filesystem read-only eliminate entire classes of container escapes.",
        },
    ],
    "ckad/services-networking": [
        {
            "title": "Default-deny NetworkPolicy semantics",
            "difficulty": "medium",
            "stem": "Once ANY NetworkPolicy selects a Pod for `policyTypes: [Ingress]`, what happens to traffic not explicitly matched by an ingress rule?",
            "options": [
                {"text": "It is allowed unless a deny rule matches", "explain": "Kubernetes NetworkPolicies are additive allowlists; there are no explicit deny rules."},
                {
                    "text": "It is denied by default until another rule allows it",
                    "correct": True,
                    "explain": "Selecting a Pod isolates it for that direction; only explicitly allowed sources can connect.",
                },
                {"text": "Same-namespace traffic is always exempted", "explain": "Same-namespace traffic is also blocked unless explicitly permitted."},
                {"text": "Only external Ingress controller traffic is blocked", "explain": "All unmatched ingress sources are blocked."},
            ],
            "explanation": "NetworkPolicies are allowlists: selecting a Pod with empty `ingress: []` establishes default-deny, and additional policies union their allow rules.",
        },
    ],
    "cks/cluster-setup": [
        {
            "title": "Hardening Ingress TLS and NetworkPolicies",
            "difficulty": "medium",
            "stem": "Which combination ensures public HTTPS only for an application while preventing arbitrary pods in other namespaces from reaching its internal metrics port?",
            "options": [
                {"text": "Hostless Ingress + NodePort Service", "explain": "NodePort and hostless routes expose unnecessary attack surface."},
                {
                    "text": "Explicit host + TLS secret on Ingress, ClusterIP Service, and a NetworkPolicy restricting port 9091 to the monitoring collector podSelector",
                    "correct": True,
                    "explain": "Exact-host TLS ingress plus namespace/pod-scoped NetworkPolicy enforces defense in depth.",
                },
                {"text": "Disabling TLS verification on Traefik", "explain": "Never disable TLS verification."},
                {"text": "Mounting cluster-admin token into the Pod", "explain": "Always disable automountServiceAccountToken when API access is unnecessary."},
            ],
            "explanation": "Pair explicit-host TLS Ingress with ClusterIP Services and least-privilege NetworkPolicies so internal admin/metrics ports are unreachable externally.",
        },
    ],
    "cks/cluster-hardening": [
        {
            "title": "Disabling unnecessary ServiceAccount token mounts",
            "difficulty": "easy",
            "stem": "A stateless web workload never calls the Kubernetes API. How should you prevent its Pod from receiving a mounted ServiceAccount JWT?",
            "options": [
                {"text": "Set `automountServiceAccountToken: false` on the Pod or its ServiceAccount", "correct": True, "explain": "Eliminates credential theft if the application is compromised."},
                {"text": "Delete the `default` namespace", "explain": "The default namespace cannot be deleted."},
                {"text": "Grant the Pod `view` ClusterRole", "explain": "That expands permissions instead of removing the token."},
                {"text": "Set `hostPID: true`", "explain": "hostPID breaks process isolation."},
            ],
            "explanation": "Setting `automountServiceAccountToken: false` prevents an attacker with RCE in a web pod from querying the Kubernetes API.",
        },
    ],
    "cks/system-hardening": [
        {
            "title": "Applying seccomp RuntimeDefault",
            "difficulty": "easy",
            "stem": "What does setting `seccompProfile.type: RuntimeDefault` on a Pod's securityContext achieve?",
            "options": [
                {"text": "Encrypts etcd at rest", "explain": "etcd encryption uses EncryptionConfiguration on kube-apiserver."},
                {
                    "text": "Filters dangerous Linux syscalls using the container runtime's default allowlist",
                    "correct": True,
                    "explain": "RuntimeDefault blocks dozens of high-risk kernel syscalls without breaking normal applications.",
                },
                {"text": "Enables SSH access to worker nodes", "explain": "seccomp restricts syscalls inside containers."},
                {"text": "Replaces RBAC checks", "explain": "seccomp operates at the Linux kernel boundary, independent of Kubernetes RBAC."},
            ],
            "explanation": "Enabling `seccompProfile.type: RuntimeDefault` reduces kernel attack surface and is required by the Restricted Pod Security Standard.",
        },
    ],
    "cks/microservice-vulnerabilities": [
        {
            "title": "Encrypting Kubernetes Secrets at rest in etcd",
            "difficulty": "medium",
            "stem": "After enabling an `EncryptionConfiguration` on `kube-apiserver` with `aescbc` or `kms` before `identity`, why should you run `kubectl get secrets --all-namespaces -o json | kubectl replace -f -`?",
            "options": [
                {"text": "To delete expired TLS certificates", "explain": "Replace re-writes existing objects; it does not delete them."},
                {
                    "text": "Because existing Secrets stored earlier remain plaintext in etcd until rewritten",
                    "correct": True,
                    "explain": "kube-apiserver encrypts Secrets on write using the first provider in the config.",
                },
                {"text": "To convert Secrets into ConfigMaps", "explain": "Secrets remain Secret objects."},
                {"text": "To disable base64 encoding", "explain": "Base64 is only transport encoding in YAML/JSON, not encryption."},
            ],
            "explanation": "Encryption at rest applies on writes; rewriting existing Secrets ensures historical entries in etcd are encrypted with the new provider.",
        },
    ],
    "cks/supply-chain-security": [
        {
            "title": "Immutable image digests and keyless signature verification",
            "difficulty": "easy",
            "stem": "Why must production manifests pin container images by `@sha256:...` digest and verify Cosign signatures instead of deploying `:latest`?",
            "options": [
                {"text": "Mutable tags like `:latest` can silently change between test and deploy, breaking reproducibility and supply-chain verification", "correct": True, "explain": "A digest uniquely identifies the exact multi-arch manifest that passed tests, Trivy scans, and Cosign signing."},
                {"text": "Kubernetes rejects `:latest` by default", "explain": "Kubernetes allows mutable tags unless an admission policy or Helm schema enforces digests."},
                {"text": "Digests compress image layers by 90%", "explain": "Digests identify content; they do not change layer compression."},
                {"text": "Cosign only works on single-architecture images", "explain": "Cosign signs multi-arch OCI image indexes directly."},
            ],
            "explanation": "Pinning immutable `@sha256` digests verified against Cosign OIDC identity ensures what runs in staging/production is bit-for-bit what CI tested and signed.",
        },
    ],
    "cks/runtime-security": [
        {
            "title": "Kubernetes Audit Policy log levels",
            "difficulty": "medium",
            "stem": "Which Kubernetes API audit level logs request metadata AND request body, while omitting the response body (useful to avoid logging Secret values in GET responses)?",
            "options": [
                {"text": "None", "explain": "None logs nothing."},
                {"text": "Metadata", "explain": "Metadata omits both request and response bodies."},
                {
                    "text": "Request",
                    "correct": True,
                    "explain": "Request logs metadata and request payload, excluding response bodies.",
                },
                {"text": "RequestResponse", "explain": "RequestResponse logs both request and response bodies, which can expose Secret reads."},
            ],
            "explanation": "Use `Metadata` for Secret reads and `Request` for mutations so forensic trails stay actionable without leaking sensitive response data.",
        },
    ],
    "linux/shell-navigation": [
        {
            "title": "Fast command-line navigation in timed exams",
            "difficulty": "easy",
            "stem": "In a bash shell, which shortcut jumps immediately to the start of the line and which searches previous commands interactively?",
            "options": [
                {"text": "`Ctrl+A` (start of line) and `Ctrl+R` (reverse history search)", "correct": True, "explain": "Ctrl+A/Ctrl+E jump to line boundaries and Ctrl+R recalls long kubectl commands in seconds."},
                {"text": "`Ctrl+Z` and `Ctrl+D`", "explain": "Ctrl+Z suspends a process; Ctrl+D sends EOF/closes the shell."},
                {"text": "`Ctrl+C` and `Ctrl+L`", "explain": "Ctrl+C interrupts; Ctrl+L clears the screen."},
                {"text": "`Alt+F4` and `Tab`", "explain": "Alt+F4 closes desktop windows."},
            ],
            "explanation": "Pairing `Ctrl+A`, `Ctrl+E`, `Ctrl+R`, and `alias k=kubectl` saves minutes on every CKA/CKAD/CKS task.",
        },
    ],
    "linux/vim": [
        {
            "title": "Clean YAML indentation and bulk replace in Vim",
            "difficulty": "easy",
            "stem": "Which Vim Ex command replaces every occurrence of `nginx:1.25` with `nginx:1.27` across an entire manifest file?",
            "options": [
                {"text": "`:%s/nginx:1.25/nginx:1.27/g`", "correct": True, "explain": "`%` targets all lines, `s` substitutes, and `g` replaces every match on each line."},
                {"text": "`:wq! nginx:1.27`", "explain": "`:wq!` writes and quits; it does not substitute text."},
                {"text": "`:set paste`", "explain": "`:set paste` prevents auto-indent corruption when pasting YAML, but does not substitute text."},
                {"text": "`dd`", "explain": "`dd` deletes the current line."},
            ],
            "explanation": "Use `:set nu`, `:set ts=2 sw=2 et`, and `:%s/old/new/g` for fast, error-free YAML edits.",
        },
    ],
    "linux/pipes-transformations": [
        {
            "title": "Counting top error sources with Unix pipes",
            "difficulty": "easy",
            "stem": "Why must `sort` run BEFORE `uniq -c` when counting duplicate lines from an access log?",
            "options": [
                {"text": "`uniq` only collapses adjacent identical lines", "correct": True, "explain": "Without sorting first, identical lines separated by other entries are counted separately."},
                {"text": "`uniq` deletes unsorted files", "explain": "`uniq` reads stdin/files without modifying them."},
                {"text": "`sort` converts JSON to YAML", "explain": "`sort` only orders lines."},
                {"text": "`uniq -c` requires root privileges otherwise", "explain": "`uniq` runs unprivileged."},
            ],
            "explanation": "The classic SRE frequency pipeline is `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10`.",
        },
    ],
    "linux/incident-troubleshooting": [
        {
            "title": "Checking which process holds a TCP port",
            "difficulty": "easy",
            "stem": "A service fails to bind port `8080` with `address already in use`. Which single command shows listening TCP/UDP sockets with numeric ports and owning processes?",
            "options": [
                {"text": "`ss -tulpn`", "correct": True, "explain": "`ss -tulpn` lists TCP/UDP listening sockets with process names/PIDs and numeric ports."},
                {"text": "`df -h`", "explain": "`df -h` reports filesystem disk usage."},
                {"text": "`chmod 600 /etc/hosts`", "explain": "`chmod` changes file permissions."},
                {"text": "`uptime`", "explain": "`uptime` shows system load averages."},
            ],
            "explanation": "Reach for `ss -tulpn`, `systemctl status`, and `journalctl -xeu <service>` first when triaging service startup failures.",
        },
    ],
}


def pick_diagram(track: str, slug: str) -> dict[str, Any]:
    key = f"{track}/{slug}"
    if key in DIAGRAMS:
        return DIAGRAMS[key]
    if track == "linux":
        return DIAGRAMS["linux"]
    if track in ("kcsa", "cks") or "security" in slug or "hardening" in slug:
        return DIAGRAMS["security"]
    if "network" in slug or "service" in slug:
        return DIAGRAMS["networking"]
    if "storage" in slug:
        return DIAGRAMS["storage"]
    return DIAGRAMS["control-loop"]


def parse_markdown_lesson(path: Path) -> dict[str, Any]:
    raw = path.read_text(encoding="utf-8").strip()
    lines = raw.splitlines()
    title = path.stem.replace("-", " ").title()
    objective = ""
    sections: list[dict[str, Any]] = []
    cur_heading = "Overview"
    cur_blocks: list[dict[str, Any]] = []
    in_code = False
    code_lang = ""
    code_lines: list[str] = []
    para_lines: list[str] = []
    bullets: list[str] = []

    def flush_para() -> None:
        nonlocal para_lines
        if para_lines:
            text = " ".join(x.strip() for x in para_lines).strip()
            if text:
                cur_blocks.append({"type": "p", "text": text})
            para_lines = []

    def flush_bullets() -> None:
        nonlocal bullets
        if bullets:
            cur_blocks.append({"type": "ul", "items": bullets[:]})
            bullets = []

    def flush_section() -> None:
        nonlocal cur_blocks
        flush_para()
        flush_bullets()
        if cur_blocks:
            sections.append({"heading": cur_heading, "blocks": cur_blocks[:]})
            cur_blocks = []

    for line in lines:
        if line.startswith("```"):
            if in_code:
                cur_blocks.append({"type": "code", "lang": code_lang, "code": "\n".join(code_lines)})
                in_code = False
                code_lang = ""
                code_lines = []
            else:
                flush_para()
                flush_bullets()
                in_code = True
                code_lang = line[3:].strip() or "text"
            continue
        if in_code:
            code_lines.append(line)
            continue
        if line.startswith("# "):
            title = line[2:].strip()
            continue
        if line.startswith("## ") or line.startswith("### "):
            flush_section()
            cur_heading = line.lstrip("#").strip()
            continue
        if not line.strip():
            flush_para()
            flush_bullets()
            continue
        if not objective and not sections and not cur_blocks and not line.startswith("|") and not line.startswith("- "):
            objective = line.strip()
        if line.startswith("- ") or line.startswith("* "):
            flush_para()
            bullets.append(line[2:].strip())
        elif line.startswith("|"):
            flush_para()
            flush_bullets()
            if re.match(r"^\|[\s\-:|]+\|$", line.strip()):
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if cur_blocks and cur_blocks[-1]["type"] == "table":
                cur_blocks[-1]["rows"].append(cells)
            else:
                cur_blocks.append({"type": "table", "headers": cells, "rows": []})
        else:
            flush_bullets()
            para_lines.append(line)

    flush_section()
    return {"title": title, "objective": objective or title, "sections": sections[:10]}


def load_theory_questions(track: str) -> dict[str, list[dict[str, Any]]]:
    by_domain: dict[str, list[dict[str, Any]]] = {}
    q_dir = CONTENT / track / "questions"
    for q_file in sorted(q_dir.glob("*.yaml")):
        data = yaml.safe_load(q_file.read_text(encoding="utf-8"))
        options = data.get("options") or []
        if sum(bool(o.get("correct")) for o in options) != 1:
            raise ValueError(f"{q_file} must have exactly one correct option")
        domain = data.get("domain") or "general"
        by_domain.setdefault(domain, []).append(
            {
                "id": q_file.stem,
                "title": data["title"],
                "difficulty": data.get("difficulty", "medium"),
                "stem": data["stem"],
                "options": [
                    {
                        "text": o["text"],
                        "correct": bool(o.get("correct", False)),
                        "explain": o.get("explain", ""),
                    }
                    for o in options
                ],
                "explanation": data.get("explanation", ""),
            }
        )
    return by_domain


def load_local_labs(track: str) -> dict[str, list[dict[str, Any]]]:
    by_domain: dict[str, list[dict[str, Any]]] = {}
    q_dir = CONTENT / track / "questions"
    for q_file in sorted(q_dir.glob("*/question.yaml")):
        data = yaml.safe_load(q_file.read_text(encoding="utf-8"))
        domain = data.get("domain") or "general"
        by_domain.setdefault(domain, []).append(
            {
                "slug": q_file.parent.name,
                "title": data.get("title", q_file.parent.name),
                "difficulty": data.get("difficulty", "medium"),
                "minutes": data.get("minutes", 5),
            }
        )
    return by_domain


def build() -> dict[str, Any]:
    tracks_meta: list[dict[str, Any]] = []
    lessons: list[dict[str, Any]] = []

    for track in TRACK_ORDER:
        track_yaml = yaml.safe_load((CONTENT / track / "track.yaml").read_text(encoding="utf-8"))
        domains_by_id = {d["id"]: d for d in track_yaml.get("domains", [])}
        is_theory = track_yaml.get("kind") == "theory"
        theory_qs = load_theory_questions(track) if is_theory else {}
        local_labs = {} if is_theory else load_local_labs(track)

        lesson_files = (
            [CONTENT / "linux" / "lessons" / f"{slug}.md" for slug in CURATED_LINUX_LESSONS]
            if track == "linux"
            else sorted((CONTENT / track / "lessons").glob("*.md"))
        )

        track_lesson_ids: list[str] = []
        for lf in lesson_files:
            slug = lf.stem
            lesson_id = f"{track}/{slug}"
            track_lesson_ids.append(lesson_id)
            parsed = parse_markdown_lesson(lf)
            domain_meta = domains_by_id.get(slug, {})
            quizzes = (
                theory_qs.get(slug, [])[:4]
                if is_theory
                else PRACTICAL_QUIZZES.get(lesson_id, [])
            )
            if not quizzes:
                raise ValueError(f"Lesson {lesson_id} has no quiz questions")
            for q in quizzes:
                q["options"] = [
                    {
                        "text": o["text"],
                        "correct": bool(o.get("correct", False)),
                        "explain": o.get("explain", ""),
                    }
                    for o in q["options"]
                ]
                if sum(1 for o in q["options"] if o["correct"]) != 1:
                    raise ValueError(f"Quiz '{q['title']}' in {lesson_id} must have exactly 1 correct option")

            lessons.append(
                {
                    "id": lesson_id,
                    "track": track.upper(),
                    "trackId": track,
                    "slug": slug,
                    "title": parsed["title"],
                    "weight": domain_meta.get("weight"),
                    "objective": domain_meta.get("summary") or parsed["objective"],
                    "featured": lesson_id == "cka/workloads-scheduling",
                    "diagram": pick_diagram(track, slug),
                    "sections": parsed["sections"],
                    "quizzes": quizzes,
                    "localLabs": local_labs.get(slug, [])[:6],
                }
            )

        tracks_meta.append(
            {
                "id": track,
                "short": track_yaml.get("short", track.upper()),
                "title": track_yaml.get("title", track.upper()),
                "kind": track_yaml.get("kind", "practical"),
                "description": track_yaml.get("description", ""),
                "lessonCount": len(track_lesson_ids),
            }
        )

    brevo_url = os.getenv("BREVO_FORM_URL", "").strip()
    if brevo_url and not brevo_url.startswith("https://"):
        raise ValueError("BREVO_FORM_URL must be an https:// URL")

    bundle = {
        "version": "1.0.0",
        "lessonCount": len(lessons),
        "tracks": tracks_meta,
        "lessons": lessons,
        "config": {
            "repoUrl": "https://github.com/Mistral-valaise/kubedojo",
            "hostedLabsIssueUrl": "https://github.com/Mistral-valaise/kubedojo/issues/16",
            "brevoFormUrl": brevo_url,
        },
    }

    PUBLIC.mkdir(parents=True, exist_ok=True)
    (PUBLIC / "academy-data.js").write_text(
        "window.KUBEDOJO_ACADEMY = " + json.dumps(bundle, indent=2, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )

    # Keep questions.js generated for backwards compatibility with earlier preview checks
    sample = []
    for l in lessons[:3]:
        q = l["quizzes"][0]
        sample.append(
            {
                "track": l["track"],
                "flow": [s["label"] for s in l["diagram"]["steps"][:3]],
                "title": q["title"],
                "stem": q["stem"],
                "options": q["options"],
                "explanation": q["explanation"],
            }
        )
    (PUBLIC / "questions.js").write_text(
        "const questions = " + json.dumps(sample, indent=2, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )
    return bundle


if __name__ == "__main__":
    data = build()
    print(f"Built Kube Dojo Academy: {data['lessonCount']} Pareto lessons across {len(data['tracks'])} tracks")
