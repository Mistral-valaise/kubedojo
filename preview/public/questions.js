const questions = [
  {
    "track": "KCNA",
    "flow": [
      "3 desired",
      "2 present",
      "1 replacement"
    ],
    "title": "A Pod of a Deployment is deleted",
    "stem": "A Deployment has `replicas: 3` and three running Pods. An engineer deletes one of the Pods with\n`kubectl delete pod`.\n\nWhat happens next?",
    "options": [
      {
        "text": "The kubelet restarts the deleted Pod on the node where it was running",
        "explain": "A kubelet restarts failed containers of Pods that still exist on its node. Here the Pod object itself is gone, so there is nothing left for the kubelet to restart."
      },
      {
        "text": "The ReplicaSet controller creates a new Pod from the Pod template",
        "correct": true
      },
      {
        "text": "The kube-scheduler creates a new Pod and binds it to a free node",
        "explain": "The scheduler never creates Pods. It only assigns Pods that already exist, and have no node yet, to a node."
      },
      {
        "text": "The Deployment runs with two Pods until somebody scales it again",
        "explain": "That would be imperative behaviour. `replicas: 3` is a desired state that is enforced all the time, not a command that was executed once."
      }
    ],
    "explanation": "Kubernetes objects describe a desired state, and controllers are control loops that keep moving the current state towards it. The Deployment's ReplicaSet wants three Pods and sees two, so its controller asks the API server to create a third one from the Pod template. The new Pod has a new name and may land on another node; the scheduler and a kubelet then do their usual part."
  },
  {
    "track": "KCNA",
    "flow": [
      "Deadlock",
      "Threshold reached",
      "Container restart"
    ],
    "title": "What a failing liveness probe leads to",
    "stem": "A container has a liveness probe and a readiness probe. After some hours the application deadlocks:\nthe process is still there, but the liveness probe now fails on every attempt and exceeds its\nfailure threshold.\n\nHow does Kubernetes react to the failed liveness probe?",
    "options": [
      {
        "text": "The kubelet restarts the container",
        "correct": true
      },
      {
        "text": "The Pod is removed from the endpoints of its Services",
        "explain": "That is what a failing readiness probe causes: the container keeps running and receives no traffic until the probe succeeds again. It does not repair a deadlock."
      },
      {
        "text": "The Pod is deleted and its ReplicaSet creates a new one",
        "explain": "Probes act on containers, not on Pods. The Pod object stays, with the same name and IP, and its restart counter goes up."
      },
      {
        "text": "The node is tainted so that no further Pods are placed on it",
        "explain": "Node conditions and taints reflect the health of the node itself, for example memory pressure. A probe of one container says nothing about the node."
      }
    ],
    "explanation": "A liveness probe decides when a container has to be restarted: if it fails more often than its threshold allows, the kubelet kills the container and starts it again according to the Pod's restart policy. A readiness probe decides whether the container gets traffic, and a startup probe holds the other two back until a slow application has started. If the restarted container keeps failing, the Pod shows CrashLoopBackOff, the growing delay between restarts."
  },
  {
    "track": "KCSA",
    "flow": [
      "Deployment stored",
      "Pod evaluated",
      "Pod refused"
    ],
    "title": "Pod Security Admission and a Deployment",
    "stem": "A namespace carries only the label `pod-security.kubernetes.io/enforce: baseline`. A user applies a\nDeployment in it whose Pod template sets `privileged: true` for its container.\n\nWhat is the result?",
    "options": [
      {
        "text": "The Deployment is rejected by the API server and is not stored",
        "explain": "Enforce mode is not applied to workload resources such as Deployments, only to the Pods made from them. The `warn` and `audit` modes are the ones that look at Pod templates."
      },
      {
        "text": "The Deployment is created, and its Pods run with `privileged` set to false",
        "explain": "Pod Security Admission validates and never mutates. It does not repair a Pod spec; it accepts or rejects it."
      },
      {
        "text": "The Deployment is created, and its Pods run with an audit annotation",
        "explain": "That is the `audit` mode: the violation is recorded in the audit log and the Pod is allowed. This namespace sets `enforce`."
      },
      {
        "text": "The Deployment is created, but each of its Pods is rejected",
        "correct": true
      }
    ],
    "explanation": "In enforce mode a policy violation causes the Pod to be rejected, and enforce is applied to Pod objects only, not to workload resources. The Deployment and its ReplicaSet are therefore stored, and the failure appears where the ReplicaSet tries to create Pods: no replicas come up. To catch this when the workload is applied, set the `warn` and `audit` labels too, because those modes are applied to workload resources as well."
  }
];
