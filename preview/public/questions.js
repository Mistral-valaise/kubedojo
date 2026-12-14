const questions = [
  {
    "track": "KCNA",
    "flow": [
      "1. Desired State",
      "2. Observe Cluster",
      "3. Diff & Reconcile"
    ],
    "title": "Trying a new version on a small share of traffic",
    "stem": "Version 2 of a web application is started next to version 1. At first it receives 5% of the live\nrequests. The team compares the error rates of both versions, then raises the share step by step\nuntil version 2 serves everything; at any step it can send all traffic back to version 1.\n\nWhich rollout strategy is this?",
    "options": [
      {
        "text": "Canary deployment",
        "correct": true,
        "explain": ""
      },
      {
        "text": "Blue-green deployment",
        "correct": false,
        "explain": "Blue-green keeps two complete environments and switches all production traffic from one to the other at once, after the idle one has been tested. There is no phase with a small share."
      },
      {
        "text": "Rolling update",
        "correct": false,
        "explain": "A rolling update replaces Pods of the old version by new ones in steps, limited by `maxSurge` and `maxUnavailable`. It runs through on its own and does not hold a traffic share for observation."
      },
      {
        "text": "Recreate deployment",
        "correct": false,
        "explain": "Recreate stops all Pods of the old version before it starts the new ones. It causes downtime and never runs both versions together."
      }
    ],
    "explanation": "A canary deployment sends a small part of the live traffic to the new version and moves the rest gradually, so problems show up under real conditions while few users are affected and the way back is short. In Kubernetes the simple form is two Deployments behind one Service, with the replica counts setting the ratio; service meshes and Gateway API can weight traffic precisely."
  },
  {
    "track": "KCNA",
    "flow": [
      "1. Desired State",
      "2. Observe Cluster",
      "3. Diff & Reconcile"
    ],
    "title": "Who moves a CNCF project to the next maturity level",
    "stem": "An incubating CNCF project applies for graduation. Its application is checked against the graduation\ncriteria in a due diligence process.\n\nWhich body admits projects to the CNCF and decides on their maturity level?",
    "options": [
      {
        "text": "The CNCF Governing Board",
        "correct": false,
        "explain": "The Governing Board is responsible for marketing, business oversight and the budget of the CNCF. By its charter it does not make the technical decisions."
      },
      {
        "text": "The Kubernetes Steering Committee",
        "correct": false,
        "explain": "It governs one project, Kubernetes, with its SIGs and working groups. It has no say over other CNCF projects."
      },
      {
        "text": "A CNCF Technical Advisory Group (TAG)",
        "correct": false,
        "explain": "TAGs bring expertise in an area such as security or infrastructure and support the projects in it. They advise; they do not take the decision."
      },
      {
        "text": "The CNCF Technical Oversight Committee (TOC)",
        "correct": true,
        "explain": ""
      }
    ],
    "explanation": "The TOC is the technical governing body of the CNCF: it admits and oversees all projects and evaluates whether a project meets the criteria of a level. The levels are sandbox (experimental, early), incubating (gaining adoption, becoming stable) and graduated (highly mature, proven in production); inactive projects are archived."
  },
  {
    "track": "KCNA",
    "flow": [
      "1. Desired State",
      "2. Observe Cluster",
      "3. Diff & Reconcile"
    ],
    "title": "What the access mode ReadWriteOnce permits",
    "stem": "A PersistentVolumeClaim requests the access mode `ReadWriteOnce` and is bound to a volume. Several\nPods refer to this claim.\n\nWhich use of the volume does this access mode permit?",
    "options": [
      {
        "text": "Read-write by exactly one Pod in the whole cluster",
        "correct": false,
        "explain": "That is ReadWriteOncePod. The \"Once\" in ReadWriteOnce counts nodes, not Pods."
      },
      {
        "text": "Read-write by Pods on many nodes at the same time",
        "correct": false,
        "explain": "That is ReadWriteMany, which needs storage that can be shared between nodes, such as a network file system."
      },
      {
        "text": "Read-write by Pods that all run on one single node",
        "correct": true,
        "explain": ""
      },
      {
        "text": "Read-write on one node and read-only on all other nodes",
        "correct": false,
        "explain": "No access mode combines the two. ReadOnlyMany lets many nodes mount the volume read-only; a volume is mounted in one mode at a time."
      }
    ],
    "explanation": "Access modes describe how a volume may be mounted. ReadWriteOnce allows a read-write mount by a single node, so several Pods can use the volume as long as they run on that node. ReadOnlyMany and ReadWriteMany allow many nodes, read-only or read-write. ReadWriteOncePod is the mode that restricts the volume to one Pod in the whole cluster."
  }
];
