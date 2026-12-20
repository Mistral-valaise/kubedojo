import { container, deploy, get, parseCpuMilli, patch, service } from "./kube";
import { filesFor } from "./linux";
import type { Seed, SimEvent, SimState } from "./model";

const disk = (s: SimState) => get(s, "node/worker2", "metadata.labels.disk") === "ssd";
const cpuReqMilli = (s: SimState) => parseCpuMilli(container(s, "indexer", "resources.requests.cpu"));
const nodeCpuMilli = (s: SimState) => parseCpuMilli(get(s, "node/worker2", "status.allocatable.cpu")) ?? 2000;
const fitsNodeCpu = (s: SimState) => {
  const req = cpuReqMilli(s);
  return req !== null && req <= nodeCpuMilli(s);
};
const cpu = (s: SimState) => cpuReqMilli(s) === 100;
const kept = (s: SimState) => get(s, "deploy/indexer", "spec.template.spec.nodeSelector.disk") === "ssd";
const selectorMatchesWorker2 = (s: SimState) => {
  const sel = get(s, "deploy/indexer", "spec.template.spec.nodeSelector");
  if (!sel || typeof sel !== "object") return true;
  const labels = (get(s, "node/worker2", "metadata.labels") ?? {}) as Record<string, unknown>;
  return Object.entries(sel as Record<string, unknown>).every(([k, v]) => labels[k] === v);
};
const placement = (s: SimState) =>
  !kept(s)
    ? "nodeSelector changed"
    : !disk(s)
      ? "Pending: no matching node"
      : !fitsNodeCpu(s)
        ? "Pending: check CPU request"
        : !cpu(s)
          ? "Running on worker2 (off 100m budget)"
          : "Running on worker2";
const indexerEvents = (s: SimState): SimEvent[] => {
  if (!selectorMatchesWorker2(s)) {
    return [
      {
        type: "Warning",
        reason: "FailedScheduling",
        from: "default-scheduler",
        object: "pod/indexer-0",
        message: "0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector.",
      },
    ];
  }
  if (!fitsNodeCpu(s)) {
    return [
      {
        type: "Warning",
        reason: "FailedScheduling",
        from: "default-scheduler",
        object: "pod/indexer-0",
        message: "0/1 nodes are available: 1 Insufficient cpu.",
      },
    ];
  }
  return [
    {
      type: "Normal",
      reason: "Scheduled",
      from: "default-scheduler",
      object: "pod/indexer-0",
      message: "Successfully assigned team-finch/indexer-0 to worker2",
    },
  ];
};
const facts = filesFor("cluster-facts");
const fleet = filesFor("kubeconfig-contexts");
const logs = filesFor("failing-container-logs");
const image = "nginx:1.27-alpine";
const storage = { storageClassName: "", accessModes: ["ReadWriteMany"], resources: { requests: { storage: "10Gi" } } };
const claim = (s: SimState) =>
  get(s, "pvc/ledger-data", "spec.accessModes.0") === "ReadWriteOnce" &&
  get(s, "pvc/ledger-data", "spec.accessModes.1") === undefined;
const fits = (s: SimState) =>
  get(s, "pvc/ledger-data", "spec.resources.requests.storage") === "5Gi" &&
  get(s, "pvc/ledger-data", "spec.storageClassName") === "";
const bound = (s: SimState) =>
  claim(s) &&
  fits(s) &&
  get(s, "pv/osprey-pv", "spec.capacity.storage") === "5Gi" &&
  get(s, "pv/osprey-pv", "spec.accessModes.0") === "ReadWriteOnce";
const billing = "billing.team-quail-prod.svc.cluster.local";

