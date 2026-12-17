import {
  Activity, Box, Boxes, ChartLine, FileText, GitBranch, Network, Package, RefreshCw, Server, Workflow,
} from "lucide-react";
import { docs, type Lessons } from "./material";

export const kcna: Lessons = {
  "kubernetes-fundamentals": {
    title: "Where do the Pods come from?",
    summary: "You ask for three copies of a web app. Kubernetes divides the work between two controllers that keep checking what exists.",
    layout: "flow",
    nodes: [
      [FileText, "Deployment", "web", "The Deployment describes the desired version and replica count."],
      [Boxes, "ReplicaSet", "desired = 3", "The Deployment manages a ReplicaSet. Its controller creates Pods to reach the target."],
      [Box, "Pods", "3 running", "Each Pod runs a copy. Deleting a Pod leaves a gap the controller can fill."],
    ],
    example: "kubectl get deployments,replicasets,pods",
    question: "Which controller directly creates a replacement Pod?",
    options: ["ReplicaSet", "Deployment"], correct: 0,
    why: "The Deployment manages ReplicaSets. Each ReplicaSet manages its own set of Pods.",
    source: docs("Deployments", "concepts/workloads/controllers/deployment"),
  },
  "container-orchestration": {
    title: "A stable address for changing Pods",
    summary: "A client needs one address for the catalogue even when individual replicas move. A Service gives it a stable destination.",
    layout: "split",
    nodes: [
      [Network, "Service", "catalogue", "The Service selects ready backends using labels. A connection can reach either one."],
      [Server, "Pod A", "10.0.1.7", "This replica can disappear during an update. Its replacement may have a different IP address."],
      [Server, "Pod B", "10.0.2.9", "While the other replica is replaced, this ready Pod can keep receiving new connections."],
    ],
    example: "kubectl get endpointslices -l kubernetes.io/service-name=catalogue",
    question: "Which address should a client in the same namespace use?",
    options: ["Pod A’s IP", "The Service name"], correct: 1,
    why: "The name catalogue resolves to the Service even when the set of backend Pods changes.",
    source: docs("Services", "concepts/services-networking/service"),
  },
  "cloud-native-application-delivery": {
    title: "From a change to a running release",
    summary: "Continuous integration checks the change. In a GitOps workflow, a controller pulls the approved deployment settings and applies them.",
    layout: "flow",
    nodes: [
      [GitBranch, "Change", "commit b51", "The team reviews a change and the build pipeline tests the application."],
      [Package, "Release", "web:v2", "The pipeline publishes an image. A reviewed change records its version in the deployment repository."],
      [RefreshCw, "Reconcile", "v1 → v2", "A controller compares the live deployment with Git and works to remove the difference."],
    ],
    example: "Git requests web:v2 · the cluster still runs web:v1",
    question: "Which step should notice the version difference?",
    options: ["Reconciliation", "Unit testing"], correct: 0,
    why: "The controller compares the requested version with the running one. Unit tests check the code.",
    source: ["OpenGitOps principles", "https://opengitops.dev/"],
  },
  "cloud-native-architecture": {
    title: "Why is checkout slow?",
    summary: "A metric shows a trend across many requests. A trace follows one request as it moves through several services.",
    layout: "join",
    nodes: [
      [ChartLine, "Metric", "p95 = 2.4 s", "About 95% of requests finished within 2.4 seconds in this window. Compare that with the normal value."],
      [Workflow, "Trace", "order #37", "A trace breaks the order into timed operations. One call to payments took 2.1 seconds."],
      [Activity, "Lead", "payments", "Check more slow traces before concluding that payments explains the trend."],
    ],
    example: "checkout 2.3 s  →  payments 2.1 s  →  bank 1.9 s",
    question: "What shows the time spent in a single nested call?",
    options: ["A percentile alone", "A trace span"], correct: 1,
    why: "A span represents an operation with a start and end time. A percentile summarises many observations.",
    source: ["OpenTelemetry signals", "https://opentelemetry.io/docs/concepts/signals/"],
  },
};
