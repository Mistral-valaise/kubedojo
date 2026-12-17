import {
  Box, Boxes, CircleCheck, Cloud, Database, File, FileQuestion, Filter, HardDrive,
  Network, ScanSearch, Server, Tags, Workflow,
} from "lucide-react";
import { docs, type Lessons } from "./material";

export const cka: Lessons = {
  troubleshooting: {
    title: "Why is the Pod still Pending?",
    summary: "A Pod can remain Pending before the scheduler finds a node. Compare the Pod’s needs with what each node can offer.",
    layout: "join",
    nodes: [
      [Box, "Pod request", "2 CPU", "A single container requests two CPU cores. The scheduler needs room for both on one node."],
      [Server, "Available", "1 CPU each", "After existing requests, each of two nodes has one allocatable core left for new workloads."],
      [ScanSearch, "Event", "FailedScheduling", "The scheduler reports insufficient CPU. Check the latest events before changing the workload."],
    ],
    example: "kubectl describe pod report",
    question: "Can the scheduler combine the spare CPU from both nodes for this Pod?",
    options: ["Yes", "No"], correct: 1,
    why: "A Pod runs on a single node. Two spare cores across different nodes cannot satisfy this request.",
    source: docs("Resource requests", "concepts/configuration/manage-resources-containers"),
  },
  "cluster-architecture": {
    title: "Follow a write through the control plane",
    summary: "Scaling a Deployment changes its desired state. The API server accepts the update and the controllers work toward that target.",
    layout: "flow",
    nodes: [
      [File, "Client", "kubectl", "The client sends an authenticated request to update the replica count."],
      [Cloud, "API server", "scale → 4", "The API server checks permissions and validates the change before persisting it."],
      [Database, "etcd", "desired = 4", "The cluster store holds the updated object. Controllers observe the change through the API."],
    ],
    example: "kubectl scale deployment/web --replicas=4",
    question: "Does a successful scale request guarantee four ready Pods immediately?",
    options: ["No", "Yes"], correct: 0,
    why: "The request changes the target. Scheduling, pulling images and passing readiness checks take time.",
    source: docs("Cluster components", "concepts/overview/components"),
  },
  "services-networking": {
    title: "Find the missing backends",
    summary: "A Service name resolves, yet requests fail. Check whether its selector matches the labels of the intended Pods in the same namespace.",
    layout: "join",
    nodes: [
      [Filter, "Selector", "app=web", "The Service only includes Pods with the requested key and value."],
      [Tags, "Pod label", "app=shop", "The intended replica is ready, but its label value differs from the selector."],
      [Network, "EndpointSlice", "0 backends", "The controller finds no matching Pods. Confirm the intended labels before changing the selector."],
    ],
    example: "kubectl get service web -o yaml\nkubectl get pods --show-labels",
    question: "Which selector matches the existing Pod?",
    options: ["app=web", "app=shop"], correct: 1,
    why: "A selector checks labels. The name of the Service does not determine the Pod label.",
    source: docs("EndpointSlices", "concepts/services-networking/endpoint-slices"),
  },
  "workloads-scheduling": {
    title: "Choose an eligible node",
    summary: "A nodeSelector limits a Pod to nodes with matching labels. Only eligible nodes enter the final scheduling decision.",
    layout: "split", rightBlocked: true,
    nodes: [
      [Workflow, "Pod", "disk: ssd", "The Pod template requires an SSD. This is a hard placement constraint."],
      [CircleCheck, "Node A", "disk=ssd", "Node A passes this filter. It still needs enough resources and must pass all other filters."],
      [Server, "Node B", "disk=hdd", "Even with room for many Pods, node B fails the required label check."],
    ],
    example: "kubectl get nodes -L disk",
    question: "What happens if node A is full and node B is idle?",
    options: ["The Pod waits", "The Pod goes to B"], correct: 0,
    why: "Spare capacity cannot override a required nodeSelector.",
    source: docs("Node selection", "concepts/scheduling-eviction/assign-pod-node"),
  },
  storage: {
    title: "Keep data across Pod replacements",
    summary: "A workload refers to a named storage claim. The claim binds to a persistent volume that can outlive an individual Pod.",
    layout: "flow",
    nodes: [
      [Boxes, "Pod", "/data", "The container mounts the volume at /data. The Pod spec references a claim in its namespace."],
      [FileQuestion, "Claim", "reports · 5Gi", "The PersistentVolumeClaim requests capacity and an access mode. Bound means it has a matching volume."],
      [HardDrive, "Volume", "pv-42", "The PersistentVolume represents the underlying storage. A replacement Pod can reuse the bound claim."],
    ],
    example: "kubectl get pvc reports\nkubectl get pv pv-42",
    question: "Which object should the replacement Pod reference to reuse the data?",
    options: ["A fresh emptyDir", "The same claim"], correct: 1,
    why: "Reusing the claim keeps the existing binding, subject to the volume’s access rules.",
    source: docs("Persistent volumes", "concepts/storage/persistent-volumes"),
  },
};