const labs: Omit<Seed, "track">[] = [
  {
    id: "pending-pod-unschedulable",
    ns: "team-finch",
    title: "Unblock a Pending Pod",
    minutes: 7,
    task: "Pod indexer-0 from Deployment indexer is stuck in Pending. The workload requires SSD storage on worker2 (keep its nodeSelector intact) and has an approved CPU request budget of 100m. Investigate the scheduling events and cluster state to unblock it.",
    resources: {
      "node/worker2": { metadata: { labels: {} }, status: { allocatable: { cpu: "2" } } },
      "deploy/indexer": deploy(
        "indexer",
        image,
        1,
        { resources: { requests: { cpu: "64" } } },
        { nodeSelector: { disk: "ssd" } },
      ),
    },
    status: (s) => "indexer-0   " + placement(s),
    events: indexerEvents,
    hints: [
      "Inspect the scheduling cause first with `kubectl describe pod indexer-0` or `kubectl get events`. Restarting or deleting the Pod changes neither the node labels nor the Deployment CPU request, so the scheduler will keep rejecting it.",
      "Compare the Pod's `nodeSelector` (`disk=ssd`) with `kubectl get node worker2`. Because `worker2` is unlabelled, add the label with `kubectl label node worker2 disk=ssd`, then inspect the events again to uncover the next blocker.",
      "After labeling `worker2`, compare the Deployment's `64`-core CPU request (`kubectl get deploy indexer`) against `worker2`'s `2` allocatable cores. Any request up to `2` cores can schedule in Kubernetes, but this exercise requires the approved `100m` budget: run `kubectl set resources deploy/indexer --requests=cpu=100m`.",
    ],
    solution: [
      "kubectl describe pod indexer-0",
      "kubectl get events",
      "kubectl label node worker2 disk=ssd",
      "kubectl get events",
      "kubectl set resources deploy/indexer --requests=cpu=100m",
      "kubectl get pods",
    ],
    criteria: [
      [
        "Node label",
        "The selector matches a label on the node itself.",
        disk,
        (s) => String(get(s, "node/worker2", "metadata.labels.disk") ?? "Unlabelled"),
      ],
      [
        "CPU request",
        (s) => {
          const raw = String(container(s, "indexer", "resources.requests.cpu") ?? "unset");
          const cores = nodeCpuMilli(s) / 1000;
          if (fitsNodeCpu(s)) {
            return `Request ${raw} fits on worker2 (${cores} cores), so Kubernetes can schedule the Pod, but this exercise requires the approved 100m CPU budget (one tenth of a core).`;
          }
          return `Request ${raw} exceeds worker2's ${cores} allocatable CPU cores. Lower the request to the approved 100m CPU budget (one tenth of a core).`;
        },
        cpu,
        (s) => String(container(s, "indexer", "resources.requests.cpu")),
      ],
      ["Placement", "Keep the SSD selector in the Pod template.", (s) => disk(s) && cpu(s) && kept(s), placement],
    ],
  },
  {
    id: "cluster-facts",
    ns: "kube-system",
    title: "Map the network ranges",
    minutes: 4,
    task: "Read the control plane flags in /etc/kubernetes/manifests/kube-apiserver.yaml and kube-controller-manager.yaml in the same folder. Record the Service CIDR in service-cidr and Pod CIDR in pod-cidr. Use one bare range per file.",
    files: {
      "/etc/kubernetes/manifests/kube-apiserver.yaml":
        "spec:\n  containers:\n  - command:\n    - kube-apiserver\n    - --service-cluster-ip-range=10.96.0.0/12",
      "/etc/kubernetes/manifests/kube-controller-manager.yaml":
        "spec:\n  containers:\n  - command:\n    - kube-controller-manager\n    - --cluster-cidr=10.244.0.0/16",
    },
    commands: ["cut"],
    hints: [
      "Read the API server's service-cluster-ip-range flag.",
      "The controller manager's cluster-cidr allocates Pod addresses. Pipe grep into cut -d= -f2.",
    ],
    solution: [
      "grep service-cluster-ip-range /etc/kubernetes/manifests/kube-apiserver.yaml | cut -d= -f2 > service-cidr",
      "grep cluster-cidr /etc/kubernetes/manifests/kube-controller-manager.yaml | cut -d= -f2 > pod-cidr",
    ],
    criteria: [
      [
        "Services",
        "Report just the CIDR after the API server flag.",
        (s) => facts(s, "service-cidr") === "10.96.0.0/12",
        (s) => facts(s, "service-cidr") ?? "Unknown",
      ],
      [
        "Pods",
        "Pod and Service address ranges are separate.",
        (s) => facts(s, "pod-cidr") === "10.244.0.0/16",
        (s) => facts(s, "pod-cidr") ?? "Unknown",
      ],
    ],
  },
  {
    id: "kubeconfig-contexts",
    ns: "default",
    title: "Inventory the loaded kubeconfig",
    minutes: 3,
    task: "The fleet kubeconfig is already loaded. Save all context names, one per line without the table header, in contexts. Save the active context alone in current.",
    hints: [
      "kubectl config get-contexts marks the active context with a star.",
      "Add -o name to remove the header. current-context prints just the active name.",
    ],
    solution: ["kubectl config get-contexts -o name > contexts", "kubectl config current-context > current"],
    criteria: [
      [
        "Context list",
        "Include inactive clusters too.",
        (s) => fleet(s, "contexts")?.split("\n").sort().join(",") === "fleet-east,fleet-west,staging",
      ],
      [
        "Active cluster",
        "The current context chooses where commands run.",
        (s) => fleet(s, "current") === "fleet-west",
        (s) => fleet(s, "current") ?? "Unknown",
      ],
    ],
  },
  {
    id: "failing-container-logs",
    ns: "team-magpie",
    title: "Investigate a crash loop",
    minutes: 5,
    task: "Pod batch-worker keeps restarting. Inspect its last termination and previous logs. Write the failed container name to container, its numeric exit code to exit-code and the exact final log line to reason.",
    resources: {
      "pod/batch-worker": {
        status: {
          containerStatuses: [
            { name: "proxy", ready: true },
            { name: "worker", ready: false, lastState: { terminated: { exitCode: 78 } } },
          ],
        },
        logs: "loading config\nFATAL missing QUEUE_URL",
      },
    },
    commands: ["tail"],
    hints: [
      "kubectl describe pod batch-worker includes the last exit code.",
      "Use logs with -c worker --previous, then pipe to tail -n 1.",
    ],
    solution: [
      "kubectl describe pod batch-worker",
      "echo worker > container",
      "echo 78 > exit-code",
      "kubectl logs batch-worker -c worker --previous | tail -n 1 > reason",
    ],
    criteria: [
      ["Container", "The proxy is healthy. Find the terminated container.", (s) => logs(s, "container") === "worker"],
      ["Exit code", "Inspect lastState.terminated.exitCode.", (s) => logs(s, "exit-code") === "78"],
      ["Failure", "Capture the last log message verbatim.", (s) => logs(s, "reason") === "FATAL missing QUEUE_URL"],
    ],
  },
  {
    id: "fix-broken-rollout",
    ns: "team-lynx",
    title: "Reconnect the web rollout",
    minutes: 6,
    task: "Bring web back online. Run three replicas of nginx:1.27-alpine and make Service web select app=web. Leave port 80 unchanged.",
    resources: { "deploy/web": deploy("web", "nginx:missing", 1), "svc/web": service({ app: "old" }) },
    hints: [
      "Inspect the Deployment and Service separately.",
      "Use set image, scale --replicas=3, then set selector svc/web app=web.",
    ],
    solution: [
      "kubectl set image deployment/web web=nginx:1.27-alpine",
      "kubectl scale deployment/web --replicas=3",
      "kubectl set selector svc/web app=web",
    ],
    criteria: [
      [
        "Image",
        "Correct the web container image tag.",
        (s) => container(s, "web", "image") === image,
        (s) => String(container(s, "web", "image")),
      ],
      [
        "Replicas",
        "Set the desired count on the Deployment.",
        (s) => get(s, "deploy/web", "spec.replicas") === 3,
        (s) => String(get(s, "deploy/web", "spec.replicas")),
      ],
      [
        "Routing",
        "Service labels must match the Pod template.",
        (s) => get(s, "svc/web", "spec.selector.app") === "web" && get(s, "svc/web", "spec.ports.0.port") === 80,
      ],
    ],
  },
  {
    id: "hpa-autoscaling",
    ns: "team-teal",
    title: "Scale a renderer on CPU",
    minutes: 5,
    task: "Set the renderer container CPU request to 100m. Configure a HorizontalPodAutoscaler for Deployment renderer with 2 to 6 replicas targeting 60% average CPU utilization. Grade the configuration only.",
    resources: { "deploy/renderer": deploy("renderer", image) },
    hints: [
      "The utilization percentage needs a CPU request as its denominator.",
      "kubectl autoscale deployment NAME --min=N --max=N --cpu=NN% creates an HPA.",
    ],
    solution: [
      "kubectl set resources deploy/renderer --requests=cpu=100m",
      "kubectl autoscale deployment renderer --min=2 --max=6 --cpu=60%",
    ],
    criteria: [
      [
        "CPU baseline",
        "The request sets the utilization baseline.",
        (s) => container(s, "renderer", "resources.requests.cpu") === "100m",
      ],
      [
        "Scale limits",
        "Configure both bounds on the renderer HPA.",
        (s) => get(s, "hpa/renderer", "spec.minReplicas") === 2 && get(s, "hpa/renderer", "spec.maxReplicas") === 6,
      ],
      [
        "Target",
        "Set the average CPU target to 60 percent.",
        (s) => get(s, "hpa/renderer", "spec.targetCPUUtilizationPercentage") === 60,
      ],
    ],
  },
  {
    id: "rollout-rollback-strategy",
    ns: "team-dove",
    title: "Roll back the gateway safely",
    minutes: 6,
    task: "Revert Deployment gateway to its previous working image. Configure rolling updates to allow zero unavailable Pods and at most one extra Pod. Use integer limits.",
    resources: {
      "deploy/gateway": {
        spec: {
          ...(deploy("gateway", "nginx:missing").spec as object),
          strategy: { type: "RollingUpdate", rollingUpdate: { maxUnavailable: 1, maxSurge: 2 } },
        },
      },
    },
    hints: [
      "Inspect rollout history, then use rollout undo.",
      "Patch spec.strategy.rollingUpdate with maxUnavailable and maxSurge.",
    ],
    solution: [
      "kubectl rollout history deploy/gateway",
      "kubectl rollout undo deploy/gateway",
      patch("deployment/gateway", { spec: { strategy: { rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } } } }),
    ],
    criteria: [
      [
        "Revision",
        "Restore the prior image listed by rollout history.",
        (s) => container(s, "gateway", "image") === "nginx:1.26-alpine",
        (s) => String(container(s, "gateway", "image")),
      ],
      [
        "Availability",
        "Zero unavailable Pods preserves capacity.",
        (s) => get(s, "deploy/gateway", "spec.strategy.rollingUpdate.maxUnavailable") === 0,
      ],
      [
        "Surge",
        "Allow one replacement Pod above the desired count.",
        (s) => get(s, "deploy/gateway", "spec.strategy.rollingUpdate.maxSurge") === 1,
      ],
    ],
  },
  {
    id: "service-clusterip-nodeport",
    ns: "team-gull",
    title: "Fix two catalog entry points",
    minutes: 5,
    task: "Two catalog Services were prepared with wrong ports. Keep catalog as ClusterIP, listening on 8080 and forwarding to 80. Keep catalog-external as NodePort, listening on 80 and forwarding to 80 through node port 30080. Preserve both app=catalog selectors.",
    resources: {
      "svc/catalog": service({ app: "catalog" }, 80, 8080),
      "svc/catalog-external": service({ app: "catalog" }, 8080, 80, "NodePort"),
    },
    hints: [
      "Inspect both Services. port faces clients, targetPort faces Pods.",
      "A merge patch replaces spec.ports as a whole array. Include nodePort in the external entry.",
    ],
    solution: [
      patch("svc/catalog", { spec: { ports: [{ port: 8080, targetPort: 80 }] } }),
      patch("svc/catalog-external", { spec: { ports: [{ port: 80, targetPort: 80, nodePort: 30080 }] } }),
    ],
    criteria: [
      [
        "Internal",
        "Connect clients on 8080 to container port 80.",
        (s) =>
          get(s, "svc/catalog", "spec.ports.0.port") === 8080 &&
          get(s, "svc/catalog", "spec.ports.0.targetPort") === 80 &&
          get(s, "svc/catalog", "spec.type") === "ClusterIP",
      ],
      [
        "External",
        "NodePort and Service port are distinct.",
        (s) =>
          get(s, "svc/catalog-external", "spec.ports.0.nodePort") === 30080 &&
          get(s, "svc/catalog-external", "spec.ports.0.port") === 80 &&
          get(s, "svc/catalog-external", "spec.ports.0.targetPort") === 80 &&
          get(s, "svc/catalog-external", "spec.type") === "NodePort",
      ],
      [
        "Selectors",
        "Both Services route to the same app.",
        (s) => ["catalog", "catalog-external"].every((n) => get(s, "svc/" + n, "spec.selector.app") === "catalog"),
      ],
    ],
  },
  {
    id: "service-externalname",
    ns: "team-quail-dev",
    title: "Alias a production Service",
    minutes: 4,
    task: "Create an ExternalName Service billing that points to Service billing in namespace team-quail-prod. The cluster domain is cluster.local. Record the destination FQDN in fqdn.",
    hints: [
      "Service DNS names use SERVICE.NAMESPACE.svc.CLUSTER-DOMAIN.",
      "Use kubectl create service externalname NAME --external-name=FQDN.",
    ],
    solution: ["kubectl create service externalname billing --external-name=" + billing, "echo " + billing + " > fqdn"],
    criteria: [
      ["Alias", "ExternalName returns a DNS alias.", (s) => get(s, "svc/billing", "spec.type") === "ExternalName"],
      [
        "Destination",
        "Use the production namespace in the target name.",
        (s) => get(s, "svc/billing", "spec.externalName") === billing,
      ],
      [
        "DNS report",
        "Write the complete target DNS name.",
        (s) => filesFor("service-externalname")(s, "fqdn") === billing,
      ],
    ],
  },
  {
    id: "pvc-pending-mismatch",
    ns: "team-osprey",
    title: "Bind a Pending storage claim",
    minutes: 7,
    task: "Inspect PV osprey-pv and PVC ledger-data. Edit claim.json so the request matches the PV's full capacity and access mode. Keep the empty storage class. Delete and recreate only the unbound PVC from that file.",
    files: {
      "claim.json": JSON.stringify(
        { apiVersion: "v1", kind: "PersistentVolumeClaim", metadata: { name: "ledger-data" }, spec: storage },
        null,
        2,
      ),
    },
    resources: {
      "pv/osprey-pv": { spec: { capacity: { storage: "5Gi" }, accessModes: ["ReadWriteOnce"] } },
      "pvc/ledger-data": { spec: storage },
    },
    status: (s) => (bound(s) ? "ledger-data Bound · ledger Running" : "ledger Pending"),
    hints: [
      "Compare accessModes and capacity in kubectl get pv and kubectl get pvc.",
      "Use :%s/old/new/ in Vim for each field. Save with :wq before recreating the claim.",
    ],
    solution: [
      "kubectl get pv",
      "vim claim.json",
      ":%s/ReadWriteMany/ReadWriteOnce/",
      ":%s/10Gi/5Gi/",
      ":wq",
      "kubectl delete pvc ledger-data",
      "kubectl apply -f claim.json",
    ],
    criteria: [
      ["Access mode", "Match the mode offered by the PV.", claim],
      ["Capacity", "Request exactly the available storage and keep the class empty.", fits],
      [
        "Binding",
        "Keep the original volume and recreate the pending claim.",
        bound,
        (s) => (bound(s) ? "Bound" : "Pending"),
      ],
    ],
  },
];
export const cka: Seed[] = labs.map((l) => ({ ...l, track: "cka" }));
