import {
  Activity, Archive, Box, Boxes, CircleCheck, Container, FileCog, FolderOpen, HeartPulse, Image,
  Network, Package, Plug, RadioTower, RefreshCw,
} from "lucide-react";
import { docs, type Lessons } from "./material";

export const ckad: Lessons = {
  "application-design-build": {
    title: "Share files inside a Pod",
    summary: "An init container prepares a static site before the web server starts. An emptyDir volume carries the files across that boundary.",
    layout: "flow",
    nodes: [
      [Archive, "Init container", "unpack", "The init container writes index.html to its volume mount and exits successfully."],
      [FolderOpen, "Volume", "site", "The emptyDir belongs to the Pod. Its contents survive a restart of a container in that Pod."],
      [Container, "Web server", "/srv/www", "The app mounts the same volume at its document root and serves index.html."],
    ],
    example: "unpack:/out/index.html  →  site  →  web:/srv/www/index.html",
    question: "What happens to these files when the Pod is deleted and replaced?",
    options: ["They move to the new Pod", "The new Pod starts with an empty volume"], correct: 1,
    why: "Each Pod gets its own emptyDir. The new init container needs to prepare the files again.",
    source: docs("Volumes", "concepts/storage/volumes"),
  },
  "application-deployment": {
    title: "Replace a version gradually",
    summary: "A Deployment rolls out a new image by shifting replicas from the old ReplicaSet to a new one. Here it can add one extra Pod.",
    layout: "split",
    nodes: [
      [RefreshCw, "Deployment", "replicas: 3", "With maxSurge set to 1 and maxUnavailable set to 0, the rollout aims to keep three replicas available."],
      [Boxes, "Old version", "3 available", "The old version still handles traffic while the extra Pod starts."],
      [Image, "New version", "1 starting", "Once this Pod is available, the rollout can remove an old replica and continue."],
    ],
    example: "kubectl rollout status deployment/web",
    question: "The new Pod never becomes ready. What should the rollout do?",
    options: ["Wait with the old replicas available", "Delete all old replicas"], correct: 0,
    why: "Removing an available replica now would break the configured availability target.",
    source: docs("Rolling updates", "concepts/workloads/controllers/deployment"),
  },
  "application-observability-maintenance": {
    title: "Restart or stop sending traffic?",
    summary: "A slow dependency can prevent a healthy process from serving traffic. Separate readiness and liveness checks let Kubernetes respond differently.",
    layout: "split",
    nodes: [
      [Activity, "Container", "web", "The process is alive but still warming its cache. A restart would make it start over."],
      [RadioTower, "Readiness", "/ready", "A failed readiness check takes the Pod out of normal Service traffic until it recovers."],
      [HeartPulse, "Liveness", "/live", "Repeated failures can trigger a container restart. Reserve this for conditions a restart can fix."],
    ],
    example: "GET /ready → 503     GET /live → 200",
    question: "Which probe should fail while the cache warms?",
    options: ["Liveness", "Readiness"], correct: 1,
    why: "The process can finish warming its cache if it keeps running without traffic.",
    source: docs("Container probes", "concepts/workloads/pods/probes"),
  },
  "application-environment-configuration-security": {
    title: "Configure one image twice",
    summary: "Keep settings outside the image so you can run the same code in multiple environments. A ConfigMap can supply a value when the container starts.",
    layout: "join",
    nodes: [
      [Package, "Image", "api:v3", "The program reads LOG_LEVEL from its environment. Both environments use this build."],
      [FileCog, "ConfigMap", "level: info", "The Pod spec maps the level key to LOG_LEVEL through configMapKeyRef."],
      [Box, "Container", "LOG_LEVEL=info", "This running process has a snapshot of the value supplied at startup."],
    ],
    example: "kubectl get configmap api-settings -o yaml",
    question: "You edit the ConfigMap. How can you reliably refresh the environment?",
    options: ["Replace the Pods", "Wait for a live environment update"], correct: 0,
    why: "The new container reads the current value at startup. Existing environment variables stay unchanged.",
    source: docs("ConfigMaps", "concepts/configuration/configmap"),
  },
  "services-networking": {
    title: "Match the right ports",
    summary: "Clients use the port published by a Service. The Service forwards each connection to the target port on a selected backend.",
    layout: "flow",
    nodes: [
      [Plug, "Client", "web:80", "The client sends a request to the web Service on port 80."],
      [Network, "Service", "targetPort", "The selector finds the web Pods. The targetPort field identifies the backend port."],
      [CircleCheck, "Application", "TCP 8080", "The process listens on port 8080 on the Pod network. The target port must match."],
    ],
    example: "kubectl expose deployment web --port=80 --target-port=8080",
    question: "The process moves to 9090. Which Service field should follow it?",
    options: ["port", "targetPort"], correct: 1,
    why: "The client can keep using port 80 while targetPort points to 9090.",
    source: docs("Service ports", "concepts/services-networking/service"),
  },
};
