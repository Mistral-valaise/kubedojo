window.KUBEDOJO_ACADEMY = {
  "version": "1.0.0",
  "lessonCount": 30,
  "tracks": [
    {
      "id": "kcna",
      "short": "KCNA",
      "title": "Kubernetes and Cloud Native Associate",
      "kind": "theory",
      "description": "The foundations of Kubernetes and the cloud native ecosystem. Multiple-choice exam: you answer questions about concepts, no terminal involved.",
      "lessonCount": 4
    },
    {
      "id": "kcsa",
      "short": "KCSA",
      "title": "Kubernetes and Cloud Native Security Associate",
      "kind": "theory",
      "description": "The security foundations of Kubernetes and cloud native platforms. Multiple-choice exam: you answer questions about concepts, no terminal involved.",
      "lessonCount": 6
    },
    {
      "id": "cka",
      "short": "CKA",
      "title": "Certified Kubernetes Administrator",
      "kind": "practical",
      "description": "Install, configure and operate Kubernetes clusters. Performance-based exam: you solve real tasks on real clusters from a terminal.",
      "lessonCount": 5
    },
    {
      "id": "ckad",
      "short": "CKAD",
      "title": "Certified Kubernetes Application Developer",
      "kind": "practical",
      "description": "Design, build, configure and expose applications on Kubernetes. Performance-based exam: you solve real tasks on a real cluster from a terminal.",
      "lessonCount": 5
    },
    {
      "id": "cks",
      "short": "CKS",
      "title": "Certified Kubernetes Security Specialist",
      "kind": "practical",
      "description": "Secure container-based applications and Kubernetes platforms during build, deployment and runtime. Performance-based exam on real clusters; requires CKA-level skills.",
      "lessonCount": 6
    },
    {
      "id": "linux",
      "short": "Linux",
      "title": "Linux & Vim Essentials",
      "kind": "skills",
      "description": "The shell skills every hands-on Kubernetes exam takes for granted: finding your way around a Linux host, working with files, text and processes, and editing in Vim. Hands-on exercises on a real Linux host; no cluster involved.",
      "lessonCount": 4
    }
  ],
  "lessons": [
    {
      "id": "kcna/cloud-native-application-delivery",
      "track": "KCNA",
      "trackId": "kcna",
      "slug": "cloud-native-application-delivery",
      "title": "Cloud Native Application Delivery",
      "weight": 16,
      "objective": "Application delivery with GitOps and CI/CD, and debugging what was delivered.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**16% of the exam.** How a change travels from a commit into a cluster, and how to look at it once it runs. The questions ask for vocabulary and for the difference between neighbouring terms, not for commands typed from memory."
            }
          ]
        },
        {
          "heading": "CI and the two CDs",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Term",
                "Automated up to",
                "Ends with"
              ],
              "rows": [
                [
                  "Continuous integration (CI)",
                  "merge, build, test",
                  "a tested artifact, for example a container image"
                ],
                [
                  "Continuous delivery (CD)",
                  "deployment into an acceptance environment",
                  "a release that is ready for production"
                ],
                [
                  "Continuous deployment (CD)",
                  "deployment into production",
                  "the change is live, no manual gate"
                ]
              ]
            },
            {
              "type": "p",
              "text": "CI is the precondition for both CDs. A pipeline chains the stages; what separates the terms is where the automation stops."
            }
          ]
        },
        {
          "heading": "GitOps",
          "blocks": [
            {
              "type": "p",
              "text": "GitOps applies the Kubernetes idea of desired state to delivery itself. The OpenGitOps principles:"
            },
            {
              "type": "p",
              "text": "1. **Declarative**: the desired state is described, not scripted. 2. **Versioned and immutable**: it is stored with a complete history, typically in Git. 3. **Pulled automatically**: software agents fetch the desired state from the source. 4. **Continuously reconciled**: the agents compare actual and desired state all the time and correct the difference."
            },
            {
              "type": "table",
              "headers": [
                "",
                "Push (classic pipeline)",
                "Pull (GitOps)"
              ],
              "rows": [
                [
                  "Who applies",
                  "the CI/CD system, from outside",
                  "an agent inside the cluster"
                ],
                [
                  "Credentials for the cluster",
                  "held by the pipeline",
                  "stay in the cluster"
                ],
                [
                  "Manual change in the cluster",
                  "stays until the next run",
                  "is detected as drift and reverted"
                ],
                [
                  "Rollback",
                  "run an older pipeline",
                  "revert the commit"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Argo CD (part of the Argo project) and Flux are graduated CNCF projects built for the pull side."
            }
          ]
        },
        {
          "heading": "Helm and Kustomize",
          "blocks": [
            {
              "type": "p",
              "text": "Both produce the manifests for one application in several variants. They do it differently."
            },
            {
              "type": "table",
              "headers": [
                "",
                "Helm",
                "Kustomize"
              ],
              "rows": [
                [
                  "Idea",
                  "package manager",
                  "customisation without templates"
                ],
                [
                  "Unit",
                  "**chart**: templates plus default values",
                  "**base**: plain manifests plus `kustomization.yaml`"
                ],
                [
                  "Variant",
                  "your own **values** at install time",
                  "an **overlay** that refers to bases and patches them"
                ],
                [
                  "In kubectl",
                  "no, separate `helm` CLI",
                  "yes: `kubectl apply -k`, `kubectl kustomize`"
                ],
                [
                  "Tracks what it installed",
                  "yes",
                  "no"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Helm's three nouns: a **chart** is the package, a **repository** is where charts are collected and shared, a **release** is one installed instance of a chart in a cluster. The same chart installed twice gives two releases. Every upgrade or rollback of a release adds a **revision**, which is what `helm rollback` goes back to."
            },
            {
              "type": "p",
              "text": "In Kustomize a base knows nothing about its overlays and can serve many of them, for example one per environment. Generators create ConfigMaps and Secrets from files with a content hash in the name, so a changed configuration rolls the Pods."
            }
          ]
        },
        {
          "heading": "Rollout strategies",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Strategy",
                "How the new version arrives",
                "Old and new together",
                "Price"
              ],
              "rows": [
                [
                  "Recreate",
                  "all old Pods stop, then new ones start",
                  "never",
                  "downtime"
                ],
                [
                  "Rolling update",
                  "Pods are replaced step by step",
                  "during the rollout",
                  "both versions must be compatible"
                ],
                [
                  "Blue-green",
                  "a second complete environment is built and tested, then all traffic switches at once",
                  "both exist, one serves",
                  "double resources"
                ],
                [
                  "Canary",
                  "a small share of live traffic goes to the new version and grows",
                  "yes, by intent",
                  "needs traffic control and monitoring"
                ]
              ]
            },
            {
              "type": "p",
              "text": "A Deployment knows only `RollingUpdate` (the default) and `Recreate`. `maxSurge` says how many Pods may exist above the desired number during the update, `maxUnavailable` how many may be missing. `kubectl rollout undo` returns to the previous revision. Blue-green and canary are patterns built on top: two Deployments and a Service selector or replica ratio, or weighted routes in Gateway API, a service mesh, Argo Rollouts or Flagger."
            }
          ]
        },
        {
          "heading": "Debugging what was delivered",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Command",
                "Shows",
                "Needs"
              ],
              "rows": [
                [
                  "`kubectl get`",
                  "status at a glance: READY, STATUS, RESTARTS",
                  "the object"
                ],
                [
                  "`kubectl describe`",
                  "specification, container states and the **events**",
                  "the object"
                ],
                [
                  "`kubectl logs`",
                  "stdout and stderr of a container; `--previous` for the instance before the restart",
                  "a container that has started once"
                ],
                [
                  "`kubectl exec`",
                  "runs a program **from the container's image** inside the container",
                  "a running container with that program"
                ],
                [
                  "`kubectl debug`",
                  "adds an ephemeral container, copies a Pod, or opens a Pod on a node",
                  "permission for it"
                ]
              ]
            },
            {
              "type": "p",
              "text": "An **ephemeral container** is a temporary container added to a running Pod for troubleshooting. It brings its own image, and with it the tools that a minimal or distroless application image lacks. It has no ports and no probes, is never restarted, and cannot be removed from the Pod again. With `--target` it shares the process namespace of an application container."
            },
            {
              "type": "p",
              "text": "`kubectl debug` in its three forms: `kubectl debug -it <pod> --image=busybox --target=<container>` for the running Pod, `--copy-to=<name>` for a modified copy of the Pod (other image, other command), and `kubectl debug node/<node> -it --image=busybox` for a Pod on the node with the host filesystem mounted."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Continuous delivery and continuous deployment share an abbreviation. Delivery makes every change"
              ]
            },
            {
              "type": "p",
              "text": "releasable, deployment releases every change."
            },
            {
              "type": "ul",
              "items": [
                "GitOps is not \"manifests are in Git\". Without an agent that pulls and reconciles it is a pipeline"
              ]
            },
            {
              "type": "p",
              "text": "with a repository."
            },
            {
              "type": "ul",
              "items": [
                "A chart is not a release, and a release is not a revision.",
                "Rolling update is a Deployment strategy; blue-green and canary are not values of"
              ]
            },
            {
              "type": "p",
              "text": "`spec.strategy.type`."
            },
            {
              "type": "ul",
              "items": [
                "Events come from Kubernetes (scheduled, pulled, killed), logs come from the application. A Pod that"
              ]
            },
            {
              "type": "p",
              "text": "never started has events and no logs."
            },
            {
              "type": "ul",
              "items": [
                "`kubectl exec` enters an existing container; `kubectl debug` adds a new one."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "exposing-new-version-to-few-users",
          "title": "Trying a new version on a small share of traffic",
          "difficulty": "easy",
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
          "id": "gitops-setup-by-the-principles",
          "title": "A delivery setup that follows the OpenGitOps principles",
          "difficulty": "medium",
          "stem": "A team wants to run its cluster according to the OpenGitOps principles. The manifests for all\nenvironments are already kept as declarative files in a Git repository.\n\nWhich way of getting them into the cluster matches the principles?",
          "options": [
            {
              "text": "A CI job runs `kubectl apply` against the cluster after every merge",
              "correct": false,
              "explain": "This is a push: the pipeline acts once per merge and holds cluster credentials. Nothing watches the cluster afterwards, so a manual change stays unnoticed until the next merge."
            },
            {
              "text": "An agent in the cluster pulls the repository and keeps reconciling",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Operators apply changes by hand and commit them to Git afterwards",
              "correct": false,
              "explain": "Then Git is a record of what somebody did, not the source of the desired state. In GitOps the change is made in Git first and software applies it."
            },
            {
              "text": "A webhook rebuilds and pushes the container images on every commit",
              "correct": false,
              "explain": "Building and publishing images is continuous integration. It produces artifacts; it does not bring the cluster to a desired state."
            }
          ],
          "explanation": "OpenGitOps names four principles: the desired state is declarative; it is stored versioned and immutable, with a complete history; software agents pull it automatically from the source; and they continuously reconcile, observing the actual state and applying the desired one. The last two separate GitOps from a pipeline that pushes: an agent, for example from the CNCF projects Argo or Flux, fetches the declarations itself and corrects drift whenever it appears."
        },
        {
          "id": "helm-installed-instance",
          "title": "Helm's name for an installed instance",
          "difficulty": "easy",
          "stem": "A team needs two independent databases in one cluster. It runs `helm install` twice with the same\ndatabase package, each time with a different name and different values.\n\nWhat does Helm call each of the two results that now run in the cluster?",
          "options": [
            {
              "text": "A chart",
              "correct": false,
              "explain": "The chart is the package: the templates and default values needed to run an application. Both installations here come from the same chart."
            },
            {
              "text": "A repository",
              "correct": false,
              "explain": "A repository is the place where charts are collected and shared, comparable to a package archive."
            },
            {
              "text": "A revision",
              "correct": false,
              "explain": "A revision is one version in the history of a single installation: it starts at 1 and goes up with every upgrade or rollback."
            },
            {
              "text": "A release",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "Helm works with three concepts. A chart is a Helm package, a repository is where charts are collected and shared, and a release is an instance of a chart running in a cluster. One chart can be installed many times; each installation merges the chart with its own values and is tracked as a separate release under its own name, which is also what `helm upgrade` and `helm rollback` act on."
        },
        {
          "id": "inspecting-container-without-shell",
          "title": "Inspecting a running container whose image has no shell",
          "difficulty": "hard",
          "stem": "The container `app` of Pod `api` is built from a distroless image: it contains the application\nbinary and nothing else. The application misbehaves only in this one Pod, and the team wants to look\nat its processes with the usual tools while it keeps running.\n\nWhich command makes that possible?",
          "options": [
            {
              "text": "`kubectl exec -it api -c app -- sh`",
              "correct": false,
              "explain": "`exec` starts a program that exists in the container's image. A distroless image has no shell and no tools, so there is nothing to start."
            },
            {
              "text": "`kubectl debug -it api --image=busybox --copy-to=api-debug`",
              "correct": false,
              "explain": "`--copy-to` creates a second Pod from the same specification and debugs that one. The copy is a fresh start and does not show the state of the Pod that misbehaves."
            },
            {
              "text": "`kubectl debug -it api --image=busybox --target=app`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "`kubectl attach -it api -c app`",
              "correct": false,
              "explain": "`attach` connects to the input and output of the process that already runs in the container. It shows what the application prints and offers no tools."
            }
          ],
          "explanation": "`kubectl debug` adds an ephemeral container to the running Pod: a temporary container with its own image, here one that brings a shell and tools. `--target` places it in the process namespace of the named container, so its processes are visible. Ephemeral containers exist for exactly the cases where `kubectl exec` is not enough, a crashed container or an image without debugging utilities. They are never restarted and cannot be removed from the Pod again."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcna/cloud-native-architecture",
      "track": "KCNA",
      "trackId": "kcna",
      "slug": "cloud-native-architecture",
      "title": "Cloud Native Architecture",
      "weight": 12,
      "objective": "Observability, the cloud native ecosystem and its principles, community and collaboration.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**12% of the exam.** The view from above: how you know what a system is doing, the building blocks around Kubernetes and the standards between them, and how the community behind all of it is organised."
            }
          ]
        },
        {
          "heading": "Observability",
          "blocks": [
            {
              "type": "p",
              "text": "Observability is the ability to understand the inner state of a system from its outputs. The outputs are called **signals** or telemetry."
            },
            {
              "type": "table",
              "headers": [
                "Signal",
                "What it is",
                "Answers"
              ],
              "rows": [
                [
                  "Metrics",
                  "numeric measurements over time",
                  "how much, how often, how fast? Is something wrong?"
                ],
                [
                  "Logs",
                  "timestamped records of events",
                  "what exactly happened in this component?"
                ],
                [
                  "Traces",
                  "the path of one request through all services, built from **spans**",
                  "where did this request spend its time or fail?"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "**Prometheus** is the metrics system of the ecosystem. The server **pulls**: it scrapes an HTTP"
              ]
            },
            {
              "type": "p",
              "text": "endpoint that each target exposes, and stores the samples as time series, identified by a metric name and labels. PromQL queries them. Short-lived jobs push to a **Pushgateway**, which is scraped in turn; alerts go to the **Alertmanager**; Grafana is the usual place for dashboards."
            },
            {
              "type": "ul",
              "items": [
                "**OpenTelemetry** is a vendor-neutral framework to generate, collect and export traces, metrics and"
              ]
            },
            {
              "type": "p",
              "text": "logs: APIs and SDKs for instrumentation, the OTLP protocol, and the **Collector** that receives, processes and exports telemetry. It is **not a backend**: storing and displaying the data is left to other tools such as Prometheus or Jaeger."
            },
            {
              "type": "ul",
              "items": [
                "In Kubernetes a container logs to stdout and stderr, the node keeps the files, `kubectl logs` reads"
              ]
            },
            {
              "type": "p",
              "text": "them. Logs that must survive Pods and nodes need a cluster-level logging solution."
            },
            {
              "type": "table",
              "headers": [
                "Term",
                "Is",
                "Example"
              ],
              "rows": [
                [
                  "SLI, indicator",
                  "a measurement of service quality",
                  "share of successful requests"
                ],
                [
                  "SLO, objective",
                  "the target for an SLI over a period",
                  "99.9% over 30 days"
                ],
                [
                  "SLA, agreement",
                  "a contract with consequences if the level is missed",
                  "credit below 99.5%"
                ],
                [
                  "Error budget",
                  "100% minus the SLO",
                  "0.1% of requests may fail"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Autoscaling",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Autoscaler",
                "Changes",
                "Reacts to"
              ],
              "rows": [
                [
                  "HorizontalPodAutoscaler (HPA)",
                  "the number of Pods of a workload",
                  "CPU, memory or other metrics"
                ],
                [
                  "VerticalPodAutoscaler (VPA)",
                  "the resource requests of Pods",
                  "observed usage"
                ],
                [
                  "Cluster Autoscaler, Karpenter",
                  "the number of nodes",
                  "Pods that cannot be scheduled; unused nodes"
                ],
                [
                  "KEDA",
                  "the number of Pods, down to zero",
                  "events, such as the length of a queue"
                ]
              ]
            },
            {
              "type": "p",
              "text": "The HPA is part of Kubernetes and needs a source of metrics, usually metrics-server. VPA, node autoscalers and KEDA are add-ons. Horizontal means more copies, vertical means bigger copies. A DaemonSet cannot be scaled horizontally."
            }
          ]
        },
        {
          "heading": "Serverless and service mesh",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Serverless** abstracts servers away from the user: the provider operates and scales the capacity,"
              ]
            },
            {
              "type": "p",
              "text": "on demand and without action by the user, and charges by use. Functions as a Service is the best-known form; Knative brings the model to Kubernetes."
            },
            {
              "type": "ul",
              "items": [
                "A **service mesh** manages the traffic between services and adds reliability (retries, timeouts),"
              ]
            },
            {
              "type": "p",
              "text": "observability and security (mutual TLS) uniformly, **without changes to application code**. Classically a proxy runs as a sidecar in every Pod. The proxies are the **data plane**: all traffic between services passes through them. The **control plane** configures them. Istio and Linkerd are graduated CNCF projects of this kind."
            }
          ]
        },
        {
          "heading": "Open standards",
          "blocks": [
            {
              "type": "p",
              "text": "Kubernetes stays replaceable piece by piece because its edges are interfaces, not products."
            },
            {
              "type": "table",
              "headers": [
                "Standard",
                "Between",
                "Examples of implementations"
              ],
              "rows": [
                [
                  "OCI image, runtime and distribution specs",
                  "image format, low-level runtime, registry",
                  "runc, any OCI registry"
                ],
                [
                  "CRI, Container Runtime Interface",
                  "kubelet and container runtime (gRPC)",
                  "containerd, CRI-O"
                ],
                [
                  "CNI, Container Network Interface",
                  "runtime and network plugin",
                  "Calico, Cilium, Flannel"
                ],
                [
                  "CSI, Container Storage Interface",
                  "Kubernetes and storage systems",
                  "drivers of clouds and storage vendors"
                ],
                [
                  "SMI, Service Mesh Interface",
                  "a common API for service meshes",
                  "the project is archived"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Community and collaboration",
          "blocks": [
            {
              "type": "p",
              "text": "The **CNCF** is a vendor-neutral foundation, part of the Linux Foundation, that hosts Kubernetes and many other projects. It does not develop them; the projects govern themselves."
            },
            {
              "type": "table",
              "headers": [
                "Maturity level",
                "Meaning"
              ],
              "rows": [
                [
                  "Sandbox",
                  "early and experimental; breaking changes are expected"
                ],
                [
                  "Incubating",
                  "gaining adoption, becoming stable; used in production"
                ],
                [
                  "Graduated",
                  "highly mature, widely adopted, with proven governance and security practices"
                ],
                [
                  "Archived",
                  "inactive, no longer recommended"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "The **Technical Oversight Committee (TOC)** is the technical governing body: it admits projects and"
              ]
            },
            {
              "type": "p",
              "text": "decides when one moves up a level. The **Governing Board** handles business, marketing and budget. **Technical Advisory Groups (TAGs)** contribute expertise in areas such as security or infrastructure."
            },
            {
              "type": "ul",
              "items": [
                "Inside the Kubernetes project, **SIGs** (Special Interest Groups, such as SIG Network or SIG"
              ]
            },
            {
              "type": "p",
              "text": "Storage) own the parts of the project, working groups handle topics that cross SIGs, and the Steering Committee oversees the whole. A larger change starts as a **KEP**, a Kubernetes Enhancement Proposal, sponsored by a SIG."
            },
            {
              "type": "table",
              "headers": [
                "Persona",
                "Concern"
              ],
              "rows": [
                [
                  "DevOps engineer",
                  "one team owns an application from development through operation"
                ],
                [
                  "Site reliability engineer (SRE)",
                  "reliability of what runs in production, by means of software engineering: SLOs, automation"
                ],
                [
                  "Platform engineer",
                  "builds the self-service platform that developers deploy on"
                ],
                [
                  "Cloud architect, security engineer, developer",
                  "design of the whole, protection of it, the applications on it"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Monitoring tells you that something is wrong; observability lets you ask why.",
                "Prometheus is a backend that pulls metrics; OpenTelemetry produces and transports telemetry and"
              ]
            },
            {
              "type": "p",
              "text": "stores nothing."
            },
            {
              "type": "ul",
              "items": [
                "The SLO is the internal target, the SLA the external promise, and the SLA is usually the weaker one.",
                "HPA and Cluster Autoscaler work together: one creates Pods, the other makes room for them.",
                "\"Graduated\" describes the maturity of a project, not the quality of a release; \"sandbox\" projects"
              ]
            },
            {
              "type": "p",
              "text": "are CNCF projects too."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "deciding-project-maturity",
          "title": "Who moves a CNCF project to the next maturity level",
          "difficulty": "medium",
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
          "id": "pods-pending-after-scale-out",
          "title": "Capacity for Pods that an autoscaler added",
          "difficulty": "medium",
          "stem": "Under load a HorizontalPodAutoscaler raises a Deployment from 8 to 20 replicas. Six of the new Pods\nstay Pending; their events say that no node has enough free CPU. The requests of the Pods are sized\ncorrectly.\n\nWhich component resolves this situation automatically?",
          "options": [
            {
              "text": "HorizontalPodAutoscaler",
              "correct": false,
              "explain": "It changes the number of replicas of a workload, which it has already done. It cannot create the nodes those replicas need."
            },
            {
              "text": "VerticalPodAutoscaler",
              "correct": false,
              "explain": "It adjusts the CPU and memory requests of Pods. Smaller requests could make Pods fit, but the stem says the requests are right; it does not add capacity."
            },
            {
              "text": "Cluster Autoscaler",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Kubernetes Event-driven Autoscaler (KEDA)",
              "correct": false,
              "explain": "KEDA scales workloads by events, such as the length of a queue. Like the HPA it produces Pods, not nodes."
            }
          ],
          "explanation": "Autoscaling works on two levels. Workload autoscalers change Pods: horizontally in number (HPA, KEDA) or vertically in requested resources (VPA). Node autoscalers such as Cluster Autoscaler or Karpenter change the cluster: they provision new nodes when Pods cannot be scheduled on the existing ones and consolidate nodes that are no longer needed. The two are meant to be combined, as here."
        },
        {
          "id": "prometheus-collecting-metrics",
          "title": "How Prometheus gets metrics from an application",
          "difficulty": "easy",
          "stem": "A long-running web service is instrumented with a Prometheus client library and should be monitored\nby a Prometheus server in the usual way.\n\nHow do the service's metrics reach the Prometheus server?",
          "options": [
            {
              "text": "The service pushes each sample to the server as it is recorded",
              "correct": false,
              "explain": "Push is how many other monitoring systems work. Prometheus is built around the opposite direction: the server decides when it collects from which target."
            },
            {
              "text": "The server scrapes an HTTP endpoint of the service at intervals",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The service sends its samples to a Pushgateway next to the server",
              "correct": false,
              "explain": "The Pushgateway exists for short-lived jobs that may end before they are scraped. Prometheus then scrapes the gateway; it is not the path for a long-running service."
            },
            {
              "text": "The server reads the service's log output and counts matching lines",
              "correct": false,
              "explain": "Deriving numbers from log lines is the work of log pipelines. Prometheus stores numeric time series that targets expose themselves."
            }
          ],
          "explanation": "Prometheus collects time series with a pull model over HTTP: the server scrapes the metrics endpoint that each instrumented target exposes, stores the samples locally with a timestamp and labels, and evaluates queries and alert rules on them with PromQL. Only short-lived jobs go through the Pushgateway, and alerts are handed to the Alertmanager."
        },
        {
          "id": "reliability-target-term",
          "title": "Naming a reliability target",
          "difficulty": "medium",
          "stem": "A team measures the share of HTTP requests that its API answers successfully. It decides internally:\n\"Over any 30 days this share shall be at least 99.9%.\" There is no contract with customers about it.\n\nWhat is the quoted statement?",
          "options": [
            {
              "text": "A service level indicator (SLI)",
              "correct": false,
              "explain": "The SLI is the measurement itself, here the share of successful requests. The statement sets a target for that measurement."
            },
            {
              "text": "A service level agreement (SLA)",
              "correct": false,
              "explain": "An SLA is a business contract that includes consequences for missing the promised level. The stem rules a contract out."
            },
            {
              "text": "An error budget",
              "correct": false,
              "explain": "The error budget follows from the target: 100% minus 99.9%, so 0.1% of the requests in 30 days may fail. It is the tolerance, not the statement."
            },
            {
              "text": "A service level objective (SLO)",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "An SLI is a carefully defined quantitative measure of some aspect of the service, such as error rate or tail latency. An SLO is a target value or range for an SLI. An SLA is a business contract with consequences for violating the SLO, or a slightly relaxed version of it. The error budget is the tolerance the SLO leaves, 100% minus the SLO over a time frame, and a recommended basis for alerts."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcna/container-orchestration",
      "track": "KCNA",
      "trackId": "kcna",
      "slug": "container-orchestration",
      "title": "Container Orchestration",
      "weight": 28,
      "objective": "Networking, security, troubleshooting and storage of orchestrated containers.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**28% of the exam.** What a cluster does for containers beyond starting them: connect them, protect them, tell you what went wrong and give them storage. Four sub-topics, each a matter of telling a few similar things apart."
            }
          ]
        },
        {
          "heading": "Networking",
          "blocks": [
            {
              "type": "p",
              "text": "The **network model** is three sentences: every Pod has its own cluster-wide unique IP; every Pod can reach every other Pod, on any node, without NAT; the containers of one Pod share a network namespace and talk over `localhost`. Kubernetes only defines this. A pod network implementation, called a **CNI plugin** after the Container Network Interface, provides it."
            },
            {
              "type": "p",
              "text": "Pod IPs change with every new Pod, so clients use a **Service**: a stable name and virtual IP in front of the Pods that a label selector picks."
            },
            {
              "type": "table",
              "headers": [
                "Service type",
                "Reachable from",
                "How"
              ],
              "rows": [
                [
                  "`ClusterIP` (default)",
                  "inside the cluster",
                  "virtual cluster IP"
                ],
                [
                  "`NodePort`",
                  "outside, via any node",
                  "static port on every node (by default from 30000-32767), plus a cluster IP"
                ],
                [
                  "`LoadBalancer`",
                  "outside",
                  "external load balancer, usually from the cloud provider"
                ],
                [
                  "`ExternalName`",
                  "(points outwards)",
                  "DNS CNAME to an external hostname, no proxying"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "A **headless** Service (`clusterIP: None`) has no virtual IP; DNS answers with the Pod IPs.",
                "**DNS**: a Service is `<service>.<namespace>.svc.cluster.local`. The short name works only inside"
              ]
            },
            {
              "type": "p",
              "text": "the same Namespace; from another one use at least `<service>.<namespace>`."
            },
            {
              "type": "ul",
              "items": [
                "**Ingress** routes HTTP(S) from outside to Services by host and path. The object does nothing"
              ]
            },
            {
              "type": "p",
              "text": "without an **Ingress controller**. The Ingress API is frozen; the project recommends its successor, **Gateway API**, with kinds modelled on roles: `GatewayClass` (a kind of gateway and its controller), `Gateway` (one instance of traffic handling infrastructure, run by the cluster operator), `HTTPRoute` (the routing rules, owned by the application developer)."
            },
            {
              "type": "ul",
              "items": [
                "**NetworkPolicy** is the firewall between Pods. Without a policy a Pod accepts and sends everything."
              ]
            },
            {
              "type": "p",
              "text": "A Pod selected by a policy for a direction is isolated for it, except for what is allowed. Policies only add allowances, and the **network plugin** enforces them, if it supports them."
            }
          ]
        },
        {
          "heading": "Security",
          "blocks": [
            {
              "type": "p",
              "text": "The **4Cs** (**Cloud**, **Cluster**, **Container**, **Code**) are a layered picture of security, each layer building on the one outside it. It comes from older versions of the Kubernetes documentation; the current page goes by lifecycle phase instead: develop, distribute, deploy, runtime."
            },
            {
              "type": "ul",
              "items": [
                "**RBAC**: a Role or ClusterRole lists permissions, a binding hands them to users, groups or"
              ]
            },
            {
              "type": "p",
              "text": "ServiceAccounts. Permissions are additive; there is no deny rule."
            },
            {
              "type": "p",
              "text": "| Binding | refers to | grants in | |---|---|---| | RoleBinding | Role | its own Namespace | | RoleBinding | ClusterRole | its own Namespace | | ClusterRoleBinding | ClusterRole | all Namespaces and cluster-scoped resources |"
            },
            {
              "type": "ul",
              "items": [
                "**ServiceAccount**: the identity of a Pod towards the API server. Every Namespace has one named"
              ]
            },
            {
              "type": "p",
              "text": "`default`; a Pod that names none uses it and gets a short-lived token mounted. By default it may do next to nothing."
            },
            {
              "type": "ul",
              "items": [
                "**Secret**: like a ConfigMap, for sensitive values. Base64 is an encoding, not encryption: by"
              ]
            },
            {
              "type": "p",
              "text": "default Secrets lie unencrypted in etcd. Encryption at rest and tight RBAC make them secret."
            },
            {
              "type": "ul",
              "items": [
                "**Pod Security Standards**: `Privileged` (no restrictions), `Baseline` (blocks known privilege"
              ]
            },
            {
              "type": "p",
              "text": "escalations, a default Pod passes), `Restricted` (hardening best practice). Pod Security Admission applies a level per Namespace by label, in the modes `enforce` (reject), `audit` (log) and `warn`."
            },
            {
              "type": "ul",
              "items": [
                "**Security context**: settings of the Pod or container itself, such as the user it runs as,"
              ]
            },
            {
              "type": "p",
              "text": "privileged or not, Linux capabilities, a read-only root filesystem."
            }
          ]
        },
        {
          "heading": "Troubleshooting",
          "blocks": [
            {
              "type": "p",
              "text": "Start with `kubectl get pods`, then `kubectl describe pod` for the events, then `kubectl logs`. \"BackOff\" always means that Kubernetes keeps trying and waits longer each time."
            },
            {
              "type": "table",
              "headers": [
                "You see",
                "It means",
                "Look at"
              ],
              "rows": [
                [
                  "`Pending`, no node",
                  "the scheduler cannot place the Pod (resources, taints, affinity)",
                  "events"
                ],
                [
                  "`ImagePullBackOff` / `ErrImagePull`",
                  "image name, tag or registry credentials are wrong",
                  "events"
                ],
                [
                  "`CrashLoopBackOff`",
                  "the container starts, exits, and is restarted with a growing delay",
                  "logs, `--previous`"
                ],
                [
                  "`Running`, but `0/1` ready",
                  "the readiness probe fails",
                  "events, probe settings"
                ],
                [
                  "Probe",
                  "Question",
                  "On failure"
                ],
                [
                  "liveness",
                  "is the container still working?",
                  "the kubelet restarts the container"
                ],
                [
                  "readiness",
                  "can it take traffic now?",
                  "the Pod leaves the Service endpoints, no restart"
                ],
                [
                  "startup",
                  "has it finished starting?",
                  "holds the other two back; then the container is restarted"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Storage",
          "blocks": [
            {
              "type": "p",
              "text": "Files in a container are lost when it restarts. A **volume** belongs to the Pod and survives container restarts; an ephemeral volume such as `emptyDir` goes when the Pod goes; a **persistent** volume outlives the Pod."
            },
            {
              "type": "ul",
              "items": [
                "**PersistentVolume (PV)**: a piece of storage in the cluster, a cluster resource like a node.",
                "**PersistentVolumeClaim (PVC)**: a user's request for storage; a Pod mounts the claim, not the PV.",
                "**StorageClass**: a kind of storage on offer. Its provisioner creates a PV on demand for a claim"
              ]
            },
            {
              "type": "p",
              "text": "(**dynamic provisioning**) instead of an administrator creating PVs beforehand (static)."
            },
            {
              "type": "ul",
              "items": [
                "**CSI**, the Container Storage Interface, lets storage vendors supply such drivers out of tree."
              ]
            },
            {
              "type": "table",
              "headers": [
                "Access mode",
                "Mounted by"
              ],
              "rows": [
                [
                  "`ReadWriteOnce`",
                  "one **node**, read-write (several Pods on that node may share it)"
                ],
                [
                  "`ReadOnlyMany`",
                  "many nodes, read-only"
                ],
                [
                  "`ReadWriteMany`",
                  "many nodes, read-write"
                ],
                [
                  "`ReadWriteOncePod`",
                  "one single **Pod**, read-write"
                ]
              ]
            },
            {
              "type": "p",
              "text": "**Reclaim policy** decides what happens to a PV when its claim is deleted: `Delete` removes the PV and the storage behind it (the default of a StorageClass), `Retain` keeps both for manual clean-up."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "A Service exposes Pods, an Ingress exposes Services, a NetworkPolicy restricts Pods.",
                "`NodePort` and `LoadBalancer` include a `ClusterIP`; they are layers, not alternatives.",
                "A failing readiness probe never restarts anything; a failing liveness probe never touches endpoints.",
                "Pod **phase** is `Pending`, `Running`, `Succeeded`, `Failed` or `Unknown`. `CrashLoopBackOff` and"
              ]
            },
            {
              "type": "p",
              "text": "`ImagePullBackOff` are not phases but reasons shown in the STATUS column."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "access-mode-readwriteonce",
          "title": "What the access mode ReadWriteOnce permits",
          "difficulty": "medium",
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
        },
        {
          "id": "deleting-claim-of-dynamic-volume",
          "title": "Deleting the claim of a dynamically provisioned volume",
          "difficulty": "hard",
          "stem": "A StorageClass is defined with a provisioner and parameters only; `reclaimPolicy` is not set. A\nPersistentVolumeClaim of this class was provisioned dynamically and used by a Pod. The Pod is gone,\nand now the PersistentVolumeClaim is deleted as well.\n\nWhat happens to the volume?",
          "options": [
            {
              "text": "The PersistentVolume and the storage behind it are both deleted",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The PersistentVolume stays as \"Released\" and keeps its data",
              "correct": false,
              "explain": "That is the reclaim policy Retain. An administrator has to clean up or delete such a volume by hand; it is what you choose when data must survive the claim."
            },
            {
              "text": "The PersistentVolume is emptied and becomes available to new claims",
              "correct": false,
              "explain": "That describes Recycle, a deprecated policy that only a few volume types ever supported. The documentation recommends dynamic provisioning instead, and no StorageClass defaults to it."
            },
            {
              "text": "The PersistentVolume stays bound until an administrator deletes it",
              "correct": false,
              "explain": "A binding needs both sides. Once the claim is gone, the reclaim policy of the volume decides what happens to it."
            }
          ],
          "explanation": "A dynamically provisioned PersistentVolume inherits the reclaim policy of its StorageClass, and a StorageClass created without `reclaimPolicy` defaults to Delete. With Delete, removing the claim removes both the PersistentVolume object and the storage asset in the external infrastructure. Retain keeps the volume and its data for manual reclamation. Set `reclaimPolicy: Retain` in the class when the data must outlive the claim."
        },
        {
          "id": "failing-liveness-probe",
          "title": "What a failing liveness probe leads to",
          "difficulty": "medium",
          "stem": "A container has a liveness probe and a readiness probe. After some hours the application deadlocks:\nthe process is still there, but the liveness probe now fails on every attempt and exceeds its\nfailure threshold.\n\nHow does Kubernetes react to the failed liveness probe?",
          "options": [
            {
              "text": "The kubelet restarts the container",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The Pod is removed from the endpoints of its Services",
              "correct": false,
              "explain": "That is what a failing readiness probe causes: the container keeps running and receives no traffic until the probe succeeds again. It does not repair a deadlock."
            },
            {
              "text": "The Pod is deleted and its ReplicaSet creates a new one",
              "correct": false,
              "explain": "Probes act on containers, not on Pods. The Pod object stays, with the same name and IP, and its restart counter goes up."
            },
            {
              "text": "The node is tainted so that no further Pods are placed on it",
              "correct": false,
              "explain": "Node conditions and taints reflect the health of the node itself, for example memory pressure. A probe of one container says nothing about the node."
            }
          ],
          "explanation": "A liveness probe decides when a container has to be restarted: if it fails more often than its threshold allows, the kubelet kills the container and starts it again according to the Pod's restart policy. A readiness probe decides whether the container gets traffic, and a startup probe holds the other two back until a slow application has started. If the restarted container keeps failing, the Pod shows CrashLoopBackOff, the growing delay between restarts."
        },
        {
          "id": "http-routing-rules-in-gateway-api",
          "title": "Where HTTP routing rules live in Gateway API",
          "difficulty": "medium",
          "stem": "A team exposes its web shop with an Ingress: requests for `shop.example.com/cart` go to the Service\n`cart`, all other paths go to the Service `web`. The team moves to Gateway API, which the Kubernetes\nproject recommends over the frozen Ingress API.\n\nWhich Gateway API kind holds these rules that map HTTP requests to Services?",
          "options": [
            {
              "text": "GatewayClass",
              "correct": false,
              "explain": "A GatewayClass defines a set of Gateways with a common configuration and names the controller that implements them. It plays the part that IngressClass plays for Ingress."
            },
            {
              "text": "Gateway",
              "correct": false,
              "explain": "A Gateway defines an instance of traffic handling infrastructure, such as a cloud load balancer, with its listeners. Routes attach to it; the routing rules are not in it."
            },
            {
              "text": "HTTPRoute",
              "correct": true,
              "explain": ""
            },
            {
              "text": "IngressClass",
              "correct": false,
              "explain": "IngressClass belongs to the Ingress API: it says which Ingress controller implements an Ingress. Gateway API does not use it."
            }
          ],
          "explanation": "An Ingress puts everything into one object: host and path rules, and through its class the controller that fulfils them. Gateway API splits this into kinds modelled on roles. A GatewayClass describes a kind of gateway and its controller, a Gateway is one instance of traffic handling infrastructure, and an HTTPRoute defines the HTTP-specific rules for mapping traffic from a Gateway listener to backends, usually Services. Like an Ingress without an Ingress controller, these objects do nothing without a controller that implements them."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcna/kubernetes-fundamentals",
      "track": "KCNA",
      "trackId": "kcna",
      "slug": "kubernetes-fundamentals",
      "title": "Kubernetes Fundamentals",
      "weight": 44,
      "objective": "Core concepts, administration, scheduling and containerization.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**44% of the exam.** Almost every second question: what the objects are for, which component does what, how a Pod gets its node and what a container is made of. No YAML to write, but you must tell neighbouring things apart: most wrong options are the component or object next door."
            }
          ]
        },
        {
          "heading": "Desired state and controllers",
          "blocks": [
            {
              "type": "p",
              "text": "You declare a **desired state** in an object's `spec`; a **controller** is a control loop that compares it with the current state and acts through the API server until both match. Nobody \"runs\" a Deployment: a Pod that disappears is replaced because the count is wrong again, not because a command is repeated. Pods themselves are disposable; you create them through a workload resource."
            },
            {
              "type": "table",
              "headers": [
                "Resource",
                "Use it for",
                "Tell it apart by"
              ],
              "rows": [
                [
                  "Deployment",
                  "stateless replicas, rolling updates",
                  "manages ReplicaSets (N identical Pods); new Pod template = new ReplicaSet"
                ],
                [
                  "StatefulSet",
                  "replicas with identity",
                  "names `web-0`, `web-1`; one PVC per Pod; ordered start and stop; needs a headless Service"
                ],
                [
                  "DaemonSet",
                  "one Pod per node",
                  "follows the nodes, has no replica count"
                ],
                [
                  "Job",
                  "a task that runs to completion",
                  "finishes, is not restarted for ever"
                ],
                [
                  "CronJob",
                  "Jobs on a schedule",
                  "creates Job objects, cron syntax"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Finding things: namespaces, labels, selectors",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Namespaces** divide names and are the unit for RBAC and quotas. Not everything is namespaced:"
              ]
            },
            {
              "type": "p",
              "text": "Nodes, PersistentVolumes, Namespaces, ClusterRoles and PriorityClasses are cluster-scoped (`kubectl api-resources --namespaced=false`). Initial namespaces: `default`, `kube-system`, `kube-public`, `kube-node-lease`."
            },
            {
              "type": "ul",
              "items": [
                "**Labels** are key/value pairs for selecting; a **selector** with several requirements is an AND, and"
              ]
            },
            {
              "type": "p",
              "text": "there is no OR. Services, ReplicaSets and NetworkPolicies all find Pods by label, never by name."
            },
            {
              "type": "ul",
              "items": [
                "A **Service** gives a changing set of Pods one stable name and address; the Pods behind it are"
              ]
            },
            {
              "type": "p",
              "text": "listed in EndpointSlices, which the control plane keeps up to date."
            },
            {
              "type": "ul",
              "items": [
                "**ConfigMap** = non-confidential configuration, **Secret** = confidential values. A Secret is only"
              ]
            },
            {
              "type": "p",
              "text": "base64-encoded and, unless encryption at rest is enabled, stored unencrypted in etcd. Protection comes from RBAC and encryption at rest, not from the object type."
            }
          ]
        },
        {
          "heading": "Who does what in the cluster",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Component",
                "Runs on",
                "Job"
              ],
              "rows": [
                [
                  "kube-apiserver",
                  "control plane",
                  "exposes the API; stores objects in etcd, which ideally only it can access"
                ],
                [
                  "etcd",
                  "control plane",
                  "key-value store holding all cluster state: this is what you back up"
                ],
                [
                  "kube-scheduler",
                  "control plane",
                  "assigns Pods without a node to a node"
                ],
                [
                  "kube-controller-manager",
                  "control plane",
                  "runs the controllers (Deployment, ReplicaSet, Job, Node, ...)"
                ],
                [
                  "cloud-controller-manager",
                  "control plane, optional",
                  "talks to the cloud provider (load balancers, nodes, routes)"
                ],
                [
                  "kubelet",
                  "every node",
                  "makes sure the Pods bound to its node are running"
                ],
                [
                  "kube-proxy",
                  "every node, optional",
                  "maintains the network rules that implement Services"
                ],
                [
                  "container runtime",
                  "every node",
                  "pulls images and runs containers (containerd, CRI-O)"
                ]
              ]
            },
            {
              "type": "p",
              "text": "The life of a Pod in one line: controller **creates** it, scheduler **binds** it, kubelet **starts** it through the runtime, kube-proxy **routes** to it."
            }
          ]
        },
        {
          "heading": "The API and getting access",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Core group: `apiVersion: v1` (Pod, Service, ConfigMap, Secret, Namespace, Node), path `/api/v1`."
              ]
            },
            {
              "type": "p",
              "text": "Named groups: `apps/v1` (Deployment, StatefulSet, DaemonSet), `batch/v1` (Job, CronJob), `rbac.authorization.k8s.io/v1`, `networking.k8s.io/v1`; path `/apis/<group>/<version>`."
            },
            {
              "type": "ul",
              "items": [
                "`kubectl get | describe | apply -f | delete | logs | exec | explain`; `kubectl api-resources` lists"
              ]
            },
            {
              "type": "p",
              "text": "kinds, short names, group and scope."
            },
            {
              "type": "ul",
              "items": [
                "**kubeconfig** (`$HOME/.kube/config` or `$KUBECONFIG`): clusters, users and contexts. A context ="
              ]
            },
            {
              "type": "p",
              "text": "cluster + user + namespace; `kubectl config use-context <name>` switches."
            },
            {
              "type": "ul",
              "items": [
                "**RBAC**: a role lists what is allowed, a binding says for whom (users, groups, ServiceAccounts)"
              ]
            },
            {
              "type": "p",
              "text": "and where. Only allow rules, no deny."
            },
            {
              "type": "table",
              "headers": [
                "",
                "Grants in one namespace",
                "Grants cluster-wide"
              ],
              "rows": [
                [
                  "Rules defined in",
                  "Role, or ClusterRole",
                  "ClusterRole"
                ],
                [
                  "Granted with",
                  "RoleBinding",
                  "ClusterRoleBinding"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Scheduling",
          "blocks": [
            {
              "type": "p",
              "text": "The scheduler **filters** the nodes that can run the Pod, **scores** the rest and binds the Pod to the best one. A Pod that fits nowhere stays `Pending`."
            },
            {
              "type": "table",
              "headers": [
                "Mechanism",
                "Set on",
                "Effect"
              ],
              "rows": [
                [
                  "requests",
                  "container",
                  "the sum of requests must fit the node; actual usage is ignored"
                ],
                [
                  "limits",
                  "container",
                  "not used for placement; enforced at runtime (CPU throttled, memory OOM-killed)"
                ],
                [
                  "`nodeSelector`",
                  "Pod",
                  "only nodes carrying all the listed labels"
                ],
                [
                  "node affinity",
                  "Pod",
                  "`required...` = hard, `preferred...` = soft; `IgnoredDuringExecution` = a running Pod stays"
                ],
                [
                  "Pod (anti-)affinity",
                  "Pod",
                  "near or away from Pods with certain labels"
                ],
                [
                  "taint",
                  "node",
                  "repels Pods: `NoSchedule`, `PreferNoSchedule` (soft), `NoExecute` (also evicts)"
                ],
                [
                  "toleration",
                  "Pod",
                  "allows a tainted node, nothing more"
                ],
                [
                  "PriorityClass",
                  "Pod",
                  "order in the queue; may preempt lower-priority Pods"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Containers",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "An **image** is a packaged filesystem plus metadata, stored in a **registry**. Reference:"
              ]
            },
            {
              "type": "p",
              "text": "`registry/name:tag` or `registry/name@sha256:<digest>`. No registry = Docker Hub, no tag = `latest`. A tag can be moved to another image, a digest is the hash of the content and cannot."
            },
            {
              "type": "ul",
              "items": [
                "**OCI** standardizes three things: the image format (image-spec), running an unpacked bundle"
              ]
            },
            {
              "type": "p",
              "text": "(runtime-spec, implemented by runc) and the registry API (distribution-spec)."
            },
            {
              "type": "ul",
              "items": [
                "**CRI** is the gRPC interface between kubelet and container runtime. Since v1.24 Kubernetes has no"
              ]
            },
            {
              "type": "p",
              "text": "built-in Docker Engine integration (dockershim); images built with Docker are OCI images and run unchanged."
            },
            {
              "type": "ul",
              "items": [
                "A container is an ordinary process with **namespaces** (what it can see: PIDs, network, mounts,"
              ]
            },
            {
              "type": "p",
              "text": "hostname) and **cgroups** (how much it may use: CPU, memory). It shares the node's kernel; that is the difference from a virtual machine. The containers of one Pod share a network namespace: one IP, and they reach each other on `localhost`."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "\"Creates the Pods\" = a controller. \"Chooses the node\" = scheduler. \"Starts the containers\" ="
              ]
            },
            {
              "type": "p",
              "text": "kubelet with the runtime. \"Stores\" = etcd. Read which verb the question uses."
            },
            {
              "type": "ul",
              "items": [
                "CRI, CNI, CSI: runtime, network, storage. All three are plugin interfaces; OCI is a standards body.",
                "Toleration is permission, affinity is attraction. Dedicated nodes need both a taint and a label.",
                "Requests are for the scheduler, limits for the kernel.",
                "Encoded is not encrypted; a tag is not a version guarantee; a ClusterRole bound with a RoleBinding"
              ]
            },
            {
              "type": "p",
              "text": "stays inside that namespace."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "agent-on-every-node",
          "title": "Running an agent on every node",
          "difficulty": "easy",
          "stem": "A platform team wants a log collection agent to run as exactly one Pod on every node of the cluster.\nNodes that join the cluster later must get the agent without anybody changing a manifest.\n\nWhich workload resource is made for this?",
          "options": [
            {
              "text": "Deployment",
              "correct": false,
              "explain": "A Deployment keeps a number of interchangeable replicas running, wherever the scheduler puts them. Setting replicas to the number of nodes guarantees neither one Pod per node nor a new Pod when a node joins."
            },
            {
              "text": "StatefulSet",
              "correct": false,
              "explain": "A StatefulSet gives each replica a stable name and its own storage. The number of replicas is still a fixed number in the spec and has nothing to do with the number of nodes."
            },
            {
              "text": "DaemonSet",
              "correct": true,
              "explain": ""
            },
            {
              "text": "ReplicaSet",
              "correct": false,
              "explain": "A ReplicaSet keeps a fixed number of identical Pods running. It is what a Deployment uses underneath, and it does not tie Pods to nodes either."
            }
          ],
          "explanation": "A DaemonSet ensures that all (or a selected set of) nodes run a copy of a Pod. When a node is added, the DaemonSet controller creates a Pod for it; when a node is removed, that Pod is garbage collected. Log collectors, node monitoring agents and storage or network daemons are the typical uses."
        },
        {
          "id": "apiversion-without-a-group",
          "title": "apiVersion with and without a group",
          "difficulty": "medium",
          "stem": "A Deployment manifest starts with `apiVersion: apps/v1`, a CronJob manifest with\n`apiVersion: batch/v1`. A Pod manifest starts with just `apiVersion: v1`.\n\nWhy is there no group name in front of the version for a Pod?",
          "options": [
            {
              "text": "Pod is a stable resource, and stable resources drop the group name",
              "correct": false,
              "explain": "Stability is expressed by the version (`v1`, `v1beta1`, `v1alpha1`), not by the group. Deployment is just as stable and still written `apps/v1`."
            },
            {
              "text": "Pod is a namespaced resource, and the namespace takes the place of the group",
              "correct": false,
              "explain": "Namespace and API group are unrelated. The namespace is set in `metadata.namespace`, and Deployments are namespaced too."
            },
            {
              "text": "Pod is in the core group, and the core group is not written in apiVersion",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Pod is older than API groups, and such resources are served by every group",
              "correct": false,
              "explain": "Every resource belongs to exactly one group. The oldest resources were kept together in one group, which is also called the legacy group."
            }
          ],
          "explanation": "The Kubernetes API is divided into API groups. The core (or legacy) group is served at `/api/v1` and is not specified in the `apiVersion` field, hence `apiVersion: v1` for Pods, Services, ConfigMaps, Secrets, Namespaces and Nodes. Named groups are served at `/apis/<group>/<version>` and written as `<group>/<version>`, for example `apps/v1` or `batch/v1`."
        },
        {
          "id": "assigning-pods-to-nodes",
          "title": "Placing new Pods on nodes",
          "difficulty": "easy",
          "stem": "A Deployment is scaled from 2 to 5 replicas. The three new Pods exist in the API server, but their\n`spec.nodeName` is still empty.\n\nWhich component decides on which node each of them will run?",
          "options": [
            {
              "text": "kube-scheduler",
              "correct": true,
              "explain": ""
            },
            {
              "text": "kube-controller-manager",
              "correct": false,
              "explain": "Its ReplicaSet controller created the three Pod objects. Creating a Pod and choosing a node for it are separate jobs; controllers leave `spec.nodeName` empty."
            },
            {
              "text": "kubelet",
              "correct": false,
              "explain": "A kubelet starts the containers of Pods that are already bound to its own node. It never picks Pods for itself."
            },
            {
              "text": "kube-proxy",
              "correct": false,
              "explain": "kube-proxy programs the forwarding rules for Services on every node. It takes no part in placing Pods."
            }
          ],
          "explanation": "The kube-scheduler watches the API server for Pods that have no node assigned. For each one it filters the nodes that can run the Pod (free resources, taints, affinity rules), scores the remaining nodes and tells the API server its choice, which is called binding. Only then does the kubelet on that node see the Pod and start its containers."
        },
        {
          "id": "cluster-state-store",
          "title": "Where the cluster state is kept",
          "difficulty": "easy",
          "stem": "An administrator plans backups for a control plane. After a total loss, all API objects\n(Deployments, Services, Secrets and so on) must be restorable.\n\nThe data of which component has to be backed up for that?",
          "options": [
            {
              "text": "kube-apiserver",
              "correct": false,
              "explain": "The API server exposes the Kubernetes API, but the objects are not kept in it. It writes every object to its data store and reads it from there."
            },
            {
              "text": "kube-controller-manager",
              "correct": false,
              "explain": "It runs the controllers. They read and change objects through the API server and store nothing themselves."
            },
            {
              "text": "etcd",
              "correct": true,
              "explain": ""
            },
            {
              "text": "kubelet",
              "correct": false,
              "explain": "A kubelet makes sure the Pods assigned to its node are running. It learns about them from the API server and holds no cluster-wide state."
            }
          ],
          "explanation": "etcd is the consistent and highly available key-value store for all API server data: all Kubernetes objects are stored in it. The other components work on those objects through the API server. That is why the documentation asks for a backup plan for etcd, and why a snapshot of etcd is what recovers a cluster after all control plane nodes were lost."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/compliance-and-security-frameworks",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "compliance-and-security-frameworks",
      "title": "Compliance and Security Frameworks",
      "weight": 10,
      "objective": "Compliance and threat modelling frameworks, supply chain compliance and automation tooling.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**10% of the exam.** Which framework is for what, how its parts are called, and which tools automate the checking. You are asked to match a need to a framework or a tool, not to quote control numbers."
            }
          ]
        },
        {
          "heading": "What kind of document is it?",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Kind",
                "Says",
                "Examples"
              ],
              "rows": [
                [
                  "Regulation or industry standard",
                  "what an organization must achieve",
                  "GDPR (an EU regulation), PCI DSS (payment card industry); also named often: HIPAA, ISO/IEC 27001, SOC 2"
                ],
                [
                  "Control catalog",
                  "which controls exist to choose from",
                  "NIST SP 800-53"
                ],
                [
                  "Technology guidance",
                  "which risks a technology has and what to do about them",
                  "NIST SP 800-190"
                ],
                [
                  "Benchmark",
                  "which concrete settings a product should have",
                  "CIS Benchmarks"
                ],
                [
                  "Threat framework",
                  "how attackers behave, how to find threats",
                  "MITRE ATT&CK, STRIDE"
                ],
                [
                  "Supply chain framework",
                  "how trustworthy the production of an artifact is",
                  "SLSA, in-toto"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "**NIST SP 800-53**: a catalog of security and privacy controls for information systems and"
              ]
            },
            {
              "type": "p",
              "text": "organizations in general."
            },
            {
              "type": "ul",
              "items": [
                "**NIST SP 800-190**: the Application Container Security Guide, explaining the security concerns of"
              ]
            },
            {
              "type": "p",
              "text": "containers and recommending how to address them."
            },
            {
              "type": "ul",
              "items": [
                "**CIS Benchmarks**: prescriptive configuration recommendations, developed by consensus among"
              ]
            },
            {
              "type": "p",
              "text": "security experts. The CIS Kubernetes Benchmark addresses control plane components and nodes: flags, file permissions, policies."
            },
            {
              "type": "p",
              "text": "Compliance is evidence that required controls are in place. It is not the same as being secure, and a framework never configures anything by itself."
            }
          ]
        },
        {
          "heading": "Threat modelling",
          "blocks": [
            {
              "type": "p",
              "text": "Threat modelling asks, for a system drawn as a data flow diagram with its trust boundaries: what can go wrong here, and what do we do about it?"
            },
            {
              "type": "p",
              "text": "**STRIDE** classifies threats; each category violates one security property:"
            },
            {
              "type": "table",
              "headers": [
                "Category",
                "Violates",
                "Kubernetes example"
              ],
              "rows": [
                [
                  "**S**poofing",
                  "authentication",
                  "using a stolen ServiceAccount token"
                ],
                [
                  "**T**ampering",
                  "integrity",
                  "changing an image in the registry, editing data in etcd"
                ],
                [
                  "**R**epudiation",
                  "non-repudiation",
                  "denying an action when no audit log exists"
                ],
                [
                  "**I**nformation disclosure",
                  "confidentiality",
                  "reading Secrets, sniffing unencrypted traffic"
                ],
                [
                  "**D**enial of service",
                  "availability",
                  "exhausting node memory or flooding the API"
                ],
                [
                  "**E**levation of privilege",
                  "authorization",
                  "escaping from a container to the node"
                ]
              ]
            },
            {
              "type": "p",
              "text": "**MITRE ATT&CK** is a knowledge base of observed adversary behaviour, with a matrix for containers:"
            },
            {
              "type": "table",
              "headers": [
                "Term",
                "Meaning"
              ],
              "rows": [
                [
                  "Tactic",
                  "the \"why\": the adversary's goal (the columns, e.g. Persistence)"
                ],
                [
                  "Technique",
                  "the \"how\": a way to reach that goal (the cells, e.g. Escape to Host)"
                ],
                [
                  "Sub-technique",
                  "a more specific description of a technique"
                ],
                [
                  "Procedure",
                  "the specific implementation an adversary used"
                ]
              ]
            },
            {
              "type": "p",
              "text": "STRIDE is a way of thinking while you design; ATT&CK is a catalog to check detection and defences against what attackers really do."
            }
          ]
        },
        {
          "heading": "Supply chain compliance",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Thing",
                "What it is"
              ],
              "rows": [
                [
                  "**SBOM**",
                  "list of the components in an artifact. Formats: SPDX (Linux Foundation, ISO/IEC 5962) and CycloneDX (OWASP, ECMA-424)"
                ],
                [
                  "**Provenance**",
                  "verifiable information on where, when and how an artifact was produced"
                ],
                [
                  "**Signature**",
                  "proof that an identity signed this exact artifact (Sigstore: Cosign, Fulcio, Rekor)"
                ],
                [
                  "**VEX**",
                  "statement whether known vulnerabilities actually affect a product"
                ],
                [
                  "**in-toto**",
                  "framework that makes transparent which steps were performed, by whom and in what order"
                ],
                [
                  "**SLSA**",
                  "levels of increasing supply chain security guarantees"
                ]
              ]
            },
            {
              "type": "p",
              "text": "SLSA build levels in one line each:"
            },
            {
              "type": "ul",
              "items": [
                "**L0**: no guarantees.",
                "**L1**: provenance exists and shows how the package was built.",
                "**L2**: a hosted build platform generates and signs the provenance.",
                "**L3**: the build platform is hardened; tampering during the build is prevented."
              ]
            },
            {
              "type": "p",
              "text": "An SBOM answers \"what is inside?\", provenance answers \"how was it made?\", a signature answers \"who vouches for it?\". When a new CVE appears, the SBOM tells you which artifacts contain the component."
            }
          ]
        },
        {
          "heading": "Automation and tooling",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Tool",
                "Checks",
                "When"
              ],
              "rows": [
                [
                  "kube-bench",
                  "cluster configuration against the CIS Kubernetes Benchmark",
                  "on the nodes, on demand or scheduled"
                ],
                [
                  "Trivy and other scanners",
                  "images for known vulnerabilities, manifests for misconfiguration",
                  "CI, registry, cluster"
                ],
                [
                  "Kyverno, OPA Gatekeeper",
                  "API objects against policies written as code",
                  "at admission, plus reports on existing objects"
                ],
                [
                  "Pod Security admission",
                  "Pods against the Pod Security Standards",
                  "at admission"
                ],
                [
                  "Falco",
                  "behaviour of running processes against rules",
                  "at runtime"
                ],
                [
                  "Cosign",
                  "signatures and attestations of artifacts",
                  "CI and admission"
                ],
                [
                  "Audit logging",
                  "records who did what through the API",
                  "continuously, as evidence"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Policy as code turns a written requirement into something that is enforced on every request and whose results can be handed to an auditor. Automated checks give continuous compliance instead of a snapshot from the day of the audit."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Benchmark and framework**: CIS tells you which setting to use; NIST SP 800-53 or ISO 27001"
              ]
            },
            {
              "type": "p",
              "text": "tell you which controls an organization needs. A benchmark is often the evidence for a control."
            },
            {
              "type": "ul",
              "items": [
                "**Tactic and technique**: goal against method. \"Privilege Escalation\" is a tactic.",
                "**Repudiation and spoofing**: denying your own action against acting as someone else.",
                "**SBOM and provenance**: content against origin. Neither is a signature.",
                "**SLSA and SBOM formats**: SLSA rates the build process; SPDX and CycloneDX are file formats.",
                "**kube-bench and Kyverno**: one inspects how the cluster is configured, the other judges the"
              ]
            },
            {
              "type": "p",
              "text": "objects that are sent to the API."
            },
            {
              "type": "ul",
              "items": [
                "**Detection and prevention**: Falco and audit logs tell you; admission policies stop it."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "attack-matrix-columns",
          "title": "Reading the ATT&CK matrix for containers",
          "difficulty": "medium",
          "stem": "The MITRE ATT&CK matrix for containers has columns headed, for example, \"Persistence\" and\n\"Privilege Escalation\". Under them stand entries such as \"Escape to Host\".\n\nWhat do the column headings represent in ATT&CK?",
          "options": [
            {
              "text": "Techniques, the ways in which an adversary carries out an action",
              "correct": false,
              "explain": "Techniques are the entries inside the columns, such as \"Escape to Host\". They describe how a goal is achieved."
            },
            {
              "text": "Tactics, the goals an adversary pursues with an action",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Procedures, the concrete implementations a specific adversary has used",
              "correct": false,
              "explain": "Procedures are the lowest level: the specific way an adversary implemented a technique or sub-technique. They are documented within the techniques."
            },
            {
              "text": "Mitigations, the kinds of controls that prevent an action from succeeding",
              "correct": false,
              "explain": "ATT&CK lists mitigations for each technique, but they are not what the matrix is arranged by."
            }
          ],
          "explanation": "ATT&CK is a knowledge base of adversary behaviour. Its matrices are arranged by tactics, which represent the \"why\" of a technique: the tactical goal, such as keeping a foothold or gaining higher privileges. Techniques represent \"how\" an adversary achieves that goal, sub-techniques describe the behaviour more specifically, and procedures are the specific implementations seen in use."
        },
        {
          "id": "cis-benchmark-check-tool",
          "title": "Checking a cluster against the CIS Kubernetes Benchmark",
          "difficulty": "easy",
          "stem": "Before an audit, a team wants to run an automated check on its control plane and worker nodes that\nreports, recommendation by recommendation, where their configuration deviates from the CIS\nKubernetes Benchmark.\n\nWhich tool is built for this?",
          "options": [
            {
              "text": "Falco",
              "correct": false,
              "explain": "Falco is a runtime security tool. It watches system calls and alerts on suspicious behaviour; it does not assess configuration against a benchmark."
            },
            {
              "text": "Kyverno",
              "correct": false,
              "explain": "Kyverno is a policy engine that validates, mutates or generates Kubernetes resources, mainly as an admission controller. It works on API objects, not on the flags and files of nodes."
            },
            {
              "text": "kube-bench",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Cosign",
              "correct": false,
              "explain": "Cosign is the Sigstore client for signing software artifacts such as container images and verifying those signatures."
            }
          ],
          "explanation": "The CIS Benchmarks are prescriptive configuration recommendations developed by consensus among security experts; the one for Kubernetes covers the control plane components and the nodes. kube-bench checks whether Kubernetes is deployed securely by running the checks documented in that benchmark and reports the result of each. Its tests are defined in YAML files, so they can follow new benchmark releases."
        },
        {
          "id": "evidence-of-how-an-image-was-built",
          "title": "Evidence of how an image was built",
          "difficulty": "hard",
          "stem": "A customer's supply chain policy demands verifiable evidence, for every released container image,\nof where and how it was produced: which build platform ran the build and from which inputs.\n\nWhich artifact is defined for exactly this purpose?",
          "options": [
            {
              "text": "An SBOM in SPDX or CycloneDX format",
              "correct": false,
              "explain": "A software bill of materials lists the components an artifact contains, with data such as versions and licences. It describes the content, not the build process that produced it."
            },
            {
              "text": "A Cosign signature on the image digest",
              "correct": false,
              "explain": "A signature shows that a certain identity signed this exact digest. Taken alone it says nothing about the platform or the inputs of the build."
            },
            {
              "text": "A VEX document for the image",
              "correct": false,
              "explain": "A Vulnerability Exploitability Exchange document states whether known vulnerabilities actually affect a product. It concerns vulnerabilities, not the origin of the artifact."
            },
            {
              "text": "A SLSA provenance attestation",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "SLSA defines provenance as verifiable information about software artifacts describing where, when and how something was produced; build provenance is an attestation that a particular build platform produced a set of artifacts, and it records the inputs of the build. The levels of the SLSA build track are about this document: at Build L1 provenance exists, at L2 it is signed and generated by a hosted build platform, and at L3 the platform is hardened against tampering during the build."
        },
        {
          "id": "nist-container-security-guide",
          "title": "What NIST SP 800-190 is",
          "difficulty": "medium",
          "stem": "An auditor asks a platform team to show how its container platform relates to NIST SP 800-190.\n\nWhat kind of document is that?",
          "options": [
            {
              "text": "A catalog of security and privacy controls for information systems of any kind",
              "correct": false,
              "explain": "That is NIST SP 800-53. It is not specific to containers; organizations select controls from it as part of managing risk."
            },
            {
              "text": "A set of prescriptive configuration settings for Kubernetes, developed by consensus",
              "correct": false,
              "explain": "That describes the CIS Kubernetes Benchmark, which is published by the Center for Internet Security, not by NIST."
            },
            {
              "text": "A guide to the security concerns of container technologies, with recommendations",
              "correct": true,
              "explain": ""
            },
            {
              "text": "A knowledge base of adversary tactics and techniques seen in real attacks",
              "correct": false,
              "explain": "That is MITRE ATT&CK, which includes a matrix for containers. It describes adversary behaviour and is not a NIST publication."
            }
          ],
          "explanation": "NIST Special Publication 800-190 is the Application Container Security Guide. It explains the potential security concerns associated with the use of containers and gives recommendations for addressing them. It is guidance on one technology, unlike SP 800-53, which is a general catalog of controls, and unlike a benchmark, which prescribes concrete settings for one product."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/kubernetes-cluster-component-security",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "kubernetes-cluster-component-security",
      "title": "Kubernetes Cluster Component Security",
      "weight": 22,
      "objective": "How the API server, etcd, kubelet, scheduler, controller manager and the other components are secured.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**22% of the exam.** One question per component, more or less: what does it do, whom does it trust, and which setting closes its best-known hole. Learn the components as a table of trust relations."
            }
          ]
        },
        {
          "heading": "Who talks to whom",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Component",
                "Listens on",
                "Security in one line"
              ],
              "rows": [
                [
                  "kube-apiserver",
                  "6443",
                  "The only door: authentication, authorization, admission, audit happen here and only here"
                ],
                [
                  "etcd",
                  "2379 (clients), 2380 (peers)",
                  "Holds everything. Only the API server may connect, with mutual TLS"
                ],
                [
                  "kubelet",
                  "10250",
                  "Can run commands in every container of its node. Needs authn and authz of its own"
                ],
                [
                  "kube-scheduler",
                  "10259",
                  "Only assigns Pods to nodes. A client of the API server"
                ],
                [
                  "kube-controller-manager",
                  "10257",
                  "Runs the control loops; holds the CA key and the ServiceAccount signing key"
                ],
                [
                  "kube-proxy",
                  "10256 (health)",
                  "Programs Service forwarding on each node. No policy enforcement"
                ],
                [
                  "Container runtime",
                  "local socket (CRI)",
                  "Whoever reaches the socket controls the node"
                ],
                [
                  "Network plugin (CNI)",
                  "-",
                  "Pod networking, NetworkPolicy enforcement, possibly encryption"
                ]
              ]
            },
            {
              "type": "p",
              "text": "All of these talk TLS. Every component except the API server is a *client* of the API server and has an identity and RBAC roles of its own (`system:kube-scheduler`, `system:node:<name>`, ...)."
            }
          ]
        },
        {
          "heading": "API server",
          "blocks": [
            {
              "type": "p",
              "text": "A request passes **authentication → authorization → admission → (validation) → etcd**."
            },
            {
              "type": "ul",
              "items": [
                "Requests without credentials are not dropped by default: they become `system:anonymous` in the"
              ]
            },
            {
              "type": "p",
              "text": "group `system:unauthenticated` and are then authorized like anyone else. `--anonymous-auth=false` switches that off; never bind roles to these subjects without need."
            },
            {
              "type": "ul",
              "items": [
                "`--authorization-mode=Node,RBAC` is the usual setting. `AlwaysAllow` disables authorization.",
                "Admission controllers see the object and can change (mutating) or reject (validating) it. They act"
              ]
            },
            {
              "type": "p",
              "text": "on writes, not on reads."
            },
            {
              "type": "ul",
              "items": [
                "Audit logging and encryption at rest are both configured **on the API server**, by a policy file"
              ]
            },
            {
              "type": "p",
              "text": "and an encryption configuration file."
            }
          ]
        },
        {
          "heading": "etcd",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Access to etcd bypasses everything the API server enforces: write access is root on the cluster,"
              ]
            },
            {
              "type": "p",
              "text": "read access reveals every Secret."
            },
            {
              "type": "ul",
              "items": [
                "Protect it with TLS for clients and for peers, client certificate authentication"
              ]
            },
            {
              "type": "p",
              "text": "(`--client-cert-auth`, `--trusted-ca-file`), a firewall, and encrypted, access-controlled backups."
            },
            {
              "type": "ul",
              "items": [
                "Without an encryption configuration the API server stores objects in plain text. Encryption at"
              ]
            },
            {
              "type": "p",
              "text": "rest is done by the API server before writing, not by etcd."
            }
          ]
        },
        {
          "heading": "kubelet",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Setting",
                "Insecure",
                "Hardened"
              ],
              "rows": [
                [
                  "Anonymous access",
                  "`--anonymous-auth=true`",
                  "`false`: requests without credentials get 401"
                ],
                [
                  "Authorization",
                  "`AlwaysAllow`",
                  "`Webhook`: asks the API server (SubjectAccessReview)"
                ],
                [
                  "Client CA",
                  "none",
                  "`--client-ca-file`: verifies client certificates"
                ]
              ]
            },
            {
              "type": "p",
              "text": "On the API server side, the **Node authorizer** and the **NodeRestriction** admission plugin limit a kubelet to its own Node object and to the Pods, Secrets and ConfigMaps bound to its node. A stolen kubelet credential then exposes one node, not the cluster."
            }
          ]
        },
        {
          "heading": "Controller manager and scheduler",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`--use-service-account-credentials` gives every controller its own ServiceAccount and its own"
              ]
            },
            {
              "type": "p",
              "text": "`system:controller:*` role instead of one powerful shared identity."
            },
            {
              "type": "ul",
              "items": [
                "The scheduler is not a security gate. A Pod with `spec.nodeName` already set never passes through"
              ]
            },
            {
              "type": "p",
              "text": "it, so placement rules that must hold are enforced at admission."
            }
          ]
        },
        {
          "heading": "Container runtime and Pods",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "The kubelet drives the runtime (containerd, CRI-O) through the CRI socket. Mounting that socket"
              ]
            },
            {
              "type": "p",
              "text": "into a Pod hands the node to the Pod."
            },
            {
              "type": "ul",
              "items": [
                "Seccomp is off (`Unconfined`) unless the Pod asks for `RuntimeDefault` or the kubelet runs with"
              ]
            },
            {
              "type": "p",
              "text": "`--seccomp-default`."
            },
            {
              "type": "ul",
              "items": [
                "Pod fields that reach into the node: `hostNetwork`, `hostPID`, `hostIPC`, `privileged`, `hostPath`"
              ]
            },
            {
              "type": "p",
              "text": "volumes, added capabilities. Each of them removes a piece of the isolation."
            },
            {
              "type": "ul",
              "items": [
                "Every Pod gets a ServiceAccount token mounted unless `automountServiceAccountToken: false` is set."
              ]
            },
            {
              "type": "p",
              "text": "A Pod that never calls the API does not need one."
            }
          ]
        },
        {
          "heading": "Networking, kube-proxy and storage",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "By default every Pod can reach every other Pod, and traffic is not encrypted. NetworkPolicies"
              ]
            },
            {
              "type": "p",
              "text": "restrict it, **if the network plugin implements them**; otherwise they are stored and ignored."
            },
            {
              "type": "ul",
              "items": [
                "kube-proxy implements Services by programming forwarding rules on each node. It is not a firewall.",
                "Volume contents never pass through the API server, so its encryption at rest does not cover them:"
              ]
            },
            {
              "type": "p",
              "text": "that is the job of the storage backend or CSI driver. `hostPath` volumes expose the node's filesystem and are forbidden from the Baseline profile on."
            }
          ]
        },
        {
          "heading": "Client security",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "A kubeconfig holds credentials (certificates, tokens) and can name a command that kubectl executes"
              ]
            },
            {
              "type": "p",
              "text": "to fetch credentials: protect it like a private key and never use one from an untrusted source."
            },
            {
              "type": "ul",
              "items": [
                "Prefer short-lived credentials (OIDC, TokenRequest tokens) over client certificates, which cannot"
              ]
            },
            {
              "type": "p",
              "text": "be revoked individually. Membership in `system:masters` bypasses authorization altogether."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Encryption at rest is an API server feature**, although the data lies in etcd.",
                "**Node authorizer vs NodeRestriction:** the authorizer decides what kubelets may read and write at"
              ]
            },
            {
              "type": "p",
              "text": "all; the admission plugin narrows writes to the kubelet's *own* node and Pods."
            },
            {
              "type": "ul",
              "items": [
                "**Kubelet `Webhook` mode** delegates the decision to the API server; the kubelet still answers the"
              ]
            },
            {
              "type": "p",
              "text": "request itself."
            },
            {
              "type": "ul",
              "items": [
                "**kube-proxy does not enforce NetworkPolicy**, and the API server accepting a policy proves nothing.",
                "**401 vs 403:** 401 means not authenticated, 403 means authenticated but not allowed."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "api-server-anonymous-requests",
          "title": "Requests without credentials at the API server",
          "difficulty": "medium",
          "stem": "A kube-apiserver runs with `--authorization-mode=Node,RBAC` and no flag or configuration that\ntouches anonymous access. A request arrives that carries no credentials at all.\n\nHow does the API server treat it?",
          "options": [
            {
              "text": "It rejects the request with 401 Unauthorized before any authorizer is asked",
              "correct": false,
              "explain": "That happens to a request that presents credentials which are invalid, such as a wrong bearer token. A request with no credentials is not rejected by any authenticator."
            },
            {
              "text": "It handles it as user `system:anonymous` in the group `system:unauthenticated`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "It handles it as the `default` ServiceAccount of the `default` namespace",
              "correct": false,
              "explain": "A ServiceAccount identity is only assigned to a request that presents a valid token of that ServiceAccount. Nothing falls back to it."
            },
            {
              "text": "It handles it as a member of `system:authenticated` that has no user name",
              "correct": false,
              "explain": "`system:authenticated` is the group added to requests that did authenticate. Anonymous requests are kept apart from it on purpose."
            }
          ],
          "explanation": "With anonymous access enabled, a request that no configured authentication method rejects is treated as anonymous: user name `system:anonymous`, group `system:unauthenticated`. Anonymous access is enabled by default when an authorization mode other than AlwaysAllow is used, and the request then goes through authorization like any other, so it gets only what has been granted to that user or group. `--anonymous-auth=false` turns this off."
        },
        {
          "id": "controller-manager-service-account-credentials",
          "title": "Credentials of the built-in controllers",
          "difficulty": "hard",
          "stem": "A kube-controller-manager is started with `--use-service-account-credentials`.\n\nWhat does this flag change?",
          "options": [
            {
              "text": "It signs ServiceAccount tokens with a key that is kept apart from the cluster CA key",
              "correct": false,
              "explain": "The signing key for ServiceAccount tokens is set with `--service-account-private-key-file`. It is a separate concern from the identity the controllers use themselves."
            },
            {
              "text": "It creates the `default` ServiceAccount in every namespace that does not have one",
              "correct": false,
              "explain": "The ServiceAccount controller does that in any case. The flag is about the credentials of the controllers, not about the objects they manage."
            },
            {
              "text": "It makes each controller act with the ServiceAccount of the Pods it reconciles",
              "correct": false,
              "explain": "Controllers never borrow the identity of workloads. A Deployment controller has its own identity, whatever ServiceAccount the Pods of a Deployment use."
            },
            {
              "text": "It runs each controller with a ServiceAccount of its own instead of one shared identity",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "With `--use-service-account-credentials` the controller manager starts each built-in controller using a separate ServiceAccount, and a matching role prefixed `system:controller:` exists for each of them. Without the flag, all control loops run with the controller manager's own credential, which must then be granted all of those roles together. With separate identities each controller holds only the role that it needs."
        },
        {
          "id": "etcd-direct-access",
          "title": "A second client for etcd",
          "difficulty": "medium",
          "stem": "A backup agent on a control plane node is given a client certificate that etcd accepts, with\nread and write access to the full keyspace of the etcd cluster that the API server uses.\n\nWhat does this access amount to?",
          "options": [
            {
              "text": "Read-only access, because etcd accepts writes only from the API server",
              "correct": false,
              "explain": "etcd does not know which client is the API server. Every client whose certificate it accepts can write, unless etcd's own access control restricts it."
            },
            {
              "text": "Access to everything except Secrets, because etcd stores those encrypted",
              "correct": false,
              "explain": "By default the API server writes Secrets to etcd in plain text. And a client that can write could still change any other object, such as RBAC bindings."
            },
            {
              "text": "The same access as cluster-admin, without passing through the API server",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The access that RBAC grants to the common name of the certificate",
              "correct": false,
              "explain": "RBAC is evaluated by the API server for requests to the Kubernetes API. A direct connection to etcd never reaches it."
            }
          ],
          "explanation": "Authentication, authorization, admission control and audit logging all happen in the API server. A client that talks to etcd directly bypasses them: the documentation calls write access to etcd equivalent to root on the entire cluster, and access to the full keyspace equivalent to cluster-admin. Therefore etcd should accept only the API servers, with mutual TLS (client certificates) and ideally a firewall around the etcd servers."
        },
        {
          "id": "kubeconfig-from-untrusted-source",
          "title": "A kubeconfig file from someone else",
          "difficulty": "medium",
          "stem": "An engineer receives a kubeconfig file from an unknown sender and plans to point `kubectl` at it to\nlook at the cluster it describes.\n\nWhich risk does the Kubernetes documentation warn about in this situation?",
          "options": [
            {
              "text": "The file can give its author cluster-admin rights on the engineer's other clusters",
              "correct": false,
              "explain": "Rights on a cluster are granted by that cluster's authorizers. A kubeconfig only holds client settings; it cannot change RBAC anywhere."
            },
            {
              "text": "The file can make kubectl run malicious code on the engineer's machine",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The file can replace the trusted CA certificates of the operating system",
              "correct": false,
              "explain": "A kubeconfig can name a CA for the clusters it describes, which affects only connections made with that entry. The system trust store is not touched."
            },
            {
              "text": "The file can make kubectl skip RBAC checks on the clusters it connects to",
              "correct": false,
              "explain": "Authorization is decided by the API server, never by the client. No client setting can switch it off."
            }
          ],
          "explanation": "The documentation says to use kubeconfig files only from trusted sources: a specially crafted kubeconfig can lead to malicious code execution or file exposure. A kubeconfig is not just data; among other things it can name a command that kubectl runs to obtain credentials. Inspect an untrusted kubeconfig as carefully as you would a shell script."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/kubernetes-security-fundamentals",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "kubernetes-security-fundamentals",
      "title": "Kubernetes Security Fundamentals",
      "weight": 22,
      "objective": "Pod Security Standards and admission, authentication, authorization, Secrets, isolation, NetworkPolicy, audit logging.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**22% of the exam.** The built-in security mechanisms of the API: who you are, what you may do, what a Pod may ask for, who may talk to whom, and what gets recorded. Mostly \"what happens if\" questions."
            }
          ]
        },
        {
          "heading": "Pod Security Standards: three profiles",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Profile",
                "Idea",
                "Forbids, among others"
              ],
              "rows": [
                [
                  "**Privileged**",
                  "Unrestricted, for system and infrastructure workloads",
                  "nothing"
                ],
                [
                  "**Baseline**",
                  "Prevents known privilege escalations, allows the default Pod",
                  "`privileged`, host namespaces, `hostPath`, host ports, added capabilities, `Unconfined` seccomp"
                ],
                [
                  "**Restricted**",
                  "Current hardening best practice",
                  "everything in Baseline, plus: running as root, `allowPrivilegeEscalation` not false, capabilities not dropped (`ALL`), seccomp profile not set, most volume types"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Running as root is allowed by Baseline. Restricted is the only profile that demands *positive* settings in the Pod spec, so a plain `kubectl run` Pod passes Baseline and fails Restricted."
            }
          ]
        },
        {
          "heading": "Pod Security Admission: three modes, set by namespace labels",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "metadata:\n  labels:\n    pod-security.kubernetes.io/enforce: baseline\n    pod-security.kubernetes.io/warn: restricted\n    pod-security.kubernetes.io/audit: restricted"
            },
            {
              "type": "table",
              "headers": [
                "Mode",
                "On violation",
                "Applies to"
              ],
              "rows": [
                [
                  "`enforce`",
                  "Pod is rejected",
                  "Pods only"
                ],
                [
                  "`warn`",
                  "Warning to the user, request allowed",
                  "Pods and workload resources"
                ],
                [
                  "`audit`",
                  "Annotation in the audit log, request allowed",
                  "Pods and workload resources"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "A Deployment that violates `enforce` is still created; its Pods are not. Look at the ReplicaSet.",
                "PSA validates and never changes a Pod. Exemptions (users, RuntimeClasses, namespaces) are set in"
              ]
            },
            {
              "type": "p",
              "text": "the admission configuration, not by labels."
            }
          ]
        },
        {
          "heading": "Authentication",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Kubernetes has **no User objects**. Normal users come from outside: client certificates, OIDC"
              ]
            },
            {
              "type": "p",
              "text": "tokens, an authenticating proxy, webhook token authentication. ServiceAccounts are API objects."
            },
            {
              "type": "ul",
              "items": [
                "X.509: `CN` is the user name, each `O` a group. Certificates cannot be revoked individually.",
                "ServiceAccount tokens in Pods are short-lived, bound to the Pod and rotated by the kubelet. The"
              ]
            },
            {
              "type": "p",
              "text": "user name is `system:serviceaccount:<namespace>:<name>`."
            },
            {
              "type": "ul",
              "items": [
                "Special: `system:anonymous`, `system:authenticated`, `system:masters` (bypasses authorization)."
              ]
            }
          ]
        },
        {
          "heading": "Authorization",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Modes are asked in order (`Node,RBAC`): the first *allow* or *deny* decides; if none has an"
              ]
            },
            {
              "type": "p",
              "text": "opinion the request is denied with 403."
            },
            {
              "type": "ul",
              "items": [
                "RBAC is **additive only**: no deny rules, no order. What no rule allows is forbidden."
              ]
            },
            {
              "type": "table",
              "headers": [
                "Rules in",
                "Bound with",
                "Effect"
              ],
              "rows": [
                [
                  "Role",
                  "RoleBinding",
                  "In that namespace"
                ],
                [
                  "ClusterRole",
                  "RoleBinding",
                  "In the RoleBinding's namespace only"
                ],
                [
                  "ClusterRole",
                  "ClusterRoleBinding",
                  "In all namespaces and for cluster-scoped resources"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "Verbs that escalate: `escalate` and `bind` on roles, `impersonate`, `create` on Pods (reads any"
              ]
            },
            {
              "type": "p",
              "text": "Secret of the namespace), `get`/`list`/`watch` on Secrets, wildcards."
            }
          ]
        },
        {
          "heading": "Secrets",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "base64 is an encoding, not encryption. By default Secrets are stored **unencrypted** in etcd.",
                "Encryption at rest: `--encryption-provider-config` on the API server; the first provider in the"
              ]
            },
            {
              "type": "p",
              "text": "list encrypts, `identity` means no encryption. A KMS provider keeps the key outside the cluster."
            },
            {
              "type": "ul",
              "items": [
                "Whoever may create Pods in a namespace can read all its Secrets by mounting them. Restrict with"
              ]
            },
            {
              "type": "p",
              "text": "least-privilege RBAC and consider an external secret store."
            }
          ]
        },
        {
          "heading": "Isolation and segmentation",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Namespaces** scope names, RBAC, quotas, Pod Security and NetworkPolicies. On their own they"
              ]
            },
            {
              "type": "p",
              "text": "isolate neither network nor nodes. **ResourceQuota** and **LimitRange** keep tenants from starving each other."
            },
            {
              "type": "ul",
              "items": [
                "**Node isolation:** label nodes with a `node-restriction.kubernetes.io/` prefix, which"
              ]
            },
            {
              "type": "p",
              "text": "NodeRestriction keeps kubelets from setting, and select on those labels. Stronger still: sandboxed runtimes through RuntimeClass, or separate clusters."
            }
          ]
        },
        {
          "heading": "NetworkPolicy",
          "blocks": [
            {
              "type": "p",
              "text": "1. No policy selects a Pod: all traffic is allowed, in both directions. 2. A policy selects a Pod for a direction (`policyTypes`): that direction is denied except what is listed. 3. Policies are **additive**: the union of all allow lists applies. No deny rules, no priorities."
            },
            {
              "type": "p",
              "text": "`podSelector: {}` with `policyTypes: [Ingress]` and no rules is the default deny for a namespace. Policies are namespaced, work at layer 3 and 4, and need a network plugin that implements them. A connection between two isolated Pods needs egress on one side and ingress on the other."
            }
          ]
        },
        {
          "heading": "Audit logging",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Level",
                "Records"
              ],
              "rows": [
                [
                  "`None`",
                  "nothing"
                ],
                [
                  "`Metadata`",
                  "user, time, resource, verb; no bodies"
                ],
                [
                  "`Request`",
                  "metadata and request body"
                ],
                [
                  "`RequestResponse`",
                  "metadata, request body and response body"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Stages: `RequestReceived`, `ResponseStarted` (long-running requests only), `ResponseComplete`, `Panic`. The **first matching rule** of the policy sets the level; without `--audit-policy-file` nothing is logged. Backends: log file or webhook. Use `Metadata` for Secrets, or the log holds them."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Standards vs Admission:** the Standards define the profiles, Admission is the controller that"
              ]
            },
            {
              "type": "p",
              "text": "applies them per namespace."
            },
            {
              "type": "ul",
              "items": [
                "**Authentication vs authorization vs admission:** who are you, may you do this, is this object"
              ]
            },
            {
              "type": "p",
              "text": "acceptable. Only admission sees the content of the object."
            },
            {
              "type": "ul",
              "items": [
                "**A ClusterRole is not automatically cluster-wide.** The binding decides the scope.",
                "**An empty `podSelector` selects all Pods; an empty `ingress` list allows nothing.**"
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "audit-policy-levels",
          "title": "Choosing an audit level",
          "difficulty": "medium",
          "stem": "An audit policy rule for ConfigMaps must record who made each request and the object that was\nsubmitted with it. The content that the API server sends back must not be written to the log.\n\nWhich audit level does the rule need?",
          "options": [
            {
              "text": "`Metadata`",
              "correct": false,
              "explain": "Metadata records the requesting user, timestamp, resource and verb, but neither the request body nor the response body. The submitted object would be missing."
            },
            {
              "text": "`RequestResponse`",
              "correct": false,
              "explain": "RequestResponse records the metadata, the request body and the response body. The returned content would be logged too."
            },
            {
              "text": "`Request`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "`None`",
              "correct": false,
              "explain": "None means that events matching the rule are not logged at all."
            }
          ],
          "explanation": "The audit levels are None, Metadata, Request and RequestResponse, each adding to the one before: Request logs the event metadata and the request body but not the response body. The rules of an audit policy are compared with an event in order, and the first rule that matches sets its level. Without a policy file (`--audit-policy-file`) the API server logs no audit events at all."
        },
        {
          "id": "authorizer-chain-no-opinion",
          "title": "Several authorization modes in a row",
          "difficulty": "hard",
          "stem": "A kube-apiserver runs with `--authorization-mode=Node,RBAC`. An authenticated user sends a request\non which neither the Node authorizer nor RBAC has an opinion: no rule covers it.\n\nWhat does the API server do with the request?",
          "options": [
            {
              "text": "It allows the request, because no authorizer has denied it",
              "correct": false,
              "explain": "Authorization does not default to allow. A request needs an explicit approval from one of the configured authorizers."
            },
            {
              "text": "It passes the request on to the admission controllers, which decide",
              "correct": false,
              "explain": "Admission control runs only after a request has been authorized, and it can only restrict further. It never grants what authorization did not."
            },
            {
              "text": "It rejects the request with 403 Forbidden",
              "correct": true,
              "explain": ""
            },
            {
              "text": "It rejects the request with 401 Unauthorized",
              "correct": false,
              "explain": "401 is the answer to failed authentication. This user is authenticated; what is missing is permission."
            }
          ],
          "explanation": "Authorization modules are checked in the order in which they are configured. As soon as one of them approves or denies the request, that decision is returned and no further module is asked. If all of them have no opinion, the request is denied, and the API server answers with HTTP 403. RBAC itself has no deny rules: it either allows a request or has no opinion."
        },
        {
          "id": "client-certificate-identity",
          "title": "Identity from an X.509 client certificate",
          "difficulty": "easy",
          "stem": "A user presents a client certificate with the subject `CN=jane, O=dev, O=qa`. The certificate is\nsigned by the CA that the API server uses to verify client certificates.\n\nWhich identity does the API server derive from it?",
          "options": [
            {
              "text": "User `dev` with the groups `jane` and `qa`",
              "correct": false,
              "explain": "The fields are the other way round: the common name gives the user name and the organization fields give the groups."
            },
            {
              "text": "User `jane` with the groups listed in the User object `jane`",
              "correct": false,
              "explain": "Kubernetes has no objects that represent normal users. There is nothing to look up; the identity is whatever the authenticator derives from the credential."
            },
            {
              "text": "User `jane` with the groups `dev` and `qa`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "User `jane` with the groups of the RoleBindings that name her",
              "correct": false,
              "explain": "RoleBindings grant permissions to users and groups. They are read during authorization and do not define who belongs to a group."
            }
          ],
          "explanation": "When a client certificate is presented and verified, the common name of the subject is used as the user name of the request, and the organization fields give the group memberships; several organization fields mean several groups (every authenticated user is also a member of `system:authenticated`). Kubernetes keeps no user database: normal users are managed outside the cluster and cannot be added through an API call."
        },
        {
          "id": "network-policies-combine",
          "title": "Two NetworkPolicies for the same Pod",
          "difficulty": "medium",
          "stem": "Two NetworkPolicies in one namespace select the Pod `db`, each with `policyTypes: [Ingress]`. The\nfirst allows ingress from Pods labelled `app=web`, the second from Pods labelled `app=batch`. The\nnetwork plugin enforces NetworkPolicies.\n\nWhich Pods of the namespace can connect to `db`?",
          "options": [
            {
              "text": "Pods labelled `app=web` and Pods labelled `app=batch`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Only Pods labelled `app=web`, because the first policy wins",
              "correct": false,
              "explain": "NetworkPolicies have no order and no priority. The order in which they were created or are evaluated does not affect the result."
            },
            {
              "text": "Only Pods that carry the two labels at the same time",
              "correct": false,
              "explain": "That would be an intersection. The allow lists of several policies are added together; a connection has to be allowed by one of them, not by each of them."
            },
            {
              "text": "No Pods, because conflicting policies result in a deny",
              "correct": false,
              "explain": "Policies cannot conflict, because they only contain allow rules. A policy never takes away what another one allows."
            }
          ],
          "explanation": "Network policies do not conflict; they are additive. If one or more policies apply to a Pod for a direction, the connections allowed in that direction are the union of what those policies allow. The Pod `db` is isolated for ingress as soon as one policy with `Ingress` in its `policyTypes` selects it, and from then on everything that no policy lists is denied."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/kubernetes-threat-model",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "kubernetes-threat-model",
      "title": "Kubernetes Threat Model",
      "weight": 16,
      "objective": "Trust boundaries, data flow, persistence, denial of service, malicious code, network attackers, privilege escalation.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**16% of the exam.** How an attacker gets from one foothold to the next in a cluster, and which control cuts each step. Questions describe a situation; you name the weakness or the countermeasure."
            }
          ]
        },
        {
          "heading": "Trust boundaries: the API server is the checkpoint",
          "blocks": [
            {
              "type": "p",
              "text": "Every request to the Kubernetes API passes four stages inside the API server:"
            },
            {
              "type": "code",
              "lang": "text",
              "code": "authentication  ->  authorization (RBAC)  ->  admission control  ->  etcd      (+ audit log)"
            },
            {
              "type": "p",
              "text": "A trust boundary is a place where data crosses between parts that trust each other to a different degree: internet to cluster, user to API server, API server to etcd, API server to kubelet, container to node, namespace to namespace. Controls sit on the boundary. Whatever goes **around** the API server is not authorized by RBAC, not checked by admission and not in the audit log:"
            },
            {
              "type": "table",
              "headers": [
                "Path around the API server",
                "What it gives an attacker",
                "Main defence"
              ],
              "rows": [
                [
                  "etcd API (port 2379)",
                  "read and change all cluster data",
                  "own CA for etcd, network restriction, protect client keys"
                ],
                [
                  "kubelet API (port 10250)",
                  "Pod list, logs, command execution on that node",
                  "no anonymous access, Webhook authorization, restrict the port"
                ],
                [
                  "Static Pod manifests",
                  "run Pods without the API server's consent",
                  "file permissions and auditing on the node"
                ],
                [
                  "Container runtime socket",
                  "start containers, enter running ones",
                  "file permissions, never mount it into Pods"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Three details worth knowing: a certificate from the CA that etcd trusts usually means full access, whatever it was issued for; `get` on `nodes/proxy` is not read-only, because it reaches kubelet endpoints that execute commands; and a kubelet's own credential is held back by the Node authorizer, which lets it read only the Secrets and ConfigMaps of Pods bound to its node."
            }
          ]
        },
        {
          "heading": "The attacker's steps and the control for each",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Step",
                "Typical move in Kubernetes",
                "Control"
              ],
              "rows": [
                [
                  "Malicious code execution",
                  "exploit in an application, a poisoned image",
                  "minimal images, non-root, read-only root filesystem, seccomp, image scanning"
                ],
                [
                  "Privilege escalation in the container",
                  "setuid binary, extra capabilities",
                  "`allowPrivilegeEscalation: false`, drop capabilities, `runAsNonRoot`"
                ],
                [
                  "Escape to the node",
                  "privileged container, `hostPath`, `hostPID`, host network",
                  "Pod Security Standards (Baseline / Restricted), sandboxed runtimes"
                ],
                [
                  "Privilege escalation in the API",
                  "powerful RBAC rights, stolen ServiceAccount token",
                  "least privilege, no automounted token where none is needed"
                ],
                [
                  "Access to sensitive data",
                  "read Secrets, read etcd or its backups",
                  "restrict `get`/`list`/`watch`, encryption at rest"
                ],
                [
                  "Attacker on the network",
                  "scan and connect to other Pods, sniff traffic",
                  "default-deny NetworkPolicies, mTLS"
                ],
                [
                  "Persistence",
                  "static Pod, new workload or account, own RoleBinding, backdoored image",
                  "node hardening, audit logging, admission policy"
                ],
                [
                  "Denial of service",
                  "consume CPU, memory, PIDs or API objects",
                  "requests and limits, ResourceQuota, LimitRange"
                ]
              ]
            }
          ]
        },
        {
          "heading": "RBAC rights that are worth more than they look",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**`list` or `watch` on Secrets** returns the full objects, exactly like `get`.",
                "**Creating workloads** in a namespace implicitly gives access to every Secret, ConfigMap and"
              ]
            },
            {
              "type": "p",
              "text": "ServiceAccount of that namespace, because a Pod can mount them and run as any ServiceAccount. Boundaries inside a namespace are weak."
            },
            {
              "type": "ul",
              "items": [
                "**`escalate`** (on roles) and **`bind`** (on bindings) switch off RBAC's own protection against"
              ]
            },
            {
              "type": "p",
              "text": "granting rights you do not have. **`impersonate`** lets a user act as someone else."
            },
            {
              "type": "ul",
              "items": [
                "**Creating PersistentVolumes** includes `hostPath` volumes, which means node filesystem access.",
                "**Approving CSRs** for the API server client signer creates new identities, with any name.",
                "**`create` on `serviceaccounts/token`** issues tokens for existing ServiceAccounts."
              ]
            }
          ]
        },
        {
          "heading": "Denial of service",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Object",
                "Scope",
                "Limits"
              ],
              "rows": [
                [
                  "requests / limits",
                  "one container",
                  "CPU and memory of that container"
                ],
                [
                  "LimitRange",
                  "namespace",
                  "defaults, minimum and maximum **per** container, Pod or claim"
                ],
                [
                  "ResourceQuota",
                  "namespace",
                  "the **sum** of resources and the **number** of objects"
                ]
              ]
            },
            {
              "type": "p",
              "text": "A request that would exceed a ResourceQuota is rejected with 403. Object count quotas are the answer to someone flooding the API with objects; memory limits protect neighbours on the same node."
            }
          ]
        },
        {
          "heading": "The network as seen by an attacker",
          "blocks": [
            {
              "type": "p",
              "text": "Without NetworkPolicies every Pod can reach every other Pod, in every namespace: namespaces are not a network boundary. A NetworkPolicy only works if the network plugin enforces it; otherwise it is stored and has no effect. NetworkPolicies filter connections, they do not encrypt them. Against reading or changing traffic on the wire you need TLS between the workloads, for example mTLS from a service mesh."
            }
          ]
        },
        {
          "heading": "Compromised containers",
          "blocks": [
            {
              "type": "p",
              "text": "Assume the application will be exploited and decide beforehand what the attacker finds:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "securityContext:\n  runAsNonRoot: true                 # kubelet refuses to start the container as UID 0\n  allowPrivilegeEscalation: false    # no_new_privs: setuid binaries gain nothing\n  readOnlyRootFilesystem: true       # nothing can be written into the container filesystem\n  capabilities: {drop: [ALL]}\n  seccompProfile: {type: RuntimeDefault}"
            },
            {
              "type": "p",
              "text": "A privileged container is not isolated from its node in any meaningful way: whoever controls it controls the node, and from there every Pod and every Secret mounted on that node."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Authentication, authorization, admission**: who are you, may you do this, is this object"
              ]
            },
            {
              "type": "p",
              "text": "acceptable. An attack around the API server skips all three."
            },
            {
              "type": "ul",
              "items": [
                "**`runAsNonRoot` and `allowPrivilegeEscalation`**: the first is a check when the container"
              ]
            },
            {
              "type": "p",
              "text": "starts, the second restricts what processes can become afterwards. You want both."
            },
            {
              "type": "ul",
              "items": [
                "**LimitRange and ResourceQuota**: per object against per namespace in total.",
                "**Static Pod and mirror Pod**: the kubelet runs the static Pod from a file; the mirror Pod is"
              ]
            },
            {
              "type": "p",
              "text": "only its read-only reflection in the API. A static Pod can run without any mirror Pod."
            },
            {
              "type": "ul",
              "items": [
                "**Persistence and privilege escalation**: keeping access against gaining more of it. Creating a"
              ]
            },
            {
              "type": "p",
              "text": "RoleBinding for yourself can be both."
            },
            {
              "type": "ul",
              "items": [
                "**Encryption at rest and RBAC on Secrets**: encryption protects etcd's files and backups; a"
              ]
            },
            {
              "type": "p",
              "text": "subject that is allowed to read a Secret through the API still gets it decrypted."
            },
            {
              "type": "ul",
              "items": [
                "**Base64 is an encoding**, not encryption."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "container-compromise-pod-spec-review",
          "title": "Reading a Pod spec after a container was compromised",
          "difficulty": "medium",
          "stem": "An attacker exploits an application and runs code as root inside its container. The incident team\nreads the Pod spec to judge how far the attacker can get from there.\n\nWhich single setting means that the attacker's processes are essentially equivalent to root on the\nnode?",
          "options": [
            {
              "text": "`runAsUser: 0`",
              "correct": false,
              "explain": "This only sets the UID of the container process, which the scenario already assumes. Root in a container that is not privileged is still confined by the container's isolation; the Baseline Pod Security Standard allows it."
            },
            {
              "text": "`shareProcessNamespace: true`",
              "correct": false,
              "explain": "This shares one process namespace between the containers of the same Pod, so that they can see and signal each other's processes. The processes of the node stay invisible; that would take `hostPID`."
            },
            {
              "text": "`privileged: true`",
              "correct": true,
              "explain": ""
            },
            {
              "text": "`allowPrivilegeEscalation: true`",
              "correct": false,
              "explain": "This is the default and means that `no_new_privs` is not set, so a process may gain more privileges than its parent, for example through a setuid binary. That matters for a non-root process; it does not open the container towards the node."
            }
          ],
          "explanation": "The API reference says it plainly: processes in privileged containers are essentially equivalent to root on the host. The Pod Security Standards add that privileged Pods disable most security mechanisms. Code execution in such a container is therefore a node compromise, and from the node the attacker reaches everything that runs there. Other fields open single doors to the node: `hostPID`, `hostIPC` and `hostNetwork` share host namespaces, and `hostPath` volumes expose its filesystem. The Baseline profile forbids all of them."
        },
        {
          "id": "lateral-movement-between-namespaces",
          "title": "Reaching a database from a compromised Pod",
          "difficulty": "easy",
          "stem": "An attacker takes over a web Pod in the namespace `shop` and connects from it to a database Pod in\nthe namespace `billing`. The cluster's network plugin enforces NetworkPolicies, but nobody has\ncreated one.\n\nWhy does the connection succeed?",
          "options": [
            {
              "text": "A Pod's ServiceAccount token authorizes its connections to Pods in other namespaces",
              "correct": false,
              "explain": "The token authenticates the Pod to the Kubernetes API. It plays no role in connections between Pods."
            },
            {
              "text": "kube-proxy opens a path between namespaces as soon as a Service exists for the database",
              "correct": false,
              "explain": "kube-proxy only translates Service addresses to Pod addresses. Pod IPs are reachable directly, with or without a Service."
            },
            {
              "text": "Namespaces separate Pod networks only when they carry a Pod Security label",
              "correct": false,
              "explain": "Pod Security labels select which Pod specifications a namespace admits. They do not affect traffic, and a namespace by itself is not a network boundary."
            },
            {
              "text": "Pods accept and send all traffic until a NetworkPolicy selects them",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "By default a Pod is non-isolated for ingress and for egress: all connections are allowed, also across namespaces. A Pod becomes isolated for a direction only when a NetworkPolicy selects it and lists that direction in `policyTypes`. For an attacker on the Pod network this means free lateral movement, which is why the security checklist asks for a default policy in each namespace that selects all Pods and denies everything."
        },
        {
          "id": "list-permission-on-secrets",
          "title": "A Role with only list on Secrets",
          "difficulty": "medium",
          "stem": "To let an inventory tool show which Secrets exist, a Role grants its ServiceAccount the verb `list`\non `secrets` in the namespace `payments`, deliberately without `get`. An attacker steals the tool's\ntoken.\n\nWhat can the attacker obtain from the Secrets in `payments`?",
          "options": [
            {
              "text": "Their names and types, because the data is only served for `get`",
              "correct": false,
              "explain": "There is no reduced form of an object for `list`. A list response consists of the complete objects."
            },
            {
              "text": "Their names and data keys, with the values replaced by a placeholder",
              "correct": false,
              "explain": "That is how `kubectl describe secret` displays a Secret. The API itself returns the values, merely base64-encoded."
            },
            {
              "text": "Their complete contents, because a list response contains the full objects",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Nothing, because `list` on a resource is only evaluated together with `get`",
              "correct": false,
              "explain": "Every verb is authorized on its own. A subject with only `list` can list, and cannot fetch single objects by name."
            }
          ],
          "explanation": "`get` obviously exposes a Secret, but `list` and `watch` reveal the contents just as well: the response to a list request, for example `kubectl get secrets -o yaml`, includes the data of every Secret. Least privilege for Secrets therefore means restricting all three verbs, and granting `get` on named Secrets where a component needs one."
        },
        {
          "id": "object-flood-denial-of-service",
          "title": "Limiting an object flood in a namespace",
          "difficulty": "easy",
          "stem": "A compromised pipeline ServiceAccount may create ConfigMaps in the namespace `team-heron`. The\nattacker uses it to create tens of thousands of them, hoping to exhaust etcd and degrade the\ncontrol plane for all tenants.\n\nWhich object in `team-heron` caps how many ConfigMaps can exist there?",
          "options": [
            {
              "text": "A ResourceQuota",
              "correct": true,
              "explain": ""
            },
            {
              "text": "A LimitRange",
              "correct": false,
              "explain": "A LimitRange sets defaults and minimum and maximum values for the resources of single containers, Pods or claims. It does not count how many objects a namespace holds."
            },
            {
              "text": "A PodDisruptionBudget",
              "correct": false,
              "explain": "A PodDisruptionBudget limits how many Pods of an application may be down at once during voluntary disruptions such as a node drain."
            },
            {
              "text": "A FlowSchema",
              "correct": false,
              "explain": "FlowSchemas belong to API Priority and Fairness, which classifies and queues requests to protect the API server from overload. They do not limit how many objects are stored."
            }
          ],
          "explanation": "A ResourceQuota constrains aggregate consumption per namespace, and besides CPU, memory and storage it can limit the number of objects of a kind, for example `count/configmaps`. A request that would exceed the quota is rejected with 403 Forbidden. The RBAC good practices name object count quotas as the mitigation for denial of service through object creation, which matters most where semi-trusted tenants share a cluster."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/overview-of-cloud-native-security",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "overview-of-cloud-native-security",
      "title": "Overview of Cloud Native Security",
      "weight": 14,
      "objective": "The 4Cs, cloud provider and infrastructure security, isolation, artifact and workload security.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**14% of the exam.** The vocabulary of the whole exam: layers, lifecycle phases, isolation and the supply chain. The questions are about *where* a control belongs and *what kind* of protection it gives."
            }
          ]
        },
        {
          "heading": "The 4Cs: defense in depth, from the outside in",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Layer",
                "What it is",
                "Typical controls"
              ],
              "rows": [
                [
                  "**Cloud**",
                  "Provider, datacenter, network, VMs: the trusted computing base",
                  "IAM, network access to the API server and to etcd, disk encryption"
                ],
                [
                  "**Cluster**",
                  "Kubernetes components and what runs in the cluster",
                  "TLS, authentication, RBAC, admission, NetworkPolicy, Secrets encryption"
                ],
                [
                  "**Container**",
                  "Image and runtime of one container",
                  "Scanning, signing, non-root user, dropped capabilities, sandboxed runtime"
                ],
                [
                  "**Code**",
                  "Your application",
                  "TLS between services, dependency analysis, static and dynamic analysis"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "Every layer builds on the one around it. You **cannot** make up for a weak outer layer by working"
              ]
            },
            {
              "type": "p",
              "text": "on an inner one: perfect code on a cluster with a public, unauthenticated API is still lost."
            },
            {
              "type": "ul",
              "items": [
                "The Kubernetes documentation contained the 4C model up to v1.28. Later releases dropped it and"
              ]
            },
            {
              "type": "p",
              "text": "follow the CNCF white paper's lifecycle phases instead. The exam curriculum still names the 4Cs: know both."
            }
          ]
        },
        {
          "heading": "Lifecycle phases (CNCF cloud native security white paper)",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Phase",
                "Question it answers",
                "Examples"
              ],
              "rows": [
                [
                  "**Develop**",
                  "Is what we design and write sound?",
                  "Threat model, code review, zero trust architecture, fuzzing"
                ],
                [
                  "**Distribute**",
                  "Can we trust what we are about to run?",
                  "Image scanning, signing, private registry, dependency updates"
                ],
                [
                  "**Deploy**",
                  "May this be deployed, by whom, where?",
                  "Admission checks, verifying signatures, namespaces"
                ],
                [
                  "**Runtime**",
                  "Is what runs kept in bounds?",
                  "Access (authn, authz, TLS), compute (Pod Security, sandboxing), storage (encryption)"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Controls are *produced* in one phase and *enforced* in a later one: an image is signed in Distribute and the signature is verified in Deploy."
            }
          ]
        },
        {
          "heading": "Cloud provider and infrastructure",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Shared responsibility.** The provider secures what it operates, you secure what you configure:"
              ]
            },
            {
              "type": "p",
              "text": "identities, network exposure, workloads. Where the line runs depends on the provider and the service; Amazon EKS, for example, puts the control plane nodes and etcd on the provider's side."
            },
            {
              "type": "ul",
              "items": [
                "The control plane should not be reachable from the internet; nodes accept connections only from the"
              ]
            },
            {
              "type": "p",
              "text": "control plane and on the ports they need; etcd is reachable by the API servers only."
            },
            {
              "type": "ul",
              "items": [
                "Give the cluster's cloud identity the least privilege that works. The **instance metadata service**"
              ]
            },
            {
              "type": "p",
              "text": "is reachable from Pods by default and can hand out node credentials: restrict it with network policies and keep instance permissions small."
            }
          ]
        },
        {
          "heading": "Isolation techniques: what separates what",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Technique",
                "Separates",
                "Strength"
              ],
              "rows": [
                [
                  "Linux namespaces",
                  "What a process can *see* (PIDs, network, mounts, users)",
                  "Shared kernel"
                ],
                [
                  "cgroups",
                  "What a process can *use* (CPU, memory, PIDs)",
                  "Shared kernel"
                ],
                [
                  "seccomp, AppArmor, SELinux, capabilities",
                  "What a process may *do* with the kernel",
                  "Shared kernel, smaller attack surface"
                ],
                [
                  "Sandboxed runtime (gVisor, Kata Containers) via **RuntimeClass**",
                  "The workload from the host kernel",
                  "User-space kernel or lightweight VM"
                ],
                [
                  "Kubernetes Namespace",
                  "API objects: names, RBAC, quotas, policies",
                  "Not a network or kernel boundary by itself"
                ],
                [
                  "Dedicated nodes, dedicated clusters",
                  "Tenants from each other",
                  "Strongest, most expensive"
                ]
              ]
            },
            {
              "type": "p",
              "text": "A Kubernetes **Namespace** and a Linux **namespace** are different things with the same name. A container is a process with namespaces and cgroups on a shared kernel, which is a weaker boundary than a virtual machine; hostile or untrusted code is the case for sandboxing or separate nodes."
            }
          ]
        },
        {
          "heading": "Artifact repository and image security",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Tag vs digest.** A tag (`:1.4`, `:latest`) can be moved to other content. A digest"
              ]
            },
            {
              "type": "p",
              "text": "(`@sha256:...`) is a hash of the content and cannot. Pin by digest when it matters."
            },
            {
              "type": "ul",
              "items": [
                "**Scan** images for known vulnerabilities in the pipeline and again in the registry: new CVEs are"
              ]
            },
            {
              "type": "p",
              "text": "published for images that have not changed."
            },
            {
              "type": "ul",
              "items": [
                "**Sign** images and verify the signature at admission; scanning says what is inside, signing says"
              ]
            },
            {
              "type": "p",
              "text": "where it came from."
            },
            {
              "type": "ul",
              "items": [
                "Use a **private registry** with authentication (`imagePullSecrets`), small base images (fewer"
              ]
            },
            {
              "type": "p",
              "text": "packages, fewer CVEs) and a non-root `USER`."
            }
          ]
        },
        {
          "heading": "Workload and application code security",
          "blocks": [
            {
              "type": "p",
              "text": "The `securityContext` settings that turn up again and again:"
            },
            {
              "type": "table",
              "headers": [
                "Setting",
                "Effect"
              ],
              "rows": [
                [
                  "`runAsNonRoot: true`",
                  "The kubelet refuses to start a container that would run as UID 0"
                ],
                [
                  "`allowPrivilegeEscalation: false`",
                  "Sets `no_new_privs`: setuid binaries cannot raise privileges. Defaults to **true**"
                ],
                [
                  "`readOnlyRootFilesystem: true`",
                  "Root filesystem mounted read-only; writes go to volumes"
                ],
                [
                  "`capabilities.drop: [ALL]`",
                  "Removes the root-like capabilities a container gets by default"
                ],
                [
                  "`privileged: true`",
                  "Nearly all host access. Almost never right"
                ],
                [
                  "`seccompProfile.type: RuntimeDefault`",
                  "The runtime's system call filter instead of none"
                ]
              ]
            },
            {
              "type": "p",
              "text": "For the code itself: encrypt traffic (TLS, or mutual TLS through a service mesh), expose only the ports that are needed, scan third-party dependencies, and keep credentials out of images and source code."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Scanning is not signing.** One finds known vulnerabilities, the other proves origin and integrity.",
                "**`imagePullPolicy: Always` does not pin anything.** It resolves the tag again at every start.",
                "**`runAsNonRoot` is not `allowPrivilegeEscalation: false`.** The first checks the start UID, the"
              ]
            },
            {
              "type": "p",
              "text": "second stops a process from gaining privileges later."
            },
            {
              "type": "ul",
              "items": [
                "**seccomp and AppArmor harden a container, a sandbox isolates it.** Only the sandboxed runtime"
              ]
            },
            {
              "type": "p",
              "text": "takes the shared host kernel out of the picture."
            },
            {
              "type": "ul",
              "items": [
                "**A hardened inner layer does not rescue an open outer layer.** That is the whole point of the 4Cs."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "allow-privilege-escalation",
          "title": "Setuid binaries in a non-root container",
          "difficulty": "medium",
          "stem": "A container starts as user 1000. Its image contains a setuid-root binary that an attacker with code\nexecution in the container could run.\n\nWhich `securityContext` setting keeps a process from gaining more privileges than its parent that\nway?",
          "options": [
            {
              "text": "`runAsNonRoot: true`",
              "correct": false,
              "explain": "The kubelet only checks at start that the container does not run as UID 0. What a process does later, such as executing a setuid binary, is not covered."
            },
            {
              "text": "`readOnlyRootFilesystem: true`",
              "correct": false,
              "explain": "The root filesystem cannot be written to, but files on it, including setuid binaries, can still be executed."
            },
            {
              "text": "`privileged: false`",
              "correct": false,
              "explain": "That is already the default and only means the container does not get all host privileges and devices. It does not set `no_new_privs`."
            },
            {
              "text": "`allowPrivilegeEscalation: false`",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "`allowPrivilegeEscalation` controls whether a process can gain more privileges than its parent, for example by executing a setuid binary. Setting it to false sets the `no_new_privs` flag on the container process. Left out, it defaults to true, which is why the Restricted Pod Security Standard requires it to be set to false explicitly."
        },
        {
          "id": "cloud-metadata-api-access",
          "title": "Pods and the cloud instance metadata service",
          "difficulty": "medium",
          "stem": "A cluster runs on virtual machines of a cloud provider. The provider's instance metadata service is\nreachable from every Pod and can return the cloud credentials of the node.\n\nWhich measure does the Kubernetes documentation recommend to keep Pods away from that service?",
          "options": [
            {
              "text": "Setting `automountServiceAccountToken: false` on the Pods",
              "correct": false,
              "explain": "That keeps the Kubernetes API token out of a Pod. The metadata service belongs to the cloud platform and needs no Kubernetes token."
            },
            {
              "text": "Enabling encryption at rest for Secrets on the API server",
              "correct": false,
              "explain": "That protects API objects stored in etcd. The node's cloud credentials are served by the cloud platform and never pass through etcd."
            },
            {
              "text": "Using network policies to block Pod traffic to the metadata API",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Disabling anonymous authentication on every kubelet",
              "correct": false,
              "explain": "That protects the kubelet's own HTTPS API on port 10250. The metadata service is a different endpoint, run by the cloud provider."
            }
          ],
          "explanation": "Cloud platforms expose a metadata service locally to each instance, and by default Pods running on the instance can reach it. It can hand out the node's cloud credentials or provisioning data such as kubelet credentials, which an attacker can use to escalate inside the cluster or into other cloud services. The documentation recommends three things: limit the permissions of instance credentials, use network policies to restrict Pod access to the metadata API, and do not deliver secrets through provisioning data."
        },
        {
          "id": "four-cs-layer-model",
          "title": "The layers of the 4C model",
          "difficulty": "easy",
          "stem": "The KCSA curriculum lists \"The 4Cs of Cloud Native Security\". The model, which the Kubernetes\ndocumentation presented up to v1.28, describes security as four nested layers, each of which builds\non the layer around it.\n\nWhich layer is the outermost one, which that documentation called the trusted computing base of a\ncluster?",
          "options": [
            {
              "text": "Cluster",
              "correct": false,
              "explain": "The cluster layer (the Kubernetes components and their configuration) sits inside the cloud layer: a hardened cluster on a compromised infrastructure is still compromised."
            },
            {
              "text": "Cloud",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Container",
              "correct": false,
              "explain": "The container layer (image contents, runtime privileges, isolation) is the third layer. It relies on the cluster and the infrastructure underneath it."
            },
            {
              "text": "Code",
              "correct": false,
              "explain": "Code is the innermost layer and the one you control most directly. It benefits from the layers around it, but cannot make up for weaknesses in them."
            }
          ],
          "explanation": "The 4Cs are Cloud, Cluster, Container and Code, from the outside in. The cloud layer (or the datacenter, or co-located servers) is the trusted computing base of the cluster: if it is vulnerable, nothing built on top of it can be guaranteed secure. The model is a form of defense in depth, and it says explicitly that you cannot compensate for poor security in an outer layer by working on an inner one. From v1.29 on, the Kubernetes documentation no longer contains the model and organizes the topic by the lifecycle phases of the CNCF security white paper instead; the exam curriculum still names the 4Cs, so the reference is the last documentation release that had it."
        },
        {
          "id": "image-reference-by-digest",
          "title": "Pinning the content of a container image",
          "difficulty": "easy",
          "stem": "A Deployment uses `registry.example.com/shop/api:1.4`. After an incident the team learns that\nsomebody pushed a different image under the same tag, and that new replicas ran it.\n\nWhat makes sure that every replica runs exactly the image content that was reviewed?",
          "options": [
            {
              "text": "Setting `imagePullPolicy` to `Always`",
              "correct": false,
              "explain": "The kubelet then resolves the tag at every container start, so it picks up whatever the tag points to at that moment: the opposite of pinning."
            },
            {
              "text": "Setting `imagePullPolicy` to `IfNotPresent`",
              "correct": false,
              "explain": "A node that already holds the tag keeps its copy, a new node pulls the current one. Replicas can then run different content under one name."
            },
            {
              "text": "Referencing the image by its digest",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Adding an `imagePullSecrets` entry",
              "correct": false,
              "explain": "A pull secret authenticates the kubelet to the registry. It controls who may pull, not which content a name resolves to."
            }
          ],
          "explanation": "A digest is a hash of the image content and is immutable, while a tag can be moved to point to a different image. With `image: name@sha256:...` the same content is used every time a container starts, whatever happens to the tags in the registry. If a reference carries a tag and a digest, only the digest is used for pulling."
        }
      ],
      "localLabs": []
    },
    {
      "id": "kcsa/platform-security",
      "track": "KCSA",
      "trackId": "kcsa",
      "slug": "platform-security",
      "title": "Platform Security",
      "weight": 16,
      "objective": "Supply chain, image repositories, observability, service mesh, PKI, connectivity and admission control.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**16% of the exam.** Everything around the workloads that makes a cluster a trustworthy platform: where images come from, who signs what, what you can observe, how connections are protected."
            }
          ]
        },
        {
          "heading": "Supply chain and image repositories",
          "blocks": [
            {
              "type": "p",
              "text": "The supply chain is the path from source code to a running container: source, dependencies, build, registry, admission, runtime. Each stage has its own control:"
            },
            {
              "type": "table",
              "headers": [
                "Stage",
                "Risk",
                "Control"
              ],
              "rows": [
                [
                  "Dependencies and base images",
                  "known vulnerabilities, malicious packages",
                  "minimal base images, SBOM, vulnerability scanning"
                ],
                [
                  "Build",
                  "tampered build, unknown origin",
                  "isolated build platform, provenance attestation"
                ],
                [
                  "Registry",
                  "image replaced, anyone can push or pull",
                  "private registry, access control, signing"
                ],
                [
                  "Deployment",
                  "unreviewed image gets into the cluster",
                  "admission policy: allowed registries, digests, verified signatures"
                ],
                [
                  "Runtime",
                  "new vulnerabilities, drift",
                  "regular rescans, runtime detection"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "A **tag** is a pointer that can be moved to other content; a **digest** (`image@sha256:...`) is a"
              ]
            },
            {
              "type": "p",
              "text": "hash of the content and cannot change. Pinning by digest fixes what runs."
            },
            {
              "type": "ul",
              "items": [
                "A **signature** binds an identity to a digest. Sigstore is the common tooling: Cosign signs and"
              ]
            },
            {
              "type": "p",
              "text": "verifies, Fulcio issues short-lived certificates for an OIDC identity, Rekor is the transparency log that records signing events. A signature proves who signed, not that the image is free of flaws."
            },
            {
              "type": "ul",
              "items": [
                "Signing enforces nothing until something **verifies** the signature before the image runs: an"
              ]
            },
            {
              "type": "p",
              "text": "admission controller such as Sigstore's policy-controller or a Kyverno image verification rule."
            },
            {
              "type": "ul",
              "items": [
                "**`imagePullSecrets`** hold the credentials for a private registry. They do not verify images."
              ]
            }
          ]
        },
        {
          "heading": "Admission control",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "request -> authentication -> authorization -> mutating admission -> validating admission -> etcd"
            },
            {
              "type": "ul",
              "items": [
                "Admission sees requests that **create, modify or delete** objects, and custom verbs such as"
              ]
            },
            {
              "type": "p",
              "text": "connecting to a Pod. Reads (`get`, `list`, `watch`) never pass through it."
            },
            {
              "type": "ul",
              "items": [
                "Mutating plugins run first and may change the object; validating plugins run afterwards and can"
              ]
            },
            {
              "type": "p",
              "text": "only accept or reject. One rejection in either phase rejects the request."
            },
            {
              "type": "table",
              "headers": [
                "Mechanism",
                "Where the logic runs",
                "Typical use"
              ],
              "rows": [
                [
                  "Built-in plugins (NodeRestriction, PodSecurity, ...)",
                  "in the API server",
                  "defaults and standard restrictions"
                ],
                [
                  "ValidatingAdmissionPolicy",
                  "in the API server, CEL expressions",
                  "simple validation without a webhook"
                ],
                [
                  "Validating / mutating webhooks",
                  "a service you operate",
                  "own logic, policy engines"
                ],
                [
                  "Kyverno",
                  "webhook, policies as Kubernetes resources",
                  "validate, mutate, generate, verify images"
                ],
                [
                  "OPA Gatekeeper",
                  "webhook, ConstraintTemplates and Constraints",
                  "validate, mutate, audit existing resources"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Whoever may edit webhook configurations can read every object that is admitted, and with a mutating webhook also change it."
            }
          ]
        },
        {
          "heading": "Observability",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Signal",
                "Source",
                "Answers"
              ],
              "rows": [
                [
                  "Audit log",
                  "API server",
                  "who did what to which object through the API, and when"
                ],
                [
                  "Runtime events",
                  "kernel system calls, e.g. Falco",
                  "what a process in a container actually did"
                ],
                [
                  "Logs",
                  "containers and components",
                  "what the software reported"
                ],
                [
                  "Metrics",
                  "kubelet, components, applications",
                  "how much, how often, how full"
                ]
              ]
            },
            {
              "type": "p",
              "text": "The audit log knows nothing about what happens inside a container, and a runtime tool knows nothing about API requests: you need both. Falco detects and alerts; it does not block. Audit logs contain sensitive data and must be protected from general access."
            }
          ]
        },
        {
          "heading": "PKI",
          "blocks": [
            {
              "type": "p",
              "text": "Kubernetes components authenticate each other with TLS certificates. kubeadm keeps them in `/etc/kubernetes/pki`."
            },
            {
              "type": "table",
              "headers": [
                "CA",
                "Signs"
              ],
              "rows": [
                [
                  "Kubernetes general CA (`ca.crt`)",
                  "API server serving certificate, client certificates of kubelets, controller manager, scheduler, kube-proxy, admins"
                ],
                [
                  "etcd CA (`etcd/ca.crt`)",
                  "etcd server and peer certificates, the API server's etcd client certificate"
                ],
                [
                  "Front-proxy CA (`front-proxy-ca.crt`)",
                  "the API server's client certificate towards extension API servers (aggregation layer)"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "Separate CAs keep a certificate issued for one purpose from being accepted for another.",
                "ServiceAccount tokens are signed with a key pair (`sa.key`, `sa.pub`), not with a CA.",
                "Whoever holds a CA's private key can issue any identity that CA is trusted for: guard the CA"
              ]
            },
            {
              "type": "p",
              "text": "keys above everything else, and rotate certificates before they expire."
            }
          ]
        },
        {
          "heading": "Connectivity and service mesh",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Need",
                "Mechanism",
                "What it does not do"
              ],
              "rows": [
                [
                  "Limit who may connect",
                  "NetworkPolicy (network plugin enforces it)",
                  "encrypt, authenticate workloads"
                ],
                [
                  "TLS for clients from outside",
                  "Ingress or Gateway with a TLS Secret",
                  "encrypt the hop to the Pods"
                ],
                [
                  "Encrypt and authenticate service to service",
                  "mTLS in a service mesh",
                  "replace authorization in the application"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "**Ingress TLS** ends at the ingress controller: port 443, certificate from a Secret with `tls.crt`"
              ]
            },
            {
              "type": "p",
              "text": "and `tls.key`, plain text from there to the Service and its Pods."
            },
            {
              "type": "ul",
              "items": [
                "A **service mesh** puts proxies into the data path. Its control plane issues each workload an"
              ]
            },
            {
              "type": "p",
              "text": "X.509 certificate carrying its identity; the proxies perform mutual TLS, so both ends are authenticated and the traffic is encrypted, without changes to application code. On top of the identities the mesh can enforce which service may call which."
            },
            {
              "type": "ul",
              "items": [
                "Keep the API server, kubelet API and etcd off the internet, and filter access from Pods to the"
              ]
            },
            {
              "type": "p",
              "text": "cloud metadata API."
            }
          ]
        },
        {
          "heading": "Common confusions",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**Signing and scanning**: a signature says who vouches for an image; a scan says what is known to"
              ]
            },
            {
              "type": "p",
              "text": "be wrong inside it. A signed image can be vulnerable, a clean one can be unsigned."
            },
            {
              "type": "ul",
              "items": [
                "**Mutating and validating**: order matters, mutating first. Validation sees the final object.",
                "**Admission and authorization**: RBAC decides whether a subject may perform a verb on a resource;"
              ]
            },
            {
              "type": "p",
              "text": "admission judges the content of the object. Only RBAC covers reads."
            },
            {
              "type": "ul",
              "items": [
                "**TLS and mTLS**: with TLS only the server proves its identity; with mutual TLS the client"
              ]
            },
            {
              "type": "p",
              "text": "presents a certificate too."
            },
            {
              "type": "ul",
              "items": [
                "**NetworkPolicy and mesh policy**: IP and port level against identity level. They complement each"
              ]
            },
            {
              "type": "p",
              "text": "other."
            },
            {
              "type": "ul",
              "items": [
                "**Audit log and `audit` mode**: Pod Security's `audit` mode writes an annotation into the audit log; it is"
              ]
            },
            {
              "type": "p",
              "text": "not the audit log itself and it blocks nothing."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "id": "admission-control-and-read-requests",
          "title": "A webhook meant to stop reading Secrets",
          "difficulty": "medium",
          "stem": "A security team registers a validating admission webhook for all operations on `secrets`. It is\nsupposed to reject `kubectl get secret` for users outside one group. Creating and deleting Secrets\nreaches the webhook, but for `kubectl get secret` it is never called.\n\nWhy?",
          "options": [
            {
              "text": "The API server exempts Secrets from webhooks so that their data does not leave it",
              "correct": false,
              "explain": "Secrets are not exempt: webhooks registered for them receive the full object on create and update, which is why control over webhook configurations is itself a sensitive permission."
            },
            {
              "text": "Validating webhooks are called only for objects that a mutating webhook has changed",
              "correct": false,
              "explain": "The validating phase runs after the mutating phase for every admitted request, whether or not anything was mutated."
            },
            {
              "text": "The webhook needs `failurePolicy` set to `Fail` before read requests are sent to it",
              "correct": false,
              "explain": "`failurePolicy` decides what happens when the webhook cannot be reached or returns an error. It does not change which requests are sent."
            },
            {
              "text": "Read requests are not subject to admission control, so no admission plugin sees them",
              "correct": true,
              "explain": ""
            }
          ],
          "explanation": "Admission controllers intercept requests after authentication and authorization and before the object is persisted. They apply to requests that create, modify or delete objects, and to custom verbs such as connecting to a Pod; **get**, **list** and **watch** bypass the admission layer entirely. Who may read Secrets is a question for authorization, that is RBAC."
        },
        {
          "id": "front-proxy-certificate-authority",
          "title": "The three CAs of a kubeadm cluster",
          "difficulty": "hard",
          "stem": "The directory `/etc/kubernetes/pki` of a kubeadm control plane node contains three certificate\nauthorities: `ca.crt`, `etcd/ca.crt` and `front-proxy-ca.crt`.\n\nWhat is the CA in `front-proxy-ca.crt` used for?",
          "options": [
            {
              "text": "Verifying the client certificate the API server presents to extension API servers",
              "correct": true,
              "explain": ""
            },
            {
              "text": "Signing the client certificates that kube-proxy on each node presents to the API server",
              "correct": false,
              "explain": "Components that are clients of the API server, such as kube-proxy, kubelets, the scheduler and the controller manager, use certificates from the general Kubernetes CA in `ca.crt`."
            },
            {
              "text": "Signing the serving certificates of Ingress controllers that proxy external traffic",
              "correct": false,
              "explain": "Certificates for Ingress hosts come from TLS Secrets that users provide. The cluster's own PKI is not involved in them."
            },
            {
              "text": "Verifying the ServiceAccount tokens that Pods present to the API server",
              "correct": false,
              "explain": "ServiceAccount tokens are signed and verified with a separate key pair, `sa.key` and `sa.pub`, which is not a certificate authority."
            }
          ],
          "explanation": "A cluster needs a general Kubernetes CA, a CA for all etcd-related functions and a CA for the front proxy. The front proxy is the API server acting as a proxy in the aggregation layer: it forwards requests to extension API servers and authenticates to them with its proxy client certificate, which must be signed by this CA and not by the general one. Keeping the CAs apart keeps a certificate issued for one purpose from being accepted for another."
        },
        {
          "id": "image-signature-verification-at-admission",
          "title": "Enforcing signed images in a cluster",
          "difficulty": "medium",
          "stem": "A pipeline signs every release image with Cosign and pushes it to the team's registry. The cluster\nmust refuse any Pod whose image does not carry a valid signature from the pipeline's identity.\n\nWhat has to be added to the cluster to enforce this?",
          "options": [
            {
              "text": "An `imagePullSecrets` entry that holds the public key of the pipeline's identity",
              "correct": false,
              "explain": "Pull secrets hold the credentials with which images are pulled from a private registry. They decide who may pull and are never used to verify a signature."
            },
            {
              "text": "An admission controller that verifies each image's signature against a policy",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The `imagePullPolicy` `Always`, so that the kubelet checks the signature at every pull",
              "correct": false,
              "explain": "The pull policy only decides when the kubelet asks the container runtime to pull. `Always` resolves the image name again at every container start; it does not look at signatures."
            },
            {
              "text": "Pod Security admission at the `restricted` level, which rejects unsigned images",
              "correct": false,
              "explain": "The Pod Security Standards restrict fields of the Pod spec such as privileges, capabilities and volume types. Where an image comes from and who signed it is not part of any profile."
            }
          ],
          "explanation": "Signing by itself enforces nothing: somebody has to verify the signature before the image runs, and in Kubernetes that place is admission. Sigstore's policy-controller is an admission controller that enforces policy based on supply chain metadata from Cosign and validates signatures on container images; a policy engine such as Kyverno can do the same with rules that check the image signature against a public key, a certificate or a keyless identity. The Kubernetes documentation describes this as enforcing a measure of the Distribute phase at Deploy time: verifying the cryptographic identity of container image artifacts."
        },
        {
          "id": "ingress-tls-termination",
          "title": "How far TLS on an Ingress reaches",
          "difficulty": "medium",
          "stem": "An Ingress lists a host under `spec.tls` with a Secret holding a certificate and key. Nothing else\nabout TLS is configured in the cluster. An auditor asks which part of the path from a browser to\nthe application Pod is encrypted.\n\nWhat is the correct answer?",
          "options": [
            {
              "text": "The whole path, because the controller reuses the certificate towards the Pods",
              "correct": false,
              "explain": "The Secret is used to serve TLS to clients. Encrypting the hop to the backends is not part of the Ingress resource and needs controller-specific configuration or a service mesh."
            },
            {
              "text": "The path from the browser to the ingress controller; behind it traffic is plain text",
              "correct": true,
              "explain": ""
            },
            {
              "text": "The path from the ingress controller to the Pod; the browser side stays plain HTTP",
              "correct": false,
              "explain": "It is the other way round: the certificate in `spec.tls` is the one presented to clients on port 443."
            },
            {
              "text": "The whole path, because the controller passes the TLS connection through to the Pod",
              "correct": false,
              "explain": "Passthrough would require the Pod to hold the certificate. The Ingress resource assumes that TLS ends at the ingress point."
            }
          ],
          "explanation": "The Ingress resource supports a single TLS port, 443, and assumes TLS termination at the ingress point: the controller decrypts the request using the `tls.crt` and `tls.key` of the Secret, and traffic to the Service and its Pods is in plain text. Where encryption is required all the way to the workload, something else has to provide it, for example mutual TLS in a service mesh."
        }
      ],
      "localLabs": []
    },
    {
      "id": "cka/cluster-architecture",
      "track": "CKA",
      "trackId": "cka",
      "slug": "cluster-architecture",
      "title": "Cluster Architecture, Installation & Configuration",
      "weight": 25,
      "objective": "RBAC, kubeadm, etcd, certificates, Helm, Kustomize, CRDs and operators.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**25% of the exam.** RBAC, kubeadm lifecycle, etcd, certificates, Helm, Kustomize and CRDs."
            }
          ]
        },
        {
          "heading": "Know where everything lives (kubeadm cluster)",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "What",
                "Where"
              ],
              "rows": [
                [
                  "Static Pod manifests (apiserver, etcd, scheduler, controller-manager)",
                  "`/etc/kubernetes/manifests/`"
                ],
                [
                  "Certificates and keys",
                  "`/etc/kubernetes/pki/` (etcd: `/etc/kubernetes/pki/etcd/`)"
                ],
                [
                  "Admin kubeconfig",
                  "`/etc/kubernetes/admin.conf`"
                ],
                [
                  "Kubelet config and flags",
                  "`/var/lib/kubelet/config.yaml`, `/var/lib/kubelet/kubeadm-flags.env`"
                ],
                [
                  "Kubelet service",
                  "`systemctl status kubelet`, `journalctl -u kubelet`"
                ],
                [
                  "CNI config",
                  "`/etc/cni/net.d/`"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Almost every \"find out how the cluster is configured\" task is answered by reading these files."
            }
          ]
        },
        {
          "heading": "RBAC",
          "blocks": [
            {
              "type": "p",
              "text": "Four objects, two scopes. Create them imperatively and **always verify with `auth can-i`**."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k -n ns create serviceaccount app\nk -n ns create role app --verb=get,list --resource=pods,deployments.apps\nk -n ns create rolebinding app --role=app --serviceaccount=ns:app\nk -n ns auth can-i list pods --as system:serviceaccount:ns:app"
            },
            {
              "type": "ul",
              "items": [
                "`Role` + `RoleBinding` → one Namespace. `ClusterRole` + `ClusterRoleBinding` → everywhere.",
                "`ClusterRole` + `RoleBinding` → reusable rules, limited to the binding's Namespace.",
                "RBAC is additive only. There is no \"deny\"."
              ]
            }
          ]
        },
        {
          "heading": "kubeadm: upgrade and join",
          "blocks": [
            {
              "type": "p",
              "text": "Upgrade order is fixed: **control plane first, then workers; kubeadm first, then kubelet.**"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "# control plane\napt-get install -y kubeadm=1.xx.y-*          # 1. new kubeadm\nkubeadm upgrade plan && kubeadm upgrade apply v1.xx.y\nk drain <node> --ignore-daemonsets            # 2. drain\napt-get install -y kubelet=1.xx.y-* kubectl=1.xx.y-*\nsystemctl daemon-reload && systemctl restart kubelet\nk uncordon <node>\n# worker: same, but `kubeadm upgrade node` instead of plan/apply"
            },
            {
              "type": "p",
              "text": "Join a node: on the control plane `kubeadm token create --print-join-command`, run the output on the new node."
            }
          ]
        },
        {
          "heading": "etcd backup and restore",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "export ETCDCTL_API=3\netcdctl snapshot save /tmp/snap.db \\\n  --endpoints=https://127.0.0.1:2379 \\\n  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\\n  --cert=/etc/kubernetes/pki/etcd/server.crt \\\n  --key=/etc/kubernetes/pki/etcd/server.key"
            },
            {
              "type": "p",
              "text": "You do not need to memorise the flags: they are all in `/etc/kubernetes/manifests/etcd.yaml`. Restore writes a **new data directory**; then point the etcd static Pod's `hostPath` volume at it:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "etcdutl snapshot restore /tmp/snap.db --data-dir /var/lib/etcd-restore\nvim /etc/kubernetes/manifests/etcd.yaml     # hostPath path: /var/lib/etcd-restore"
            }
          ]
        },
        {
          "heading": "Certificates",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "kubeadm certs check-expiration\nkubeadm certs renew apiserver\nopenssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -text | grep -A2 Validity"
            }
          ]
        },
        {
          "heading": "Helm, Kustomize, CRDs",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "helm repo add <name> <url> && helm repo update\nhelm -n ns install rel repo/chart --set key=value        # or -f values.yaml\nhelm -n ns upgrade rel repo/chart --reuse-values --set replicas=3\nhelm -n ns ls -a ; helm -n ns rollback rel 1 ; helm show values repo/chart\n\nk kustomize overlays/prod            # render\nk apply -k overlays/prod             # render and apply\n\nk get crd ; k explain <kind>.spec    # explain works for CRDs too"
            },
            {
              "type": "p",
              "text": "Operators need RBAC for the resources they manage — when an operator Pod logs `forbidden`, extend its Role/ClusterRole."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`k config get-contexts -o name`, `k config view --raw` — kubeconfig questions are free points.",
                "For \"write the command into a file\" tasks, write the command — not its output.",
                "Static Pod names always end with the node name: `kube-apiserver-<node>`."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Safely restoring an etcd snapshot with kubeadm",
          "difficulty": "medium",
          "stem": "When restoring an etcd snapshot taken with `etcdctl snapshot save`, what must you update after running `etcdctl snapshot restore --data-dir /var/lib/etcd-restored`?",
          "options": [
            {
              "text": "Only restart kube-proxy",
              "correct": false,
              "explain": "kube-proxy does not mount the etcd data directory."
            },
            {
              "text": "Point the static Pod manifest `/etc/kubernetes/manifests/etcd.yaml` hostPath volume to the new data directory",
              "correct": true,
              "explain": "kubelet watches /etc/kubernetes/manifests and restarts etcd against the restored data directory."
            },
            {
              "text": "Delete all ClusterRoles first",
              "correct": false,
              "explain": "RBAC lives inside etcd and is restored from the snapshot."
            },
            {
              "text": "Run `kubeadm init --force`",
              "correct": false,
              "explain": "Re-initializing creates a new cluster rather than restoring the snapshot."
            }
          ],
          "explanation": "Always restore into a fresh `--data-dir` and update the etcd static Pod manifest volume path so kubelet cleanly restarts etcd on the restored state."
        }
      ],
      "localLabs": [
        {
          "slug": "certificate-expiry",
          "title": "When does the API server certificate expire?",
          "difficulty": "easy",
          "minutes": 5
        },
        {
          "slug": "cluster-facts",
          "title": "Collect cluster configuration facts",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "crd-operator-rbac",
          "title": "Custom resources and operator permissions",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "etcd-snapshot",
          "title": "Back up etcd",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "helm-release-lifecycle",
          "title": "Manage Helm releases",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "kubeadm-join-token",
          "title": "Prepare a node join",
          "difficulty": "easy",
          "minutes": 5
        }
      ]
    },
    {
      "id": "cka/services-networking",
      "track": "CKA",
      "trackId": "cka",
      "slug": "services-networking",
      "title": "Services & Networking",
      "weight": 20,
      "objective": "Services, DNS, NetworkPolicies, Ingress and the Gateway API.",
      "featured": false,
      "diagram": {
        "title": "Ingress, Service & Pod Traffic Path",
        "kind": "networking",
        "steps": [
          {
            "node": "ingress",
            "label": "1. Edge Ingress / TLS",
            "detail": "Ingress controller (e.g. Traefik/NGINX) terminates TLS, matches exact Host/Path rules, and rejects unknown hosts."
          },
          {
            "node": "service",
            "label": "2. ClusterIP Service",
            "detail": "CoreDNS resolves svc.namespace.svc.cluster.local; kube-proxy/eBPF load-balances across Ready EndpointSlices only."
          },
          {
            "node": "netpol",
            "label": "3. NetworkPolicy Gate",
            "detail": "CNI enforces default-deny ingress/egress policies, allowing only explicit namespace and podSelector peers."
          },
          {
            "node": "pod",
            "label": "4. Target Container",
            "detail": "Traffic reaches the Pod IP only while readinessProbe succeeds; failing probes remove the EndpointSlice without killing active requests abruptly."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Services, DNS, NetworkPolicies, Ingress and the Gateway API."
            }
          ]
        },
        {
          "heading": "Services",
          "blocks": [
            {
              "type": "p",
              "text": "A Service is a stable virtual IP + DNS name in front of Pods selected **by label**."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k expose deploy web --name web --port 80 --target-port 8080            # ClusterIP\nk expose deploy web --name web-np --type NodePort --port 80\nk create service clusterip web --tcp=80:8080 $do"
            },
            {
              "type": "table",
              "headers": [
                "Type",
                "Reachable from",
                "Note"
              ],
              "rows": [
                [
                  "`ClusterIP`",
                  "inside the cluster",
                  "default"
                ],
                [
                  "`NodePort`",
                  "`<any node IP>:30000-32767`",
                  "builds on ClusterIP"
                ],
                [
                  "`LoadBalancer`",
                  "external LB",
                  "builds on NodePort"
                ],
                [
                  "Headless (`clusterIP: None`)",
                  "DNS returns Pod IPs",
                  "used by StatefulSets"
                ]
              ]
            },
            {
              "type": "p",
              "text": "`port` is what clients use, `targetPort` is the container port. No endpoints = selector mismatch."
            }
          ]
        },
        {
          "heading": "DNS",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "<service>.<namespace>.svc.cluster.local\n<pod-name>.<headless-service>.<namespace>.svc.cluster.local   # StatefulSet Pods"
            },
            {
              "type": "p",
              "text": "Inside the same Namespace the short name works; across Namespaces use `<service>.<namespace>`. CoreDNS runs in `kube-system`, configured by ConfigMap `coredns` (the *Corefile*). After editing it: `k -n kube-system rollout restart deploy coredns`."
            }
          ]
        },
        {
          "heading": "NetworkPolicy — the three rules",
          "blocks": [
            {
              "type": "p",
              "text": "1. Without any policy, **everything is allowed**. 2. As soon as a policy selects a Pod for a direction (Ingress/Egress), that direction becomes **deny-all except what is listed**. 3. Policies are additive. There are no deny rules."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: db-access, namespace: shop}\nspec:\n  podSelector: {matchLabels: {app: db}}       # who is protected\n  policyTypes: [Ingress, Egress]\n  ingress:\n    - from:\n        - podSelector: {matchLabels: {app: api}}          # same Namespace\n        - namespaceSelector:                               # OR any Pod in Namespace \"ops\"\n            matchLabels: {kubernetes.io/metadata.name: ops}\n      ports: [{protocol: TCP, port: 5432}]\n  egress:\n    - ports: [{protocol: UDP, port: 53}, {protocol: TCP, port: 53}]   # keep DNS working"
            },
            {
              "type": "p",
              "text": "The classic trap: two list items under `from` are **OR**; `podSelector` and `namespaceSelector` in the **same** item are **AND**. Count the dashes."
            },
            {
              "type": "p",
              "text": "Restricting egress without allowing port 53 breaks name resolution — every time."
            }
          ]
        },
        {
          "heading": "Ingress and Gateway API",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k create ingress shop --class=nginx --rule=\"shop.example.com/api*=api:8080\" $do"
            },
            {
              "type": "p",
              "text": "Ingress = one object. Gateway API splits responsibilities:"
            },
            {
              "type": "ul",
              "items": [
                "`GatewayClass` — which controller (cluster admin)",
                "`Gateway` — listeners: ports, hostnames, TLS (platform team)",
                "`HTTPRoute` — routing rules, attached via `parentRefs` (app team)"
              ]
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata: {name: shop, namespace: shop}\nspec:\n  parentRefs: [{name: main, namespace: gateway}]\n  hostnames: [shop.example.com]\n  rules:\n    - matches: [{path: {type: PathPrefix, value: /api}}]\n      backendRefs: [{name: api, port: 8080}]"
            },
            {
              "type": "p",
              "text": "Migrating an Ingress means: host → `hostnames`, path → `matches`, backend → `backendRefs`."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Test connectivity with a throwaway Pod carrying the right labels:"
              ]
            },
            {
              "type": "p",
              "text": "`k -n shop run t --rm -i --restart=Never --labels app=api --image=busybox:1.36 -- nc -zv -w 2 db 5432`"
            },
            {
              "type": "ul",
              "items": [
                "`k explain networkpolicy.spec.ingress.from` is faster than searching the docs."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Service selector mismatch diagnosis",
          "difficulty": "easy",
          "stem": "A ClusterIP Service exists, but traffic to it times out and `kubectl get endpointslices -l kubernetes.io/service-name=web` shows zero addresses. What is the first thing to verify?",
          "options": [
            {
              "text": "Whether CoreDNS is using TCP port 443",
              "correct": false,
              "explain": "DNS does not populate EndpointSlices."
            },
            {
              "text": "Whether the Service selector matches the labels on Ready Pods in the same namespace",
              "correct": true,
              "explain": "EndpointSlices only include Ready Pods whose labels match the Service selector."
            },
            {
              "text": "Whether the Ingress uses HTTP/2",
              "correct": false,
              "explain": "Ingress routes to Services, which still need backing endpoints."
            },
            {
              "text": "Whether kube-scheduler is running on worker nodes",
              "correct": false,
              "explain": "kube-scheduler runs on control-plane nodes."
            }
          ],
          "explanation": "An empty EndpointSlice almost always means either a label selector typo or Pods failing their readinessProbe."
        }
      ],
      "localLabs": [
        {
          "slug": "coredns-custom-host",
          "title": "Add a custom DNS record to CoreDNS",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "gateway-httproute-migration",
          "title": "Migrate an Ingress to the Gateway API",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "headless-service-dns",
          "title": "Stable DNS names for a StatefulSet",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "ingress-path-routing",
          "title": "Route traffic with an Ingress",
          "difficulty": "medium",
          "minutes": 6
        },
        {
          "slug": "networkpolicy-database-access",
          "title": "Restrict access to a database",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "service-clusterip-nodeport",
          "title": "Expose a Deployment",
          "difficulty": "easy",
          "minutes": 5
        }
      ]
    },
    {
      "id": "cka/storage",
      "track": "CKA",
      "trackId": "cka",
      "slug": "storage",
      "title": "Storage",
      "weight": 10,
      "objective": "Volumes, PersistentVolumes, claims, StorageClasses and dynamic provisioning.",
      "featured": false,
      "diagram": {
        "title": "Dynamic Persistent Volume Binding",
        "kind": "storage",
        "steps": [
          {
            "node": "sc",
            "label": "1. StorageClass Policy",
            "detail": "StorageClass defines provisioner, reclaimPolicy (Delete/Retain), and WaitForFirstConsumer volumeBindingMode."
          },
          {
            "node": "pvc",
            "label": "2. PVC Request",
            "detail": "PersistentVolumeClaim requests capacity and access mode (ReadWriteOnce = single node, ReadWriteMany = multi-node)."
          },
          {
            "node": "pv",
            "label": "3. Provision & Bind",
            "detail": "CSI driver provisions backing storage in the Pod's scheduled topology zone and binds PV 1:1 to the PVC."
          },
          {
            "node": "mount",
            "label": "4. Node Mount",
            "detail": "Kubelet attaches and mounts the volume into the container path with fsGroup permissions while preserving data across Pod restarts."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**10% of the exam.** Small domain, very predictable tasks."
            }
          ]
        },
        {
          "heading": "The chain",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "StorageClass ──provisions──▶ PersistentVolume ◀──binds── PersistentVolumeClaim ◀──uses── Pod\n (cluster)                    (cluster)                    (namespaced)"
            },
            {
              "type": "ul",
              "items": [
                "**Static provisioning:** an admin creates the PV, the claim binds to it.",
                "**Dynamic provisioning:** the claim names a StorageClass, the provisioner creates the PV."
              ]
            },
            {
              "type": "p",
              "text": "There are no imperative commands for PV/PVC — copy the YAML from the docs (*Configure a Pod to Use a PersistentVolume for Storage*)."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: v1\nkind: PersistentVolumeClaim\nmetadata: {name: data, namespace: app}\nspec:\n  storageClassName: \"\"            # \"\" = static, omit = default class, name = that class\n  accessModes: [ReadWriteOnce]\n  resources: {requests: {storage: 2Gi}}"
            }
          ]
        },
        {
          "heading": "When does a claim bind?",
          "blocks": [
            {
              "type": "p",
              "text": "All of these must match between PVC and PV:"
            },
            {
              "type": "ul",
              "items": [
                "`storageClassName` (the usual culprit)",
                "`accessModes` (the PV must offer the requested mode)",
                "capacity (PV ≥ request)",
                "optional `selector` / `volumeName`"
              ]
            },
            {
              "type": "p",
              "text": "A `Pending` claim explains itself: `k describe pvc <name>`."
            },
            {
              "type": "p",
              "text": "**Trap:** if the cluster has a default StorageClass, a claim *without* `storageClassName` gets a dynamically provisioned volume instead of your hand-made PV. Use `storageClassName: \"\"`."
            }
          ]
        },
        {
          "heading": "StorageClass fields worth knowing",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Field",
                "Values",
                "Effect"
              ],
              "rows": [
                [
                  "`reclaimPolicy`",
                  "`Delete` (default), `Retain`",
                  "what happens to the PV when the claim is deleted"
                ],
                [
                  "`volumeBindingMode`",
                  "`Immediate`, `WaitForFirstConsumer`",
                  "bind now, or when a Pod is scheduled"
                ],
                [
                  "`allowVolumeExpansion`",
                  "`true` / `false`",
                  "may claims be resized"
                ]
              ]
            },
            {
              "type": "p",
              "text": "With `WaitForFirstConsumer` a claim staying `Pending` until a Pod uses it is **normal**, not an error."
            },
            {
              "type": "p",
              "text": "The default class is marked by annotation `storageclass.kubernetes.io/is-default-class: \"true\"`."
            }
          ]
        },
        {
          "heading": "Access modes",
          "blocks": [
            {
              "type": "p",
              "text": "`ReadWriteOnce` (one node), `ReadOnlyMany`, `ReadWriteMany`, `ReadWriteOncePod` (one Pod)."
            }
          ]
        },
        {
          "heading": "Using a claim in a Pod",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  volumes:\n    - name: data\n      persistentVolumeClaim: {claimName: data}\n  containers:\n    - name: app\n      image: nginx:1.27-alpine\n      volumeMounts:\n        - {name: data, mountPath: /var/www}"
            }
          ]
        },
        {
          "heading": "Ephemeral volumes",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`emptyDir` — lives as long as the Pod; the standard way to **share files between containers** of one Pod.",
                "`configMap`, `secret`, `projected` — configuration as files.",
                "`hostPath` — a directory of the node; avoid outside of exercises."
              ]
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`k get pv,pvc -A` first: STATUS and CLAIM columns show the whole binding picture.",
                "To resize: edit the **claim's** `spec.resources.requests.storage` (the class must allow expansion).",
                "A PV in `Released` state keeps its old `claimRef` and will not bind again until that is removed."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "WaitForFirstConsumer volume binding",
          "difficulty": "medium",
          "stem": "A newly created PVC stays in `Pending` state even though its StorageClass is valid and has capacity. The StorageClass sets `volumeBindingMode: WaitForFirstConsumer`. Why is it Pending?",
          "options": [
            {
              "text": "The CSI driver crashed",
              "correct": false,
              "explain": "WaitForFirstConsumer intentionally delays binding until a Pod uses the PVC."
            },
            {
              "text": "No Pod referencing the PVC has been scheduled yet",
              "correct": true,
              "explain": "Delaying binding ensures the volume is provisioned in the same topology zone where the Pod lands."
            },
            {
              "text": "ReadWriteOnce cannot be dynamically provisioned",
              "correct": false,
              "explain": "ReadWriteOnce is the most common dynamically provisioned mode."
            },
            {
              "text": "The PVC needs a manual PV with matching UID",
              "correct": false,
              "explain": "Dynamic provisioning creates the PV automatically once a Pod claims it."
            }
          ],
          "explanation": "WaitForFirstConsumer avoids cross-zone scheduling deadlocks by waiting until kube-scheduler picks a node for the consuming Pod."
        }
      ],
      "localLabs": [
        {
          "slug": "pv-released-reuse",
          "title": "Reuse a Released volume",
          "difficulty": "hard",
          "minutes": 8
        },
        {
          "slug": "pvc-pending-mismatch",
          "title": "Claim does not bind",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "storage-pv-pvc-pod",
          "title": "PersistentVolume, claim and Pod",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "storageclass-dynamic-provisioning",
          "title": "StorageClass and dynamic provisioning",
          "difficulty": "medium",
          "minutes": 8
        }
      ]
    },
    {
      "id": "cka/troubleshooting",
      "track": "CKA",
      "trackId": "cka",
      "slug": "troubleshooting",
      "title": "Troubleshooting",
      "weight": 30,
      "objective": "Find out why clusters, nodes, workloads and networking are broken, and fix them.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**30% of the exam.** The largest domain — and the one where a fixed routine beats knowledge."
            }
          ]
        },
        {
          "heading": "The 20% that solves 80%",
          "blocks": [
            {
              "type": "p",
              "text": "Always walk the same path, from the outside in. Do not guess; let the cluster tell you."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k get nodes                               # is the cluster itself healthy?\nk -n <ns> get deploy,pod,svc,endpointslices\nk -n <ns> describe pod <pod>              # read the Events at the bottom\nk -n <ns> logs <pod> [-c container] [--previous]\nk get events -A --sort-by=.lastTimestamp | tail -20"
            }
          ]
        },
        {
          "heading": "Pod status tells you where to look",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Status",
                "Meaning",
                "Look at"
              ],
              "rows": [
                [
                  "`Pending`",
                  "not scheduled",
                  "`describe pod` → resources, taints, nodeSelector, unbound PVC"
                ],
                [
                  "`ImagePullBackOff`",
                  "image cannot be pulled",
                  "image name/tag, registry, pull secret"
                ],
                [
                  "`CrashLoopBackOff`",
                  "container starts, then exits",
                  "`logs --previous`, command/args, config, probes"
                ],
                [
                  "`CreateContainerConfigError`",
                  "missing ConfigMap/Secret/key",
                  "`describe pod`"
                ],
                [
                  "`Running` but not Ready",
                  "readiness probe fails",
                  "probe path/port, the app itself"
                ],
                [
                  "`Terminating` forever",
                  "finalizer or dead node",
                  "`k get pod -o yaml`, node state"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Service does not answer",
          "blocks": [
            {
              "type": "p",
              "text": "1. `k get endpointslices -l kubernetes.io/service-name=<svc>` — **no endpoints** means the selector does not match Pod labels, or the Pods are not Ready. 2. Endpoints exist but no answer → wrong `targetPort`, or a NetworkPolicy blocks the traffic. 3. Name does not resolve → CoreDNS (`k -n kube-system get pod -l k8s-app=kube-dns`, then its logs and ConfigMap)."
            },
            {
              "type": "p",
              "text": "Test from inside the cluster, never from your laptop's point of view:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k run tmp --rm -i --restart=Never --image=busybox:1.36 -- wget -qO- -T 3 <svc>.<ns>\nk run tmp --rm -i --restart=Never --image=busybox:1.36 -- nslookup <svc>.<ns>"
            }
          ]
        },
        {
          "heading": "Node is NotReady",
          "blocks": [
            {
              "type": "p",
              "text": "The kubelet is a **systemd service**, not a Pod. On the node:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "ssh <node>; sudo -i\nsystemctl status kubelet\njournalctl -u kubelet --no-pager | tail -30"
            },
            {
              "type": "p",
              "text": "`systemctl cat kubelet` prints the unit **and** its drop-in files with their paths. Typical causes: service stopped/disabled, wrong path or flag in the drop-in `10-kubeadm.conf` or in `/var/lib/kubelet/kubeadm-flags.env`, broken `/var/lib/kubelet/config.yaml`, container runtime down (`systemctl status containerd`). After changing a unit file: `systemctl daemon-reload && systemctl restart kubelet`."
            }
          ]
        },
        {
          "heading": "Control plane component is down",
          "blocks": [
            {
              "type": "p",
              "text": "API server, scheduler, controller-manager and etcd are **static Pods** — the kubelet runs whatever it finds in `/etc/kubernetes/manifests/`. If `kubectl` itself stops working, go below it:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "crictl ps -a | grep kube-apiserver        # is the container there? restarting?\ncrictl logs <container-id>\nls /var/log/pods/ /var/log/containers/\njournalctl -u kubelet | grep -i apiserver # YAML errors in the manifest show up here"
            },
            {
              "type": "p",
              "text": "Symptoms map to components: Pods stay `Pending` with no events → **scheduler**. Deployments create no Pods → **controller-manager**. Nothing works → **apiserver** or **etcd**."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Read the **whole** error line. Kubernetes error messages are usually exact.",
                "Before editing a static Pod manifest, copy it away: `cp /etc/kubernetes/manifests/x.yaml /root/x.yaml.bak`"
              ]
            },
            {
              "type": "p",
              "text": "(not inside the manifests directory — the kubelet would run the copy)."
            },
            {
              "type": "ul",
              "items": [
                "After a fix, wait and verify. The kubelet needs up to a minute to restart a static Pod.",
                "Fix in place (`edit`, `set image`, `patch`). Recreate only if the task allows it."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Static Pod control-plane recovery",
          "difficulty": "medium",
          "stem": "After editing `/etc/kubernetes/manifests/kube-apiserver.yaml`, `kubectl` returns `connection refused`. How do you inspect the failing apiserver container when the API server itself is down?",
          "options": [
            {
              "text": "Run `kubectl logs -n kube-system kube-apiserver`",
              "correct": false,
              "explain": "kubectl talks to kube-apiserver, which is currently down."
            },
            {
              "text": "Inspect the container runtime directly on the control-plane node with `crictl ps -a` and `crictl logs` (or `/var/log/pods`)",
              "correct": true,
              "explain": "crictl and pod log files talk directly to containerd/disk without needing kube-apiserver."
            },
            {
              "text": "Scale the kube-apiserver Deployment to 2",
              "correct": false,
              "explain": "In kubeadm clusters, kube-apiserver is a kubelet-managed static Pod, not a Deployment."
            },
            {
              "text": "Flush iptables on every worker node",
              "correct": false,
              "explain": "Static Pod syntax errors live in the manifest on the control-plane node."
            }
          ],
          "explanation": "When kube-apiserver is unreachable, drop to the control-plane node and use `crictl ps -a`, `crictl logs`, and `journalctl -u kubelet` to pinpoint the broken flag or mount."
        }
      ],
      "localLabs": [
        {
          "slug": "controller-manager-down",
          "title": "Deployments create no Pods",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "crashing-api-config",
          "title": "Deployment never becomes ready",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "dns-resolution-broken",
          "title": "Service names no longer resolve",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "failing-container-logs",
          "title": "Find the failing container",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "fix-broken-rollout",
          "title": "Application is unreachable",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "networkpolicy-blocks-frontend",
          "title": "Frontend cannot reach the backend",
          "difficulty": "medium",
          "minutes": 8
        }
      ]
    },
    {
      "id": "cka/workloads-scheduling",
      "track": "CKA",
      "trackId": "cka",
      "slug": "workloads-scheduling",
      "title": "Workloads & Scheduling",
      "weight": 15,
      "objective": "Deployments, rollouts, autoscaling, ConfigMaps, Secrets and how the scheduler places Pods.",
      "featured": true,
      "diagram": {
        "title": "Kubernetes Pod Scheduling Pipeline",
        "kind": "scheduling",
        "steps": [
          {
            "node": "kubectl",
            "label": "1. Apply Manifest",
            "detail": "Deployment spec declares desired replicas, CPU/memory requests, nodeSelector, tolerations, and topologySpreadConstraints."
          },
          {
            "node": "apiserver",
            "label": "2. Validate & Persist",
            "detail": "kube-apiserver authenticates, runs admission webhooks (PodSecurity, LimitRange), and writes an unbound Pod (spec.nodeName empty) to etcd."
          },
          {
            "node": "filter",
            "label": "3. Scheduler Filter",
            "detail": "kube-scheduler eliminates infeasible nodes: insufficient CPU/memory requests, unmatched nodeSelector/affinity, or untolerated NoSchedule taints."
          },
          {
            "node": "score",
            "label": "4. Scheduler Score",
            "detail": "Surviving nodes are ranked by resource balance, pod anti-affinity, and topologySpreadConstraints (maxSkew: 1); highest score wins."
          },
          {
            "node": "kubelet",
            "label": "5. Bind & Start",
            "detail": "Scheduler writes Pod.spec.nodeName via Binding API. Target kubelet pulls the image, starts containers, enforces cgroup limits, and runs readiness/liveness probes."
          },
          {
            "node": "hpa",
            "label": "6. Observe & Autoscale",
            "detail": "metrics-server feeds utilization vs. requests to HPA, which adjusts Deployment replicas; QoS (Guaranteed > Burstable > BestEffort) governs eviction under pressure."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**15% of the exam.** Deployments and their rollouts, configuration, autoscaling, and how Pods land on nodes."
            }
          ]
        },
        {
          "heading": "Generate, do not type",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "export do=\"--dry-run=client -o yaml\"\nk create deploy web --image=nginx:1.27-alpine --replicas=3 $do > web.yaml\nk run tmp --image=busybox:1.36 $do --command -- sleep 1d > pod.yaml\nk create cm app --from-literal=MODE=prod --from-file=app.conf\nk create secret generic db --from-literal=password=s3cret\nk create job once --image=busybox:1.36 -- date\nk create cronjob tick --image=busybox:1.36 --schedule=\"*/5 * * * *\" -- date"
            },
            {
              "type": "p",
              "text": "There is no generator for DaemonSets: generate a Deployment, change `kind`, remove `replicas` and `strategy`."
            }
          ]
        },
        {
          "heading": "Rollouts",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k set image deploy/web nginx=nginx:1.28-alpine\nk rollout status deploy/web\nk rollout history deploy/web\nk rollout undo deploy/web [--to-revision=2]\nk scale deploy/web --replicas=5"
            },
            {
              "type": "p",
              "text": "`maxSurge` / `maxUnavailable` control how fast and how safely a RollingUpdate proceeds."
            }
          ]
        },
        {
          "heading": "Configuration into Pods",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "env:\n  - name: MODE\n    valueFrom: {configMapKeyRef: {name: app, key: MODE}}\nenvFrom:\n  - secretRef: {name: db}\nvolumeMounts:\n  - {name: conf, mountPath: /etc/app, readOnly: true}\nvolumes:\n  - name: conf\n    configMap: {name: app}"
            }
          ]
        },
        {
          "heading": "Requests, limits and QoS",
          "blocks": [
            {
              "type": "p",
              "text": "The scheduler uses **requests**; the kubelet enforces **limits**. QoS decides who is evicted first under node pressure:"
            },
            {
              "type": "table",
              "headers": [
                "QoS class",
                "Condition",
                "Evicted"
              ],
              "rows": [
                [
                  "`BestEffort`",
                  "no requests or limits at all",
                  "first"
                ],
                [
                  "`Burstable`",
                  "anything in between",
                  "second"
                ],
                [
                  "`Guaranteed`",
                  "requests == limits for every container",
                  "last"
                ]
              ]
            }
          ]
        },
        {
          "heading": "Steering the scheduler",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Tool",
                "Says"
              ],
              "rows": [
                [
                  "`nodeName`",
                  "run exactly here (bypasses the scheduler)"
                ],
                [
                  "`nodeSelector` / node affinity",
                  "I want nodes with these labels"
                ],
                [
                  "taints + tolerations",
                  "this node repels Pods unless they tolerate it"
                ],
                [
                  "pod (anti-)affinity",
                  "place me near / away from these Pods (`topologyKey`)"
                ],
                [
                  "`topologySpreadConstraints`",
                  "spread me evenly"
                ]
              ]
            },
            {
              "type": "p",
              "text": "A toleration **allows** a Pod onto a tainted node; it does not attract it. To force a Pod onto control plane nodes you need both: toleration for `node-role.kubernetes.io/control-plane:NoSchedule` **and** a nodeSelector."
            },
            {
              "type": "p",
              "text": "\"One Pod per node, but as a Deployment\" = required pod anti-affinity with `topologyKey: kubernetes.io/hostname` (or a topology spread constraint with `maxSkew: 1` and `whenUnsatisfiable: DoNotSchedule`)."
            }
          ]
        },
        {
          "heading": "Autoscaling",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k autoscale deploy web --min=2 --max=6 --cpu-percent=70\nk top pod --containers ; k top node           # needs metrics-server"
            },
            {
              "type": "p",
              "text": "HPA needs CPU **requests** on the containers — utilisation is a percentage of the request."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`k explain deploy.spec.strategy --recursive | less` when you forget a field name.",
                "Multi-container Pods share network and volumes. Sidecars that should start first and keep running are"
              ]
            },
            {
              "type": "p",
              "text": "`initContainers` with `restartPolicy: Always`."
            },
            {
              "type": "ul",
              "items": [
                "`k get pod -o wide` shows the node; `k get pod --show-labels` shows what selectors can match."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Taints, tolerations, and control-plane placement",
          "difficulty": "medium",
          "stem": "You add a toleration for `node-role.kubernetes.io/control-plane:NoSchedule` to a Pod spec without any nodeSelector or nodeAffinity. Where can kube-scheduler place the Pod?",
          "options": [
            {
              "text": "Guaranteed to run only on control-plane nodes",
              "correct": false,
              "explain": "A toleration allows placement onto a tainted node, but never attracts a Pod to it."
            },
            {
              "text": "On any feasible worker or control-plane node",
              "correct": true,
              "explain": "Tolerations only remove the taint veto; you also need nodeSelector or nodeAffinity to attract the Pod to control-plane nodes."
            },
            {
              "text": "Rejected by the API server because control-plane nodes cannot run Pods",
              "correct": false,
              "explain": "Control-plane nodes run Pods when the taint is tolerated."
            },
            {
              "text": "Bypasses kube-scheduler completely",
              "correct": false,
              "explain": "Only setting spec.nodeName directly bypasses kube-scheduler."
            }
          ],
          "explanation": "Taints repel and tolerations permit; attraction requires nodeSelector or nodeAffinity. During scheduling, kube-scheduler filters by requests, selectors, and taints, then scores surviving nodes."
        },
        {
          "title": "QoS class eviction priority under node memory pressure",
          "difficulty": "easy",
          "stem": "A node enters memory pressure. Which Pod QoS class does kubelet evict LAST?",
          "options": [
            {
              "text": "BestEffort (no requests or limits)",
              "correct": false,
              "explain": "BestEffort Pods are evicted first under node memory pressure."
            },
            {
              "text": "Burstable (requests lower than limits)",
              "correct": false,
              "explain": "Burstable Pods are evicted after BestEffort, before Guaranteed."
            },
            {
              "text": "Guaranteed (every container has CPU & memory requests == limits)",
              "correct": true,
              "explain": "Guaranteed Pods have the highest protection and are evicted last."
            },
            {
              "text": "Pods with the lowest restartCount",
              "correct": false,
              "explain": "Eviction ranking is governed by QoS class and memory usage above request, not restartCount."
            }
          ],
          "explanation": "kube-scheduler uses requests for placement while kubelet enforces limits and evicts BestEffort first, Burstable second, and Guaranteed last."
        }
      ],
      "localLabs": [
        {
          "slug": "configmap-secret-injection",
          "title": "Inject configuration into a Deployment",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "daemonset-all-nodes",
          "title": "Run an agent on every node",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "hpa-autoscaling",
          "title": "Autoscale a Deployment",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "one-pod-per-node",
          "title": "At most one replica per node",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "rollout-rollback-strategy",
          "title": "Roll back and roll forward safely",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "schedule-on-control-plane",
          "title": "Schedule a Pod on the control plane",
          "difficulty": "medium",
          "minutes": 6
        }
      ]
    },
    {
      "id": "ckad/application-deployment",
      "track": "CKAD",
      "trackId": "ckad",
      "slug": "application-deployment",
      "title": "Application Deployment",
      "weight": 20,
      "objective": "Rolling updates, blue/green and canary releases, Helm and Kustomize.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Getting a new version out, and back: rolling updates, blue/green, canary, Helm and Kustomize."
            }
          ]
        },
        {
          "heading": "Rolling updates",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k set image deploy/web nginx=nginx:1.27-alpine      # container=image; starts a rollout\nk rollout status deploy/web                         # blocks until done (or shows where it hangs)\nk rollout history deploy/web [--revision=3]         # revisions; with --revision the Pod template\nk rollout undo deploy/web [--to-revision=2]         # back to the previous (or a given) revision\nk rollout restart deploy/web                        # same template, new Pods"
            },
            {
              "type": "p",
              "text": "Only a change to `spec.template` creates a revision. Scaling does not."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  strategy:\n    type: RollingUpdate            # or Recreate: all old Pods stop first (downtime)\n    rollingUpdate:\n      maxSurge: 1                  # extra Pods above replicas during the update\n      maxUnavailable: 0            # Pods that may be missing; 0 = never below replicas"
            },
            {
              "type": "p",
              "text": "Both take a number or a percentage, the default is `25%` each. `maxSurge: 0` with `maxUnavailable: 1` updates without extra capacity; both `0` is rejected. A rollout only proceeds when new Pods become **Ready**, so a readinessProbe is what makes it safe."
            }
          ]
        },
        {
          "heading": "Blue/green and canary: the Service selector is the switch",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "blue/green                              canary\nService  selector: app=api,color=blue   Service  selector: app=shop\n   └─▶ api-blue   (3 Pods)                 ├─▶ shop-stable  (4 Pods)   80%\n       api-green  (3 Pods, idle)           └─▶ shop-canary  (1 Pod)    20%"
            },
            {
              "type": "ul",
              "items": [
                "**Blue/green:** second Deployment with a label that differs (`color=green`), wait for `rollout status`,"
              ]
            },
            {
              "type": "p",
              "text": "then change the selector. Switching back is the same command. Never recreate the Service: its IP changes."
            },
            {
              "type": "ul",
              "items": [
                "**Canary:** second Deployment whose Pods carry the label the Service selects **plus** one of their own"
              ]
            },
            {
              "type": "p",
              "text": "(`track=canary`). Traffic share = share of Pods. Keep the total: scale stable down by what the canary adds."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k get deploy web -o yaml > green.yaml               # copy; change name, selector, labels, image\nk patch svc api -p '{\"spec\":{\"selector\":{\"color\":\"green\"}}}'\nk set selector svc api app=api,color=green          # replaces the whole selector\nk get endpointslices -l kubernetes.io/service-name=api      # which Pods get traffic right now"
            }
          ]
        },
        {
          "heading": "Helm",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "helm -n team ls [-a]                                # releases (-a: also failed and pending)\nhelm show values ./chart                            # what a chart lets you set\nhelm -n team install web ./chart --set replicaCount=2 -f my-values.yaml\nhelm -n team upgrade web ./chart --reuse-values --set image.tag=1.27-alpine\nhelm -n team history web                            # revisions\nhelm -n team get values web [--revision 2] [-a]     # values of a revision (-a: with defaults)\nhelm -n team rollback web 2                         # creates a NEW revision with the content of 2\nhelm repo add NAME URL && helm repo update && helm search repo NAME"
            },
            {
              "type": "ul",
              "items": [
                "Releases live in a Namespace: every command needs `-n`.",
                "`upgrade` without `--reuse-values` starts from the chart defaults; earlier `--set` values are gone.",
                "Status `deployed` does not mean the Pods run. Helm only waits with `--wait`; look at `k get pod`."
              ]
            }
          ]
        },
        {
          "heading": "Kustomize",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "# overlays/prod/kustomization.yaml\napiVersion: kustomize.config.k8s.io/v1beta1\nkind: Kustomization\nresources: [../../base]\nnamespace: prod\nnamePrefix: prod-\nlabels: [{pairs: {env: prod}}]\nimages: [{name: nginx, newTag: 1.27-alpine}]       # name as in the base, without tag\nreplicas: [{name: web, count: 3}]                  # name as in the base, without prefix\nconfigMapGenerator:\n  - name: web-config                         # rendered as prod-web-config-<hash>\n    literals: [MODE=prod]"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k kustomize overlays/prod && k apply -k overlays/prod      # render to look, then apply"
            },
            {
              "type": "p",
              "text": "Generated ConfigMaps and Secrets get a content hash in their name and every reference is rewritten, so a config change rolls the Pods. What has no built-in field goes into `patches:`."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "After every change to a Deployment: `k rollout status`. A task is not solved while Pods are still pulling.",
                "A stuck rollout keeps the old Pods serving. `k get pod` and `k describe pod` show why the new ones"
              ]
            },
            {
              "type": "p",
              "text": "fail; `k rollout undo` or `helm rollback` is usually faster than repairing forward."
            },
            {
              "type": "ul",
              "items": [
                "Check the Service, not the Deployment: `k get endpointslices` or `curl <ClusterIP>` from the node.",
                "Read which revision or which share is asked for: \"the previous revision\" and \"revision 1\" are"
              ]
            },
            {
              "type": "p",
              "text": "often not the same."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Zero-downtime RollingUpdate controls",
          "difficulty": "easy",
          "stem": "Which Deployment strategy settings ensure that a 3-replica Deployment never drops below 3 Ready Pods during a rollout?",
          "options": [
            {
              "text": "strategy.type: Recreate",
              "correct": false,
              "explain": "Recreate terminates all existing Pods before creating new ones."
            },
            {
              "text": "maxUnavailable: 0 and maxSurge: 1",
              "correct": true,
              "explain": "A new Pod must become Ready before any old Pod is terminated."
            },
            {
              "text": "maxUnavailable: 1 and maxSurge: 0",
              "correct": false,
              "explain": "This terminates an old Pod first, dropping capacity to 2."
            },
            {
              "text": "revisionHistoryLimit: 0",
              "correct": false,
              "explain": "revisionHistoryLimit only controls retained ReplicaSets for rollback."
            }
          ],
          "explanation": "Setting `maxUnavailable: 0` with `maxSurge >= 1` creates replacement Pods first and waits for readinessProbe before draining old Pods."
        }
      ],
      "localLabs": [
        {
          "slug": "blue-green-switch",
          "title": "Blue/green switch of a Service",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "canary-deployment",
          "title": "Canary release behind one Service",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "helm-upgrade-rollback",
          "title": "Repair and upgrade a Helm release",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "kustomize-image-overlay",
          "title": "Kustomize overlay with image tag and generated ConfigMap",
          "difficulty": "medium",
          "minutes": 9
        }
      ]
    },
    {
      "id": "ckad/application-design-build",
      "track": "CKAD",
      "trackId": "ckad",
      "slug": "application-design-build",
      "title": "Application Design and Build",
      "weight": 20,
      "objective": "Container images, Jobs and CronJobs, multi-container Pods, and volumes.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Four topics, all of them typing work: images, Jobs and CronJobs, multi-container Pods, volumes. Speed comes from generating the skeleton and knowing where each field goes."
            }
          ]
        },
        {
          "heading": "Images",
          "blocks": [
            {
              "type": "p",
              "text": "In a Dockerfile, know `FROM`, `COPY`, `RUN`, `ENV`, `USER` (the last one decides who runs the process) and `CMD`."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "podman build -t shop:1.2 .                       # -t name:tag, the dot is the build context\npodman image ls; podman image inspect shop:1.2\npodman tag shop:1.2 registry.example/team/shop:1.2 && podman push registry.example/team/shop:1.2\npodman save -o /path/shop.tar shop:1.2           # archive; --format oci-archive if asked"
            },
            {
              "type": "p",
              "text": "An edited Dockerfile changes nothing until you rebuild, and an archive is a snapshot: save again after a rebuild. `docker` takes the same arguments."
            }
          ]
        },
        {
          "heading": "Jobs",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k create job report --image=busybox:1.36 $do -- sh -c 'echo done' > job.yaml"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  completions: 6                 # Pods that must succeed\n  parallelism: 3                 # at the same time\n  backoffLimit: 2                # failures before the Job is Failed (default 6)\n  activeDeadlineSeconds: 30      # kill the whole Job after 30s\n  ttlSecondsAfterFinished: 60    # delete it 60s after it finished\n  template:\n    spec:\n      restartPolicy: Never       # Never or OnFailure; Always is rejected"
            },
            {
              "type": "p",
              "text": "`k wait --for=condition=complete job/report`, `k logs job/report`, `k get pods -l job-name=report`. The Pod template of a Job is immutable: fix a mistake with `k delete job` and a new apply."
            }
          ]
        },
        {
          "heading": "CronJobs",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k create cronjob sync --image=busybox:1.36 --schedule=\"*/15 * * * *\" $do -- sh -c 'date' > cj.yaml\nk create job sync-test --from=cronjob/sync       # run it now instead of waiting"
            },
            {
              "type": "p",
              "text": "Three nested specs. Most lost points are a field at the wrong level:"
            },
            {
              "type": "table",
              "headers": [
                "Level",
                "Fields"
              ],
              "rows": [
                [
                  "`spec` (CronJob)",
                  "`schedule`, `concurrencyPolicy` (`Allow`/`Forbid`/`Replace`), `startingDeadlineSeconds`, `successfulJobsHistoryLimit` (3), `failedJobsHistoryLimit` (1), `suspend`"
                ],
                [
                  "`spec.jobTemplate.spec` (Job)",
                  "`completions`, `parallelism`, `backoffLimit`, `activeDeadlineSeconds`"
                ],
                [
                  "`...template.spec` (Pod)",
                  "`containers`, `restartPolicy`, `volumes`"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Schedule: `minute hour day-of-month month day-of-week`; `30 2 * * 1-5` is 02:30 on weekdays."
            }
          ]
        },
        {
          "heading": "Multi-container Pods",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "",
                "Starts",
                "Must exit?",
                "Use"
              ],
              "rows": [
                [
                  "init container",
                  "before the app, one after another",
                  "yes",
                  "prepare files, wait for a dependency"
                ],
                [
                  "sidecar (init container with `restartPolicy: Always`)",
                  "before the app",
                  "no",
                  "log shipper, proxy"
                ],
                [
                  "second regular container",
                  "together with the app",
                  "no",
                  "helper without start order"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Containers of a Pod share the network (`localhost`) but **not** the filesystem. Files travel through a volume mounted into both, at whatever path each one needs:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  volumes:\n    - {name: work, emptyDir: {}}\n  initContainers:\n    - name: prepare\n      image: busybox:1.36\n      command: [\"sh\", \"-c\", \"echo hello > /work/index.html\"]\n      volumeMounts: [{name: work, mountPath: /work}]\n  containers:\n    - name: web\n      image: nginx:1.27-alpine\n      volumeMounts: [{name: work, mountPath: /usr/share/nginx/html}]"
            },
            {
              "type": "p",
              "text": "`Init:0/1`, `Init:Error`: read `k logs <pod> -c <init-container>`."
            }
          ]
        },
        {
          "heading": "Volumes from the developer's side",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`emptyDir: {}` — scratch space for the lifetime of the Pod; `{medium: Memory, sizeLimit: 64Mi}` for tmpfs.",
                "`persistentVolumeClaim: {claimName: data}` — data that outlives the Pod. There is no generator for"
              ]
            },
            {
              "type": "p",
              "text": "the claim; its spec is `accessModes: [ReadWriteOnce]` and `resources: {requests: {storage: 200Mi}}`, and without `storageClassName` it uses the default class."
            },
            {
              "type": "ul",
              "items": [
                "A claim of a class with `WaitForFirstConsumer` stays `Pending` until a Pod uses it. That is normal."
              ]
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`$do` (`--dry-run=client -o yaml`) for every Job, CronJob, Pod and Deployment; write by hand only what the generator cannot.",
                "`k explain cronjob.spec.jobTemplate.spec` beats guessing the level of a field.",
                "`volumes` (where it comes from) and `volumeMounts` (where the container sees it) are linked by `name`; a typo leaves the Pod uncreated with a clear error.",
                "Prove it before moving on: `k logs job/...`, `k exec ... -- mount`, `curl <ClusterIP>`."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Native sidecar containers vs. standard initContainers",
          "difficulty": "medium",
          "stem": "You need a log-shipping sidecar that starts before the main container and stays running for the Pod's lifetime, without blocking a Job from completing. How do you declare it?",
          "options": [
            {
              "text": "A normal container under `spec.containers`",
              "correct": false,
              "explain": "Standard containers start in parallel and prevent Jobs from terminating if they keep running."
            },
            {
              "text": "An entry in `spec.initContainers` with `restartPolicy: Always`",
              "correct": true,
              "explain": "Native sidecar containers start in order before app containers and terminate cleanly once Job main containers finish."
            },
            {
              "text": "A separate DaemonSet with hostPath",
              "correct": false,
              "explain": "A DaemonSet does not share the Pod's ephemeral emptyDir volumes."
            },
            {
              "text": "An initContainer without restartPolicy",
              "correct": false,
              "explain": "Standard initContainers must exit 0 before the main container starts."
            }
          ],
          "explanation": "Kubernetes native sidecars (`initContainers` + `restartPolicy: Always`) guarantee startup ordering and clean shutdown for Jobs."
        }
      ],
      "localLabs": [
        {
          "slug": "cronjob-schedule-limits",
          "title": "CronJob with limits and a manual run",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "image-build-save",
          "title": "Build and save a container image",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "init-container-bootstrap",
          "title": "Init container prepares the content",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "job-parallel-completions",
          "title": "Job with parallel completions",
          "difficulty": "easy",
          "minutes": 5
        },
        {
          "slug": "shared-scratch-volume",
          "title": "Scratch space and persistent data for a read-only container",
          "difficulty": "hard",
          "minutes": 10
        }
      ]
    },
    {
      "id": "ckad/application-environment-configuration-security",
      "track": "CKAD",
      "trackId": "ckad",
      "slug": "application-environment-configuration-security",
      "title": "Application Environment, Configuration and Security",
      "weight": 25,
      "objective": "ConfigMaps, Secrets, SecurityContexts, ServiceAccounts, requests, limits and quotas.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**25% of the exam.** The largest domain and the most mechanical one: fields you must type from memory."
            }
          ]
        },
        {
          "heading": "ConfigMaps and Secrets: create, then consume",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k create configmap app-config --from-literal=LOG_LEVEL=debug --from-file=/path/app.conf\nk create secret generic app-secret --from-literal=password=s3cr3t     # no trailing newline\nk get secret app-secret -o jsonpath='{.data.password}' | base64 -d    # base64, not encrypted"
            },
            {
              "type": "table",
              "headers": [
                "Want",
                "Field"
              ],
              "rows": [
                [
                  "one key as a variable (name may differ)",
                  "`env[].valueFrom.configMapKeyRef` / `secretKeyRef`"
                ],
                [
                  "all keys as variables",
                  "`envFrom[].configMapRef` / `secretRef`"
                ],
                [
                  "keys as files",
                  "volume `configMap: {name: ...}` / `secret: {secretName: ...}` + `volumeMounts`"
                ],
                [
                  "some keys, other file names",
                  "`items: [{key: app.conf, path: default.conf}]` in the volume"
                ],
                [
                  "file permissions",
                  "`defaultMode: 0400` (octal in YAML, shown as `256`)"
                ]
              ]
            },
            {
              "type": "ul",
              "items": [
                "Variables are read **once at container start**: changed ConfigMap → `k rollout restart`."
              ]
            },
            {
              "type": "p",
              "text": "Mounted files follow changes after a delay, except with `subPath`."
            },
            {
              "type": "ul",
              "items": [
                "A missing ConfigMap, Secret or key → `CreateContainerConfigError` (env) or `ContainerCreating` (volume).",
                "An env entry has `value` **or** `valueFrom`. Remove a variable: `k set env deploy/x NAME-`."
              ]
            }
          ]
        },
        {
          "heading": "SecurityContext",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  securityContext:                    # Pod level: all containers, plus fsGroup\n    runAsUser: 10001\n    fsGroup: 10001                    # group owner of mounted volumes\n  containers:\n    - securityContext:                # container level wins over Pod level\n        runAsNonRoot: true            # kubelet refuses to start UID 0\n        allowPrivilegeEscalation: false\n        readOnlyRootFilesystem: true\n        capabilities: {drop: [ALL], add: [NET_BIND_SERVICE]}"
            },
            {
              "type": "p",
              "text": "`capabilities`, `allowPrivilegeEscalation`, `privileged` and `readOnlyRootFilesystem` exist **only on the container**. Capability names have no `CAP_` prefix. Check the effect, not the YAML: `k exec deploy/app -- sh -c 'id; grep -E \"NoNewPrivs|Cap(Bnd|Eff)\" /proc/1/status'`."
            }
          ]
        },
        {
          "heading": "ServiceAccounts and RBAC from the app's side",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k -n app create serviceaccount reader\nk -n app create role job-reader --verb=get,list,watch --resource=jobs.batch\nk -n app create rolebinding reader-jobs --role=job-reader --serviceaccount=app:reader\nk -n app set serviceaccount deploy/api reader            # spec.serviceAccountName, a rollout\nk -n app auth can-i list jobs.batch --as system:serviceaccount:app:reader"
            },
            {
              "type": "p",
              "text": "Four places must agree: the account, the Role (right **API group**: `k api-resources`), the binding and the Pod template. The token is mounted at `/var/run/secrets/kubernetes.io/serviceaccount/token`."
            }
          ]
        },
        {
          "heading": "Requests, limits and QoS",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**requests**: what the scheduler reserves. No node with that much free → `Pending`.",
                "**limits**: the ceiling. CPU above the limit is throttled; memory above the limit → `OOMKilled`.",
                "`k set resources deploy/api --requests=cpu=200m,memory=128Mi --limits=cpu=400m,memory=256Mi`"
              ]
            },
            {
              "type": "table",
              "headers": [
                "QoS class",
                "When",
                "Evicted under node pressure"
              ],
              "rows": [
                [
                  "`Guaranteed`",
                  "every container: requests = limits for CPU and memory",
                  "last"
                ],
                [
                  "`Burstable`",
                  "at least one request or limit, but not Guaranteed",
                  "in between"
                ],
                [
                  "`BestEffort`",
                  "no requests and no limits at all",
                  "first"
                ]
              ]
            },
            {
              "type": "p",
              "text": "`k get pod x -o jsonpath='{.status.qosClass}'`. Setting only limits makes requests equal to them."
            }
          ]
        },
        {
          "heading": "ResourceQuota and LimitRange",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "**LimitRange**: per container/Pod. `min`/`max` reject, `default`/`defaultRequest` fill in what is missing.",
                "**ResourceQuota**: sum of the Namespace. A quota on `requests.cpu` forces every Pod to have a CPU request.",
                "Pods that break either rule are **never created**: the Deployment shows `0` Pods, nothing is Pending."
              ]
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k describe rs -l app=worker | tail -5          # FailedCreate ... forbidden: exceeded quota / maximum cpu usage\nk describe quota,limitrange                    # Used vs. Hard, min/max/defaults"
            }
          ]
        },
        {
          "heading": "Custom resources",
          "blocks": [
            {
              "type": "p",
              "text": "A CRD adds a new kind to the API; from then on it behaves like any built-in resource."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k get crd | grep -i backup                     # which CRDs exist\nk api-resources --api-group=stable.example.com # kind, short names, namespaced?\nk explain backupschedule.spec                  # the schema, if the CRD publishes one\nk get backupschedules -A                       # list, describe, edit, delete as usual"
            },
            {
              "type": "p",
              "text": "To create one, take `apiVersion` (`<group>/<version>`) and `kind` from `k api-resources` and the fields from `k explain`, or copy an existing object with `-o yaml`. Without a controller nothing acts on it."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "After a template change: `k rollout status`, then look **inside** the container (`k exec deploy/x -- env`).",
                "Generate, do not type: `k create ... $do > x.yaml`, `k set env`, `k set resources`, `k set serviceaccount`.",
                "Test RBAC with `auth can-i` in both directions: the verb that must work and one that must not."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Least-privilege container securityContext",
          "difficulty": "easy",
          "stem": "Which container securityContext combination enforces non-root execution, immutable root filesystem, and zero Linux capabilities?",
          "options": [
            {
              "text": "privileged: true, runAsUser: 0",
              "correct": false,
              "explain": "This grants full host root privileges."
            },
            {
              "text": "runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: {drop: [ALL]}",
              "correct": true,
              "explain": "These four settings align with the Kubernetes Restricted Pod Security Standard."
            },
            {
              "text": "hostNetwork: true, automountServiceAccountToken: true",
              "correct": false,
              "explain": "Both expand the container's attack surface."
            },
            {
              "text": "readOnlyRootFilesystem: false, capabilities: {add: [NET_ADMIN]}",
              "correct": false,
              "explain": "NET_ADMIN grants elevated network privileges."
            }
          ],
          "explanation": "Dropping ALL capabilities, disabling privilege escalation, running non-root, and mounting the root filesystem read-only eliminate entire classes of container escapes."
        }
      ],
      "localLabs": [
        {
          "slug": "configmap-env-volume",
          "title": "Feed a gateway from a ConfigMap",
          "difficulty": "easy",
          "minutes": 7
        },
        {
          "slug": "quota-limitrange-requests",
          "title": "A Deployment that creates no Pods",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "secret-volume-env",
          "title": "Split hardcoded credentials into a Secret",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "securitycontext-nonroot-caps",
          "title": "Run a web server as non-root with one capability",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "serviceaccount-api-access",
          "title": "Give an app read access to Jobs",
          "difficulty": "medium",
          "minutes": 7
        }
      ]
    },
    {
      "id": "ckad/application-observability-maintenance",
      "track": "CKAD",
      "trackId": "ckad",
      "slug": "application-observability-maintenance",
      "title": "Application Observability and Maintenance",
      "weight": 15,
      "objective": "Probes, logs, debugging broken workloads and API deprecations.",
      "featured": false,
      "diagram": {
        "title": "Reconciliation Control Loop",
        "kind": "loop",
        "steps": [
          {
            "node": "desired",
            "label": "1. Desired State",
            "detail": "Controller watches desired state in etcd via kube-apiserver informers (e.g. Deployment replicas: 3)."
          },
          {
            "node": "observe",
            "label": "2. Observe Cluster",
            "detail": "Controller compares actual running Pods or objects against the desired spec and detects drift."
          },
          {
            "node": "act",
            "label": "3. Diff & Reconcile",
            "detail": "Controller issues idempotent API calls to create, update, or replace resources until actual matches desired."
          },
          {
            "node": "status",
            "label": "4. Report Status",
            "detail": "Kubelet and controllers update status subresources, readiness conditions, and events for observability."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**15% of the exam.** Probes, reading what a broken workload tells you, and outdated API versions."
            }
          ]
        },
        {
          "heading": "Three probes, three questions",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Probe",
                "Question",
                "On failure"
              ],
              "rows": [
                [
                  "`startupProbe`",
                  "has it started yet?",
                  "container is restarted after the budget; until it succeeds the other two do not run"
                ],
                [
                  "`livenessProbe`",
                  "is it still alive?",
                  "container is restarted"
                ],
                [
                  "`readinessProbe`",
                  "may it get traffic?",
                  "Pod is removed from the Service endpoints, **no** restart"
                ]
              ]
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "containers:\n  - name: app\n    image: nginx:1.27-alpine\n    ports: [{name: http, containerPort: 80}]\n    startupProbe:                       # budget = failureThreshold × periodSeconds = 60s\n      httpGet: {path: /healthz, port: http}\n      periodSeconds: 5\n      failureThreshold: 12\n    livenessProbe:\n      tcpSocket: {port: 80}\n      initialDelaySeconds: 10\n      periodSeconds: 10\n    readinessProbe:\n      exec: {command: [\"cat\", \"/tmp/ready\"]}\n      periodSeconds: 5"
            },
            {
              "type": "ul",
              "items": [
                "One handler per probe: `httpGet` (2xx/3xx is success), `tcpSocket`, `exec` (exit code 0), `grpc`.",
                "Timings are **siblings** of the handler: `initialDelaySeconds` (0), `periodSeconds` (10),"
              ]
            },
            {
              "type": "p",
              "text": "`timeoutSeconds` (1), `failureThreshold` (3)."
            },
            {
              "type": "ul",
              "items": [
                "No imperative command exists: `k edit`, and `k explain pod.spec.containers.livenessProbe` for the names.",
                "Slow start → startup probe, not a huge `initialDelaySeconds` on the liveness probe.",
                "Verify with `k describe pod`: the `Liveness:` line and the Events `Unhealthy` / `Killing`."
              ]
            }
          ]
        },
        {
          "heading": "The Pod status picks the tool",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Status",
                "Meaning",
                "Look at"
              ],
              "rows": [
                [
                  "`Pending`",
                  "not scheduled, or a volume is missing",
                  "`k describe pod` → Events"
                ],
                [
                  "`ImagePullBackOff`, `ErrImagePull`",
                  "image name, tag or registry",
                  "Events"
                ],
                [
                  "`CreateContainerConfigError`",
                  "ConfigMap/Secret or a key of it is missing",
                  "Events"
                ],
                [
                  "`CrashLoopBackOff`, `Error`",
                  "the process started and exited",
                  "`k logs`, exit code in `describe`"
                ],
                [
                  "`Running` but `0/1`",
                  "readiness probe fails",
                  "Events, then the app"
                ],
                [
                  "`Running` `1/1`, no answer",
                  "Service selector, `targetPort`, NetworkPolicy",
                  "`k get endpointslices`"
                ]
              ]
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k describe pod web-7d4b9                       # State / Last State / Exit Code / Events\nk get events --sort-by=.lastTimestamp          # everything in the Namespace, newest last\nk events --for pod/web-7d4b9                   # only this object"
            }
          ]
        },
        {
          "heading": "Logs and exec",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k logs web-7d4b9                    # current run (the last crashed run while in CrashLoopBackOff)\nk logs web-7d4b9 --previous         # the run before the current one\nk logs web-7d4b9 -c sidecar         # one container; --all-containers for all of them\nk logs deploy/web --tail=20 -f      # pick a Pod of the Deployment, follow; -l app=web for all Pods\nk exec web-7d4b9 -- env             # one command; -it ... -- sh for a shell\nk exec deploy/web -- wget -qO- -T 3 http://backend:8080    # test a Service from inside"
            }
          ]
        },
        {
          "heading": "Ephemeral containers and resource usage",
          "blocks": [
            {
              "type": "p",
              "text": "Minimal images have no shell. `k debug` adds a container to a **running** Pod; it cannot be removed again and has no probes or ports."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k debug -it web-7d4b9 --image=busybox:1.36 --target=web      # shares the process namespace of \"web\"\nk debug web-7d4b9 -it --image=busybox:1.36 --copy-to=web-dbg --share-processes   # debug a copy\nk top pod --sort-by=memory -A ; k top pod web-7d4b9 --containers ; k top node"
            },
            {
              "type": "p",
              "text": "`k top` needs metrics-server. kubedojo clusters run **without** it (`Metrics API not available`, an HPA shows `<unknown>`); in the exam it is installed, so know `--sort-by`, `--containers` and `-l`."
            }
          ]
        },
        {
          "heading": "API deprecations",
          "blocks": [
            {
              "type": "p",
              "text": "Beta versions get removed; old manifests then fail with `no matches for kind \"CronJob\" in version \"batch/v1beta1\"`."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k api-resources | grep -i cronjob             # which group/version serves the kind now\nk explain hpa.spec.metrics.resource.target    # the current schema of a field\nk apply --dry-run=server -f old.yaml          # ask the server, change nothing"
            },
            {
              "type": "p",
              "text": "`apiVersion` is `group/version` (`apps/v1`, `batch/v1`), for the core group only `v1`. A new version may differ in shape: `apps/v1` requires `spec.selector`, `autoscaling/v2` nests the CPU target under `target:`. Fix the version, dry-run, read the next message."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Stacked faults are normal: after every fix run `k get pod` again.",
                "Probes and env changes roll out new Pods — finish with `k rollout status deploy/<name>`.",
                "Copy log evidence **before** fixing; the crashing Pod and its log disappear with the rollout.",
                "Named ports (`targetPort: http`) resolve in the Pod: check `containerPort` there, not only the Service."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Readiness vs. Liveness probe impact",
          "difficulty": "easy",
          "stem": "A Pod's HTTP endpoint temporarily fails while a downstream database reconnects. Which probe removes the Pod from Service traffic WITHOUT restarting the container?",
          "options": [
            {
              "text": "livenessProbe",
              "correct": false,
              "explain": "A failing livenessProbe causes kubelet to kill and restart the container."
            },
            {
              "text": "readinessProbe",
              "correct": true,
              "explain": "A failing readinessProbe marks the Pod NotReady and removes it from Service EndpointSlices without restarting it."
            },
            {
              "text": "startupProbe",
              "correct": false,
              "explain": "startupProbe failure also restarts the container."
            },
            {
              "text": "terminationGracePeriodSeconds",
              "correct": false,
              "explain": "This only sets the SIGTERM-to-SIGKILL window during shutdown."
            }
          ],
          "explanation": "Use readinessProbe to gate traffic during transient dependency blips; reserve livenessProbe for unrecoverable deadlocks."
        }
      ],
      "localLabs": [
        {
          "slug": "debug-misconfigured-pod",
          "title": "The orders API does not come up",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "deprecated-api-manifest",
          "title": "Manifests written for an old cluster",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "liveness-readiness-probes",
          "title": "Readiness and liveness probes for a web shop",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "startup-probe-slow-start",
          "title": "Slow starter is killed before it is up",
          "difficulty": "medium",
          "minutes": 7
        }
      ]
    },
    {
      "id": "ckad/services-networking",
      "track": "CKAD",
      "trackId": "ckad",
      "slug": "services-networking",
      "title": "Services and Networking",
      "weight": 20,
      "objective": "Services, Ingress rules and NetworkPolicies from an application's point of view.",
      "featured": false,
      "diagram": {
        "title": "Ingress, Service & Pod Traffic Path",
        "kind": "networking",
        "steps": [
          {
            "node": "ingress",
            "label": "1. Edge Ingress / TLS",
            "detail": "Ingress controller (e.g. Traefik/NGINX) terminates TLS, matches exact Host/Path rules, and rejects unknown hosts."
          },
          {
            "node": "service",
            "label": "2. ClusterIP Service",
            "detail": "CoreDNS resolves svc.namespace.svc.cluster.local; kube-proxy/eBPF load-balances across Ready EndpointSlices only."
          },
          {
            "node": "netpol",
            "label": "3. NetworkPolicy Gate",
            "detail": "CNI enforces default-deny ingress/egress policies, allowing only explicit namespace and podSelector peers."
          },
          {
            "node": "pod",
            "label": "4. Target Container",
            "detail": "Traffic reaches the Pod IP only while readinessProbe succeeds; failing probes remove the EndpointSlice without killing active requests abruptly."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Services, Ingress rules and NetworkPolicies, seen from the application: you rarely build the network, you make your workload fit into it. Almost every task comes down to **labels**."
            }
          ]
        },
        {
          "heading": "Services select Pods by label",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k expose deploy web --name web --port 80 --target-port 8080           # ClusterIP, selector copied\nk set selector svc web 'app=web,tier=api'                             # replace the selector\nk get svc web -o wide                                                 # SELECTOR column\nk get pod -l app=web,tier=api -o wide                                 # what that selector picks\nk get endpointslices -l kubernetes.io/service-name=web                # what the Service really uses"
            },
            {
              "type": "ul",
              "items": [
                "A selector is an **AND** over its labels and matches every Pod in the Namespace, whichever"
              ]
            },
            {
              "type": "p",
              "text": "Deployment owns it. Too broad: foreign Pods get traffic (intermittent errors). Too narrow or misspelled: no endpoints (connection refused)."
            },
            {
              "type": "ul",
              "items": [
                "Only **ready** Pods become endpoints. Failing readiness probe = Pod running, but not behind the Service."
              ]
            }
          ]
        },
        {
          "heading": "port, targetPort, nodePort",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  type: NodePort                 # omit for ClusterIP\n  selector: {app: web}\n  ports:\n    - name: web                  # mandatory when there is more than one port\n      port: 80                   # clients inside the cluster: web:80\n      targetPort: http           # container port, by number or by NAME\n      nodePort: 31080            # <any node IP>:31080, range 30000-32767\n    - name: metrics\n      port: 9090\n      targetPort: metrics"
            },
            {
              "type": "p",
              "text": "A named `targetPort` is looked up in `containers[].ports[].name` of each Pod, so the container port can change without touching the Service. `k expose` produces neither port names, named target ports nor a fixed `nodePort`: generate with `$do`, edit, apply, then check `k get endpointslices`."
            }
          ]
        },
        {
          "heading": "Ingress",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k get ingressclass\nk create ingress shop --class=nginx \\\n  --rule=\"shop.example.com/healthz=api:9090,tls=shop-tls\" \\\n  --rule=\"shop.example.com/*=web:8080,tls=shop-tls\" \\\n  --default-backend=fallback:80 $do"
            },
            {
              "type": "p",
              "text": "`host/path=svc:port` gives `pathType: Exact`, a trailing `*` gives `Prefix` (`/*` = everything); `,tls=secret` adds the `spec.tls` entry; `--default-backend` is used when no rule matches."
            },
            {
              "type": "p",
              "text": "The backend port is the **Service** port, not the container port. The TLS Secret is of type `kubernetes.io/tls` and lives in the Ingress's Namespace: `k create secret tls shop-tls --cert=tls.crt --key=tls.key`. Read the result with `k describe ingress shop`: it resolves the backends and flags Services that do not exist."
            }
          ]
        },
        {
          "heading": "NetworkPolicy: read it, then match it",
          "blocks": [
            {
              "type": "p",
              "text": "1. No policy selects a Pod: everything is allowed. 2. A policy selects a Pod for a direction (`policyTypes`): that direction is denied except what is listed. 3. Policies only add allowances. There is no deny rule and no order."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: db-ingress, namespace: shop}\nspec:\n  podSelector: {matchLabels: {app: db}}                 # who this policy applies to\n  policyTypes: [Ingress]\n  ingress:\n    - from:\n        - podSelector: {matchLabels: {db-access: \"true\"}}   # who may connect\n      ports: [{protocol: TCP, port: 5432}]              # port of the destination Pod"
            },
            {
              "type": "p",
              "text": "The typical CKAD task gives you finished policies and forbids changing them: **make the Pod carry the labels the policies select on.**"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k describe netpol                          # per policy: PodSelector, and From / To peers\nk get pod --show-labels\nk label pod web-1 db-access=true           # a bare Pod\nk edit deploy web                          # Deployment: spec.template.metadata.labels"
            },
            {
              "type": "p",
              "text": "With a default deny for both directions a connection needs **two** allowances: egress for the client and ingress for the server. They may hang on two different labels. Egress denied without an allowance for port 53 also breaks DNS: test with the Service name and with the IP to tell them apart."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Timeout = NetworkPolicy. Connection refused = no endpoint, wrong targetPort or nothing listening.",
                "`k label deploy web x=y` labels the Deployment object, not its Pods. Policies and Services see only"
              ]
            },
            {
              "type": "p",
              "text": "Pod labels; for a Deployment they come from the template, and changing them triggers a rollout."
            },
            {
              "type": "ul",
              "items": [
                "Test like the client does: `k exec deploy/web -- wget -qO- -T 3 http://db:80`, and test that what"
              ]
            },
            {
              "type": "p",
              "text": "must stay blocked still is. `wget -T` / `nc -w` keep a blocked probe from hanging."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Default-deny NetworkPolicy semantics",
          "difficulty": "medium",
          "stem": "Once ANY NetworkPolicy selects a Pod for `policyTypes: [Ingress]`, what happens to traffic not explicitly matched by an ingress rule?",
          "options": [
            {
              "text": "It is allowed unless a deny rule matches",
              "correct": false,
              "explain": "Kubernetes NetworkPolicies are additive allowlists; there are no explicit deny rules."
            },
            {
              "text": "It is denied by default until another rule allows it",
              "correct": true,
              "explain": "Selecting a Pod isolates it for that direction; only explicitly allowed sources can connect."
            },
            {
              "text": "Same-namespace traffic is always exempted",
              "correct": false,
              "explain": "Same-namespace traffic is also blocked unless explicitly permitted."
            },
            {
              "text": "Only external Ingress controller traffic is blocked",
              "correct": false,
              "explain": "All unmatched ingress sources are blocked."
            }
          ],
          "explanation": "NetworkPolicies are allowlists: selecting a Pod with empty `ingress: []` establishes default-deny, and additional policies union their allow rules."
        }
      ],
      "localLabs": [
        {
          "slug": "ingress-host-path-rule",
          "title": "Publish a shop with host rules, TLS and a fallback",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "networkpolicy-label-access",
          "title": "Get a client through existing NetworkPolicies",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "service-port-names",
          "title": "Expose two container ports by name",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "service-selector-fix",
          "title": "A Service that balances over the wrong Pods",
          "difficulty": "easy",
          "minutes": 5
        }
      ]
    },
    {
      "id": "cks/cluster-hardening",
      "track": "CKS",
      "trackId": "cks",
      "slug": "cluster-hardening",
      "title": "Cluster Hardening",
      "weight": 15,
      "objective": "Least-privilege RBAC, ServiceAccount hygiene, API server access and admission, certificates.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**15% of the exam.** Who may do what — users, ServiceAccounts and the API server itself."
            }
          ]
        },
        {
          "heading": "RBAC: find and remove excess",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k auth can-i --list --as system:serviceaccount:ns:name -n ns\nk get clusterrolebinding -o wide | grep -i <name>\nk get rolebinding -A -o wide | grep -i <name>"
            },
            {
              "type": "p",
              "text": "Red flags: bindings to `cluster-admin`, wildcards (`*`) in verbs or resources, `secrets` with `get`/`list`, `pods/exec`, `escalate`, `bind`, `impersonate`, and anything bound to `system:authenticated` or `system:anonymous`."
            },
            {
              "type": "p",
              "text": "Fix by replacing the broad binding with a Role that lists exactly the needed verbs and resources, bound with a RoleBinding in one Namespace. Verify both the allowed and the forbidden case with `auth can-i`."
            }
          ]
        },
        {
          "heading": "ServiceAccounts",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Every Pod gets the `default` ServiceAccount and a token mounted at"
              ]
            },
            {
              "type": "p",
              "text": "`/var/run/secrets/kubernetes.io/serviceaccount` unless told otherwise."
            },
            {
              "type": "ul",
              "items": [
                "Workloads that never call the API should not have a token:"
              ]
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: v1\nkind: ServiceAccount\nmetadata: {name: web}\nautomountServiceAccountToken: false"
            },
            {
              "type": "p",
              "text": "(also available on the Pod spec, where it wins over the ServiceAccount)."
            },
            {
              "type": "ul",
              "items": [
                "Give each workload its own ServiceAccount; never add permissions to `default`.",
                "Tokens are short-lived and bound to the Pod (projected volume). `kubectl create token <sa> --duration 10m`"
              ]
            },
            {
              "type": "p",
              "text": "issues one manually."
            }
          ]
        },
        {
          "heading": "Users and certificates",
          "blocks": [
            {
              "type": "p",
              "text": "Kubernetes has no user objects. A user is a certificate whose **CN is the user name** and whose **O fields are the groups**, signed by the cluster CA."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "openssl genrsa -out dana.key 2048\nopenssl req -new -key dana.key -subj \"/CN=dana/O=auditors\" -out dana.csr"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: certificates.k8s.io/v1\nkind: CertificateSigningRequest\nmetadata: {name: dana}\nspec:\n  request: <base64 -w0 of dana.csr>\n  signerName: kubernetes.io/kube-apiserver-client\n  usages: [client auth]"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k certificate approve dana\nk get csr dana -o jsonpath='{.status.certificate}' | base64 -d > dana.crt"
            }
          ]
        },
        {
          "heading": "The API server",
          "blocks": [
            {
              "type": "p",
              "text": "All settings are flags in `/etc/kubernetes/manifests/kube-apiserver.yaml`."
            },
            {
              "type": "table",
              "headers": [
                "Flag",
                "Secure value"
              ],
              "rows": [
                [
                  "`--anonymous-auth`",
                  "`false` (when probes allow it)"
                ],
                [
                  "`--authorization-mode`",
                  "`Node,RBAC` — never `AlwaysAllow`"
                ],
                [
                  "`--enable-admission-plugins`",
                  "includes `NodeRestriction`"
                ],
                [
                  "`--profiling`",
                  "`false`"
                ],
                [
                  "`--insecure-port` / `--kubernetes-service-node-port`",
                  "not set / `0`"
                ]
              ]
            },
            {
              "type": "p",
              "text": "`NodeRestriction` limits each kubelet to modifying its own Node and the Pods bound to it."
            },
            {
              "type": "p",
              "text": "Upgrade clusters promptly: security fixes only land in supported versions."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Change one flag at a time and wait for the API server to come back (`crictl ps`, `k get --raw /readyz`).",
                "If the API server does not return, the reason is in `crictl logs` or `/var/log/pods/kube-system_kube-apiserver*`."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Disabling unnecessary ServiceAccount token mounts",
          "difficulty": "easy",
          "stem": "A stateless web workload never calls the Kubernetes API. How should you prevent its Pod from receiving a mounted ServiceAccount JWT?",
          "options": [
            {
              "text": "Set `automountServiceAccountToken: false` on the Pod or its ServiceAccount",
              "correct": true,
              "explain": "Eliminates credential theft if the application is compromised."
            },
            {
              "text": "Delete the `default` namespace",
              "correct": false,
              "explain": "The default namespace cannot be deleted."
            },
            {
              "text": "Grant the Pod `view` ClusterRole",
              "correct": false,
              "explain": "That expands permissions instead of removing the token."
            },
            {
              "text": "Set `hostPID: true`",
              "correct": false,
              "explain": "hostPID breaks process isolation."
            }
          ],
          "explanation": "Setting `automountServiceAccountToken: false` prevents an attacker with RCE in a web pod from querying the Kubernetes API."
        }
      ],
      "localLabs": [
        {
          "slug": "anonymous-api-access",
          "title": "Close anonymous access to the API",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "apiserver-admission-hardening",
          "title": "Harden the API server configuration",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "rbac-reduce-privileges",
          "title": "Remove excessive RBAC permissions",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "serviceaccount-no-token",
          "title": "Stop mounting API credentials",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "user-certificate-csr",
          "title": "Issue a client certificate for a user",
          "difficulty": "hard",
          "minutes": 10
        }
      ]
    },
    {
      "id": "cks/cluster-setup",
      "track": "CKS",
      "trackId": "cks",
      "slug": "cluster-setup",
      "title": "Cluster Setup",
      "weight": 15,
      "objective": "NetworkPolicies, CIS benchmarks, TLS for Ingress, protecting node endpoints, verifying binaries.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**15% of the exam.** Lock down the network, the node endpoints and the things you install."
            }
          ]
        },
        {
          "heading": "Default deny, then allow",
          "blocks": [
            {
              "type": "p",
              "text": "Kubernetes networking is open by default. The baseline for every Namespace is a policy that selects all Pods and allows nothing:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: default-deny, namespace: shop}\nspec:\n  podSelector: {}                 # every Pod in the Namespace\n  policyTypes: [Ingress, Egress]"
            },
            {
              "type": "p",
              "text": "Then add narrow allow policies. Three things candidates forget:"
            },
            {
              "type": "ul",
              "items": [
                "**Egress needs DNS.** Allow UDP and TCP port 53, or names stop resolving.",
                "**Both directions.** With default deny for Ingress *and* Egress, a connection from A to B needs an"
              ]
            },
            {
              "type": "p",
              "text": "egress rule on A and an ingress rule on B."
            },
            {
              "type": "ul",
              "items": [
                "**Dashes.** Two items under `from`/`to` are OR. `podSelector` + `namespaceSelector` in one item are AND."
              ]
            },
            {
              "type": "p",
              "text": "Cloud metadata endpoints (`169.254.169.254`) are blocked with an egress `ipBlock` and `except`."
            }
          ]
        },
        {
          "heading": "CIS benchmark",
          "blocks": [
            {
              "type": "p",
              "text": "`kube-bench` checks a node against the CIS Kubernetes Benchmark and tells you the fix. Know where the fixes go:"
            },
            {
              "type": "table",
              "headers": [
                "Finding about",
                "Fix in"
              ],
              "rows": [
                [
                  "kube-apiserver, controller-manager, scheduler, etcd flags",
                  "`/etc/kubernetes/manifests/*.yaml`"
                ],
                [
                  "kubelet settings",
                  "`/var/lib/kubelet/config.yaml`, then `systemctl restart kubelet`"
                ],
                [
                  "file permissions/ownership",
                  "`chmod` / `chown` on the named file"
                ]
              ]
            },
            {
              "type": "p",
              "text": "Kubelet essentials (every kubelet has an HTTPS API on port 10250):"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "authentication:\n  anonymous:\n    enabled: false\n  webhook:\n    enabled: true\nauthorization:\n  mode: Webhook"
            },
            {
              "type": "p",
              "text": "`curl -sk https://localhost:10250/pods` must answer `401 Unauthorized`."
            }
          ]
        },
        {
          "heading": "TLS for Ingress",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k -n shop create secret tls shop-tls --cert=tls.crt --key=tls.key"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  tls:\n    - hosts: [shop.example.com]\n      secretName: shop-tls"
            },
            {
              "type": "p",
              "text": "The Secret must be in the Ingress's Namespace and of type `kubernetes.io/tls`."
            }
          ]
        },
        {
          "heading": "Verify binaries before you trust them",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "sha512sum kubelet                               # compare with the published checksum\necho \"<checksum>  kubelet\" | sha512sum -c -     # or let the tool compare"
            },
            {
              "type": "p",
              "text": "A single different character means a different file."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "After editing a static Pod manifest, watch `crictl ps` until the component is back before moving on.",
                "Keep a copy of any file you edit — outside `/etc/kubernetes/manifests`.",
                "Test policies from a Pod with the right labels, not from the node."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Hardening Ingress TLS and NetworkPolicies",
          "difficulty": "medium",
          "stem": "Which combination ensures public HTTPS only for an application while preventing arbitrary pods in other namespaces from reaching its internal metrics port?",
          "options": [
            {
              "text": "Hostless Ingress + NodePort Service",
              "correct": false,
              "explain": "NodePort and hostless routes expose unnecessary attack surface."
            },
            {
              "text": "Explicit host + TLS secret on Ingress, ClusterIP Service, and a NetworkPolicy restricting port 9091 to the monitoring collector podSelector",
              "correct": true,
              "explain": "Exact-host TLS ingress plus namespace/pod-scoped NetworkPolicy enforces defense in depth."
            },
            {
              "text": "Disabling TLS verification on Traefik",
              "correct": false,
              "explain": "Never disable TLS verification."
            },
            {
              "text": "Mounting cluster-admin token into the Pod",
              "correct": false,
              "explain": "Always disable automountServiceAccountToken when API access is unnecessary."
            }
          ],
          "explanation": "Pair explicit-host TLS Ingress with ClusterIP Services and least-privilege NetworkPolicies so internal admin/metrics ports are unreachable externally."
        }
      ],
      "localLabs": [
        {
          "slug": "default-deny-and-allow",
          "title": "Default deny with a narrow exception",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "ingress-tls-termination",
          "title": "Terminate TLS on an Ingress",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "kubelet-anonymous-access",
          "title": "Close the kubelet's anonymous API",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "metadata-egress-block",
          "title": "Block the cloud metadata endpoint",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "verify-platform-binaries",
          "title": "Verify platform binaries",
          "difficulty": "easy",
          "minutes": 6
        }
      ]
    },
    {
      "id": "cks/microservice-vulnerabilities",
      "track": "CKS",
      "trackId": "cks",
      "slug": "microservice-vulnerabilities",
      "title": "Minimize Microservice Vulnerabilities",
      "weight": 20,
      "objective": "Pod Security Standards, security contexts, Secrets management and encryption at rest.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Constrain what a container can do, and protect the Secrets it uses."
            }
          ]
        },
        {
          "heading": "Pod Security Standards",
          "blocks": [
            {
              "type": "p",
              "text": "Three levels — `privileged`, `baseline`, `restricted` — applied per Namespace by labels:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "k label ns shop pod-security.kubernetes.io/enforce=restricted\nk label ns shop pod-security.kubernetes.io/warn=restricted pod-security.kubernetes.io/audit=restricted"
            },
            {
              "type": "p",
              "text": "`enforce` rejects violating Pods, `warn` and `audit` only report. Existing Pods are not removed; a Deployment that violates the level simply cannot create new Pods (see `k describe rs`)."
            },
            {
              "type": "p",
              "text": "A container that passes `restricted`:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "securityContext:\n  runAsNonRoot: true\n  allowPrivilegeEscalation: false\n  capabilities:\n    drop: [ALL]\n  seccompProfile:\n    type: RuntimeDefault"
            },
            {
              "type": "p",
              "text": "The image must really run as non-root (a numeric `USER` in the image, or `runAsUser`)."
            }
          ]
        },
        {
          "heading": "securityContext cheat sheet",
          "blocks": [
            {
              "type": "table",
              "headers": [
                "Field",
                "Level",
                "Effect"
              ],
              "rows": [
                [
                  "`runAsUser`, `runAsGroup`, `fsGroup`",
                  "Pod or container",
                  "identity of the process and of mounted volumes"
                ],
                [
                  "`runAsNonRoot: true`",
                  "Pod or container",
                  "refuse to start as UID 0"
                ],
                [
                  "`readOnlyRootFilesystem: true`",
                  "container",
                  "image filesystem becomes read-only"
                ],
                [
                  "`allowPrivilegeEscalation: false`",
                  "container",
                  "blocks setuid binaries and similar"
                ],
                [
                  "`capabilities.drop: [ALL]`",
                  "container",
                  "removes Linux capabilities"
                ],
                [
                  "`privileged: true`",
                  "container",
                  "root on the node, effectively — never"
                ]
              ]
            },
            {
              "type": "p",
              "text": "With a read-only root filesystem, give the application `emptyDir` volumes for the few paths it must write (`/tmp`, cache and pid directories)."
            }
          ]
        },
        {
          "heading": "Secrets",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Prefer **mounted files** over environment variables: env vars leak into logs, crash dumps and child"
              ]
            },
            {
              "type": "p",
              "text": "processes, and `kubectl describe` shows which are set."
            },
            {
              "type": "ul",
              "items": [
                "Restrict `get`/`list` on Secrets with RBAC. `list` returns the values too.",
                "Base64 is not encryption."
              ]
            }
          ]
        },
        {
          "heading": "Encryption at rest",
          "blocks": [
            {
              "type": "code",
              "lang": "yaml",
              "code": "# /etc/kubernetes/enc/enc.yaml\napiVersion: apiserver.config.k8s.io/v1\nkind: EncryptionConfiguration\nresources:\n  - resources: [secrets]\n    providers:\n      - aescbc:\n          keys:\n            - name: key1\n              secret: <base64 of 32 random bytes>\n      - identity: {}"
            },
            {
              "type": "p",
              "text": "1. `head -c 32 /dev/urandom | base64` for the key. 2. API server flag `--encryption-provider-config=/etc/kubernetes/enc/enc.yaml` **plus** a `hostPath` volume and `volumeMount` for that directory. 3. The **first** provider encrypts new writes; all providers are tried for reads. 4. Existing Secrets stay as they are until rewritten: `k get secrets -A -o json | k replace -f -`."
            },
            {
              "type": "p",
              "text": "Verify in etcd — the value must start with `k8s:enc:aescbc:v1:key1`:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "ETCDCTL_API=3 etcdctl --cacert /etc/kubernetes/pki/etcd/ca.crt --cert /etc/kubernetes/pki/etcd/server.crt \\\n  --key /etc/kubernetes/pki/etcd/server.key get /registry/secrets/<ns>/<name> | hexdump -C | head"
            }
          ]
        },
        {
          "heading": "Isolation between Pods",
          "blocks": [
            {
              "type": "p",
              "text": "mTLS between services (service mesh), sandboxed runtimes via `RuntimeClass`, and NetworkPolicies limit what a compromised container can reach."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Test admission with `--dry-run=server`: it runs the real checks without creating anything.",
                "When a Deployment has 0 Pods after a security change: `k describe rs` — the reason is in its Events."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Encrypting Kubernetes Secrets at rest in etcd",
          "difficulty": "medium",
          "stem": "After enabling an `EncryptionConfiguration` on `kube-apiserver` with `aescbc` or `kms` before `identity`, why should you run `kubectl get secrets --all-namespaces -o json | kubectl replace -f -`?",
          "options": [
            {
              "text": "To delete expired TLS certificates",
              "correct": false,
              "explain": "Replace re-writes existing objects; it does not delete them."
            },
            {
              "text": "Because existing Secrets stored earlier remain plaintext in etcd until rewritten",
              "correct": true,
              "explain": "kube-apiserver encrypts Secrets on write using the first provider in the config."
            },
            {
              "text": "To convert Secrets into ConfigMaps",
              "correct": false,
              "explain": "Secrets remain Secret objects."
            },
            {
              "text": "To disable base64 encoding",
              "correct": false,
              "explain": "Base64 is only transport encoding in YAML/JSON, not encryption."
            }
          ],
          "explanation": "Encryption at rest applies on writes; rewriting existing Secrets ensures historical entries in etcd are encrypted with the new provider."
        }
      ],
      "localLabs": [
        {
          "slug": "drop-capabilities",
          "title": "Run a container with the capabilities it needs",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "etcd-encryption-at-rest",
          "title": "Encrypt Secrets at rest",
          "difficulty": "hard",
          "minutes": 12
        },
        {
          "slug": "pod-security-restricted",
          "title": "Enforce the restricted Pod Security Standard",
          "difficulty": "medium",
          "minutes": 9
        },
        {
          "slug": "readonly-root-filesystem",
          "title": "Make a container immutable",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "secret-env-to-volume",
          "title": "Move a credential out of the Pod spec",
          "difficulty": "medium",
          "minutes": 8
        }
      ]
    },
    {
      "id": "cks/runtime-security",
      "track": "CKS",
      "trackId": "cks",
      "slug": "runtime-security",
      "title": "Monitoring, Logging & Runtime Security",
      "weight": 20,
      "objective": "Audit logs, detecting suspicious behaviour on nodes and in containers, immutable workloads.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Notice what happens in the cluster and on its nodes, and keep containers immutable."
            }
          ]
        },
        {
          "heading": "Audit logging",
          "blocks": [
            {
              "type": "p",
              "text": "The API server can record every request. Two parts: a **policy** (what to log) and **flags** (where)."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "# /etc/kubernetes/audit/policy.yaml\napiVersion: audit.k8s.io/v1\nkind: Policy\nrules:\n  - level: RequestResponse\n    resources:\n      - group: \"\"\n        resources: [pods]\n  - level: Metadata\n    resources:\n      - group: \"\"\n        resources: [secrets, configmaps]\n  - level: None                       # catch-all: everything else is not logged"
            },
            {
              "type": "ul",
              "items": [
                "**Rules are evaluated top to bottom; the first match wins.** Order matters.",
                "Levels: `None` < `Metadata` (who, what, when) < `Request` (+ request body) < `RequestResponse`"
              ]
            },
            {
              "type": "p",
              "text": "(+ response body). Never log Secrets above `Metadata` — the body contains the values."
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "# kube-apiserver.yaml\n    - --audit-policy-file=/etc/kubernetes/audit/policy.yaml\n    - --audit-log-path=/var/log/kubernetes/audit/audit.log\n    - --audit-log-maxage=7\n    - --audit-log-maxbackup=2"
            },
            {
              "type": "p",
              "text": "Both the policy file and the log directory need a `hostPath` **volume and volumeMount** in the static Pod, otherwise the API server cannot see them and will not start."
            },
            {
              "type": "p",
              "text": "Reading the log (one JSON object per line):"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "jq -c 'select(.objectRef.resource==\"secrets\") | [.level,.verb,.user.username,.objectRef.name]' audit.log"
            }
          ]
        },
        {
          "heading": "Find suspicious processes",
          "blocks": [
            {
              "type": "p",
              "text": "From the node, every container process is visible:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "ps aux | grep <name>                       # find the PID\ncat /proc/<pid>/cgroup                     # contains the Pod UID and container ID\ncrictl ps                                  # container ID -> Pod name\ncrictl inspect <container-id> | grep -E '\"pid\"|io.kubernetes.pod'\ncrictl pods --name <pod>"
            },
            {
              "type": "p",
              "text": "Or the other way round: `crictl inspect -o go-template --template '{{.info.pid}}' <id>`."
            },
            {
              "type": "p",
              "text": "Tools such as **Falco** watch syscalls against rules (\"shell spawned in a container\", \"write below /etc\") and write alerts to their log. Rule changes go into `/etc/falco/falco_rules.local.yaml`."
            }
          ]
        },
        {
          "heading": "Immutable containers",
          "blocks": [
            {
              "type": "p",
              "text": "A container that cannot change itself cannot be turned into something else:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "securityContext:\n  readOnlyRootFilesystem: true\n  allowPrivilegeEscalation: false"
            },
            {
              "type": "p",
              "text": "plus `emptyDir` volumes for the paths that must be writable. Do not `kubectl exec` fixes into running containers — change the image or the manifest and roll out."
            }
          ]
        },
        {
          "heading": "Respond without destroying evidence",
          "blocks": [
            {
              "type": "p",
              "text": "Scale a compromised Deployment to 0 or isolate its Pods with a NetworkPolicy and a label change, rather than deleting objects whose spec and logs you still need."
            }
          ]
        },
        {
          "heading": "Audit your workloads",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "k get pods -A -o json | jq -r '.items[] | select(any(.spec.containers[]; .securityContext.privileged==true))\n  | \"\\(.metadata.namespace)/\\(.metadata.name)\"'"
            },
            {
              "type": "p",
              "text": "The same pattern finds `hostNetwork`, `hostPID` and `hostPath` volumes."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Audit flags wrong → the API server does not come back. Look at `crictl logs` of the exited container.",
                "An empty audit log usually means the catch-all rule comes first, or the volume mount is missing."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Kubernetes Audit Policy log levels",
          "difficulty": "medium",
          "stem": "Which Kubernetes API audit level logs request metadata AND request body, while omitting the response body (useful to avoid logging Secret values in GET responses)?",
          "options": [
            {
              "text": "None",
              "correct": false,
              "explain": "None logs nothing."
            },
            {
              "text": "Metadata",
              "correct": false,
              "explain": "Metadata omits both request and response bodies."
            },
            {
              "text": "Request",
              "correct": true,
              "explain": "Request logs metadata and request payload, excluding response bodies."
            },
            {
              "text": "RequestResponse",
              "correct": false,
              "explain": "RequestResponse logs both request and response bodies, which can expose Secret reads."
            }
          ],
          "explanation": "Use `Metadata` for Secret reads and `Request` for mutations so forensic trails stay actionable without leaking sensitive response data."
        }
      ],
      "localLabs": [
        {
          "slug": "audit-log-forensics",
          "title": "Reconstruct an incident from the audit log",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "audit-log-policy",
          "title": "Enable API audit logging",
          "difficulty": "hard",
          "minutes": 12
        },
        {
          "slug": "audit-privileged-pods",
          "title": "Find and remove dangerous Pods",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "container-drift",
          "title": "Find and stop a container that drifted from its image",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "suspicious-process",
          "title": "Trace a suspicious process to its workload",
          "difficulty": "hard",
          "minutes": 9
        }
      ]
    },
    {
      "id": "cks/supply-chain-security",
      "track": "CKS",
      "trackId": "cks",
      "slug": "supply-chain-security",
      "title": "Supply Chain Security",
      "weight": 20,
      "objective": "Small and pinned images, trusted registries, admission policies, SBOMs and static analysis.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the exam.** Know what is in your images, where they come from, and what gets admitted."
            }
          ]
        },
        {
          "heading": "Images: small, pinned, non-root",
          "blocks": [
            {
              "type": "code",
              "lang": "dockerfile",
              "code": "FROM golang:1.24 AS build            # build stage: compilers and sources stay here\nWORKDIR /src\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /app\n\nFROM gcr.io/distroless/static:nonroot   # runtime stage: no shell, no package manager\nCOPY --from=build /app /app\nUSER 65532\nENTRYPOINT [\"/app\"]"
            },
            {
              "type": "p",
              "text": "Checklist for \"harden this Dockerfile\" tasks:"
            },
            {
              "type": "ul",
              "items": [
                "pin the base image — a version tag, never `latest`; a digest is strongest",
                "no secrets in `ENV`, `ARG` or files copied into a layer (layers are forever)",
                "a non-root `USER` as the **last** USER instruction",
                "remove package managers' caches and tools the app does not need; fewer layers",
                "`COPY` instead of `ADD`"
              ]
            },
            {
              "type": "p",
              "text": "Pin by digest in manifests so the image cannot change under you:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "image: nginx@sha256:4b0c...            # the tag is optional and ignored when a digest is given"
            },
            {
              "type": "p",
              "text": "`k get pod <p> -o jsonpath='{.status.containerStatuses[*].imageID}'` shows the digest that is running."
            }
          ]
        },
        {
          "heading": "Scan and inventory",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "trivy image --severity HIGH,CRITICAL nginx:1.27-alpine          # known vulnerabilities\ntrivy image --format spdx-json  -o sbom.spdx.json nginx:1.27-alpine   # SBOM (SPDX)\ntrivy image --format cyclonedx  -o sbom.cdx.json  nginx:1.27-alpine   # SBOM (CycloneDX)\ntrivy sbom sbom.cdx.json                                         # scan an SBOM later"
            },
            {
              "type": "p",
              "text": "An SBOM lists every package and version in an artifact. `jq` answers questions about it:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "jq -r '.packages[] | select(.name==\"zlib\") | .versionInfo' sbom.spdx.json"
            }
          ]
        },
        {
          "heading": "Static analysis of manifests",
          "blocks": [
            {
              "type": "p",
              "text": "Read manifests like an attacker. Findings that always count: `privileged: true`, `hostPath`, `hostNetwork`/`hostPID`, running as root, `latest` tags, secrets in `env`, missing resource limits, `allowPrivilegeEscalation` not set to false. Tools such as `kubesec` and `trivy config` automate this."
            }
          ]
        },
        {
          "heading": "Admission: only trusted images",
          "blocks": [
            {
              "type": "p",
              "text": "**ValidatingAdmissionPolicy** (built in, CEL expressions):"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: admissionregistration.k8s.io/v1\nkind: ValidatingAdmissionPolicy\nmetadata: {name: trusted-registries}\nspec:\n  failurePolicy: Fail\n  matchConstraints:\n    resourceRules:\n      - {apiGroups: [\"\"], apiVersions: [v1], operations: [CREATE, UPDATE], resources: [pods]}\n  validations:\n    - expression: \"object.spec.containers.all(c, c.image.startsWith('registry.k8s.io/'))\"\n      message: \"images must come from registry.k8s.io\"\n---\napiVersion: admissionregistration.k8s.io/v1\nkind: ValidatingAdmissionPolicyBinding\nmetadata: {name: trusted-registries}\nspec:\n  policyName: trusted-registries\n  validationActions: [Deny]\n  matchResources:\n    namespaceSelector:\n      matchLabels: {kubernetes.io/metadata.name: shop}"
            },
            {
              "type": "p",
              "text": "A policy does nothing without a binding. Older clusters solve the same with the `ImagePolicyWebhook` admission plugin or with policy engines (OPA Gatekeeper, Kyverno)."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "`k run test --image=<img> --dry-run=server` checks an admission policy without creating a Pod.",
                "Remember `initContainers` and `ephemeralContainers` when a policy must cover *all* images."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Immutable image digests and keyless signature verification",
          "difficulty": "easy",
          "stem": "Why must production manifests pin container images by `@sha256:...` digest and verify Cosign signatures instead of deploying `:latest`?",
          "options": [
            {
              "text": "Mutable tags like `:latest` can silently change between test and deploy, breaking reproducibility and supply-chain verification",
              "correct": true,
              "explain": "A digest uniquely identifies the exact multi-arch manifest that passed tests, Trivy scans, and Cosign signing."
            },
            {
              "text": "Kubernetes rejects `:latest` by default",
              "correct": false,
              "explain": "Kubernetes allows mutable tags unless an admission policy or Helm schema enforces digests."
            },
            {
              "text": "Digests compress image layers by 90%",
              "correct": false,
              "explain": "Digests identify content; they do not change layer compression."
            },
            {
              "text": "Cosign only works on single-architecture images",
              "correct": false,
              "explain": "Cosign signs multi-arch OCI image indexes directly."
            }
          ],
          "explanation": "Pinning immutable `@sha256` digests verified against Cosign OIDC identity ensures what runs in staging/production is bit-for-bit what CI tested and signed."
        }
      ],
      "localLabs": [
        {
          "slug": "dockerfile-hardening",
          "title": "Harden a Dockerfile",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "manifest-static-analysis",
          "title": "Fix the findings of a manifest review",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "pin-image-digest",
          "title": "Pin an image by digest",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "sbom-generate",
          "title": "Generate and query an SBOM",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "trusted-registries-policy",
          "title": "Allow images from trusted registries only",
          "difficulty": "hard",
          "minutes": 10
        }
      ]
    },
    {
      "id": "cks/system-hardening",
      "track": "CKS",
      "trackId": "cks",
      "slug": "system-hardening",
      "title": "System Hardening",
      "weight": 10,
      "objective": "Reduce the host attack surface and restrict containers with kernel features such as seccomp and AppArmor.",
      "featured": false,
      "diagram": {
        "title": "API Request & Admission Security Chain",
        "kind": "security",
        "steps": [
          {
            "node": "authn",
            "label": "1. Authentication",
            "detail": "kube-apiserver verifies client identity (X.509 cert, bound ServiceAccount JWT, OIDC). Anonymous requests are rejected."
          },
          {
            "node": "authz",
            "label": "2. RBAC Authorization",
            "detail": "Least-privilege Role/RoleBinding checks whether the subject may perform the verb on the resource in that namespace."
          },
          {
            "node": "admission",
            "label": "3. Admission & PSA",
            "detail": "Mutating/Validating webhooks and Pod Security Admission (restricted profile) reject privileged or root Pods before etcd persistence."
          },
          {
            "node": "runtime",
            "label": "4. Runtime Isolation",
            "detail": "NetworkPolicies, seccomp RuntimeDefault, readOnlyRootFilesystem, and dropped Linux capabilities contain runtime blast radius."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**10% of the exam.** The node is the last line of defence: less software, fewer privileges, kernel filters."
            }
          ]
        },
        {
          "heading": "Reduce the attack surface of the host",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "ss -ltnp                          # listening TCP sockets with PID and program\nsystemctl list-units --type=service --state=running\nsystemctl cat <unit>              # what does it start?\nsystemctl disable --now <unit>    # stop it now and at boot\napt-get purge <package>           # remove what is not needed"
            },
            {
              "type": "p",
              "text": "For an unknown process: `ls -l /proc/<pid>/exe` shows its binary, `cat /proc/<pid>/cmdline | tr '\\0' ' '` its arguments. Remove users, packages and services a Kubernetes node does not need."
            }
          ]
        },
        {
          "heading": "seccomp — filter system calls",
          "blocks": [
            {
              "type": "p",
              "text": "A seccomp profile is a JSON file listing which syscalls are allowed, logged or denied."
            },
            {
              "type": "ul",
              "items": [
                "`RuntimeDefault` — the container runtime's built-in profile. Use it unless a task says otherwise.",
                "`Localhost` — your own profile, as a file **on the node**, relative to `/var/lib/kubelet/seccomp/`."
              ]
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "spec:\n  securityContext:\n    seccompProfile:\n      type: Localhost\n      localhostProfile: profiles/audit.json     # /var/lib/kubelet/seccomp/profiles/audit.json"
            },
            {
              "type": "p",
              "text": "The file must exist on every node the Pod can land on. A missing profile gives `CreateContainerError: failed to create containerd container: cannot load seccomp profile`."
            }
          ]
        },
        {
          "heading": "AppArmor — restrict files, capabilities, network per program",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "apparmor_parser -q /etc/apparmor.d/my-profile     # load on the node\naa-status | grep my-profile"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "securityContext:\n  appArmorProfile:\n    type: Localhost\n    localhostProfile: my-profile                  # profile name, not a path"
            },
            {
              "type": "p",
              "text": "Like seccomp, the profile is node-local: load it on the node first."
            }
          ]
        },
        {
          "heading": "Sandboxed runtimes",
          "blocks": [
            {
              "type": "p",
              "text": "A `RuntimeClass` selects a different runtime handler (for example gVisor's `runsc`) for a Pod:"
            },
            {
              "type": "code",
              "lang": "yaml",
              "code": "apiVersion: node.k8s.io/v1\nkind: RuntimeClass\nmetadata: {name: gvisor}\nhandler: runsc\n---\nspec:\n  runtimeClassName: gvisor"
            }
          ]
        },
        {
          "heading": "Least privilege for workloads on the node",
          "blocks": [
            {
              "type": "p",
              "text": "Avoid `hostNetwork`, `hostPID`, `hostIPC`, `hostPath` and `privileged: true`. Each of them removes one wall between the container and the node."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Kernel-level tasks are solved **on the node** named in the task — ssh there first.",
                "After loading or copying a profile, create the Pod and check it actually runs:"
              ]
            },
            {
              "type": "p",
              "text": "`k describe pod` shows profile errors in its Events."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Applying seccomp RuntimeDefault",
          "difficulty": "easy",
          "stem": "What does setting `seccompProfile.type: RuntimeDefault` on a Pod's securityContext achieve?",
          "options": [
            {
              "text": "Encrypts etcd at rest",
              "correct": false,
              "explain": "etcd encryption uses EncryptionConfiguration on kube-apiserver."
            },
            {
              "text": "Filters dangerous Linux syscalls using the container runtime's default allowlist",
              "correct": true,
              "explain": "RuntimeDefault blocks dozens of high-risk kernel syscalls without breaking normal applications."
            },
            {
              "text": "Enables SSH access to worker nodes",
              "correct": false,
              "explain": "seccomp restricts syscalls inside containers."
            },
            {
              "text": "Replaces RBAC checks",
              "correct": false,
              "explain": "seccomp operates at the Linux kernel boundary, independent of Kubernetes RBAC."
            }
          ],
          "explanation": "Enabling `seccompProfile.type: RuntimeDefault` reduces kernel attack surface and is required by the Restricted Pod Security Standard."
        }
      ],
      "localLabs": [
        {
          "slug": "host-account-lockdown",
          "title": "Reduce privileges of host accounts",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "rogue-listening-service",
          "title": "Remove an unwanted network service",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "seccomp-default-kubelet",
          "title": "Make RuntimeDefault the default seccomp profile",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "seccomp-localhost-profile",
          "title": "Apply a custom seccomp profile",
          "difficulty": "medium",
          "minutes": 8
        }
      ]
    },
    {
      "id": "linux/shell-navigation",
      "track": "LINUX",
      "trackId": "linux",
      "slug": "shell-navigation",
      "title": "Shell & Navigation",
      "weight": 8,
      "objective": "Move around the file system, find files by name, size and age, and read the manual.",
      "featured": false,
      "diagram": {
        "title": "Linux Exam & Incident Triage Flow",
        "kind": "linux",
        "steps": [
          {
            "node": "nav",
            "label": "1. Fast Context",
            "detail": "Use shell shortcuts, aliases, and Vim motions (:set nu, /, ciw, :%s) to inspect and edit manifests accurately under exam time pressure."
          },
          {
            "node": "inspect",
            "label": "2. Inspect Processes & Logs",
            "detail": "Combine ss -tulpn, ps aux, systemctl status, and journalctl -u <unit> to isolate failed services or port conflicts."
          },
          {
            "node": "pipe",
            "label": "3. Filter with Pipes",
            "detail": "Chain grep, awk, sort, uniq -c, and jq/jsonpath to extract exact signals without scrolling through thousands of lines."
          },
          {
            "node": "verify",
            "label": "4. Verify Fix",
            "detail": "Re-test service health, exit codes, and permissions before moving to the next task."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**8% of the skills assessment.** Know where you are, find what you need, and ask the system instead of guessing: every other domain builds on these few commands."
            }
          ]
        },
        {
          "heading": "Where am I, what is here",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "pwd                         # the directory you are in\ncd /var/log                 # absolute path: starts at /\ncd nginx                    # relative path: starts where you are\ncd ..                       # one level up        cd -   back to the previous directory\ncd                          # home directory      ~/x    means /home/<you>/x\nls -la                      # long format, hidden entries (names starting with a dot) included\nls -lt | head               # newest first        ls -lS   largest first      ls -ld dir   the directory itself\nls -lh /var/log/*.log       # human-readable sizes; the shell expands the pattern, not ls"
            },
            {
              "type": "p",
              "text": "Reading `ls -l`: the first character is the type (`-` file, `d` directory, `l` symbolic link), then the permissions, the link count, owner, group, size, modification time and the name."
            },
            {
              "type": "p",
              "text": "Tab completes names and shows the alternatives; it also proves that a path exists before you run anything. `Ctrl-r` searches the command history, `!$` is the last argument of the previous command."
            }
          ]
        },
        {
          "heading": "find: search by property, not by luck",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "find /opt/app -name '*.log'                       # by name; quote the pattern\nfind /opt/app -iname 'readme*'                    # ignore case\nfind /opt/app -type f -size +100k -mtime +30      # regular files, > 100 KiB, modified > 30 days ago\nfind /opt/app -type d -empty                      # empty directories\nfind /opt/app -maxdepth 1 -type f                 # do not descend\nfind /opt/app -newer /opt/app/build.stamp         # changed after that file\nfind / -name 'id_*' 2>/dev/null                   # hide \"Permission denied\"\nfind /opt/app -name '*.tmp' -exec ls -l {} +      # run a command on the results\nfind /opt/app -name '*.log' -printf '%s %TY-%Tm-%Td %p\\n' | sort -n      # size, date, path"
            },
            {
              "type": "ul",
              "items": [
                "All tests must hold (AND). `-o` is OR and needs brackets: `\\( -name '*.log' -o -name '*.txt' \\)`.",
                "Numbers: `+30` more than, `-30` less than, `30` exactly. Sizes need a unit: `k`, `M`, `G`; without"
              ]
            },
            {
              "type": "p",
              "text": "one, `-size` counts 512-byte blocks."
            },
            {
              "type": "ul",
              "items": [
                "`-type f` keeps directories and symbolic links with a matching name out of the result.",
                "The output is in no particular order: add `| sort` when an order matters."
              ]
            }
          ]
        },
        {
          "heading": "What does this name run?",
          "blocks": [
            {
              "type": "p",
              "text": "bash looks a name up in this order: **alias, function, builtin, file in `PATH`**. The first hit wins."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "type ls                     # ls is aliased to `ls --color=auto'\ntype -a kill                # every definition, in order: the builtin, then /usr/bin/kill\ntype -t cd                  # one word: alias | keyword | function | builtin | file\ntype -P python3             # the file a PATH search finds\necho \"$PATH\" | tr ':' '\\n'  # the directories, in search order\ncommand -v jq >/dev/null || echo \"jq is not installed\"       # the test for scripts"
            },
            {
              "type": "ul",
              "items": [
                "`which` is a separate program: it searches `PATH` only and knows nothing about aliases, functions"
              ]
            },
            {
              "type": "p",
              "text": "and builtins. Trust `type`."
            },
            {
              "type": "ul",
              "items": [
                "A file that is not executable is not a command, however early its directory is in `PATH`.",
                "\"It works in my shell but not in the script / in cron\": compare `type -a <name>` and `echo $PATH`"
              ]
            },
            {
              "type": "p",
              "text": "in both places. A script has no aliases, and cron has a short `PATH`."
            },
            {
              "type": "ul",
              "items": [
                "A command in the current directory needs a path: `./deploy.sh`. `.` is not in `PATH`.",
                "`\\ls` or `command ls` skips an alias for one call; `hash -r` makes bash forget remembered locations."
              ]
            }
          ]
        },
        {
          "heading": "Ask the system: --help, man, help",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "tar --help | less           # the short option list of a program\nman tar                     # the manual page; inside: /word search, n next, N previous, q quit\nman 5 crontab               # section 5 (file formats) instead of 1 (commands)\nman -k compress             # search the titles of all pages (same as apropos)\nman -l ./tool.1             # open a manual file that is not installed\nhelp cd                     # builtins (cd, type, read, test ...) are documented by bash itself"
            },
            {
              "type": "p",
              "text": "Manual pages have the same sections everywhere, which makes them fast to scan: SYNOPSIS (the forms of the call; `[x]` optional, `...` repeatable), OPTIONS, EXIT STATUS (what scripts test), ENVIRONMENT (variables that change the behaviour), FILES, EXAMPLES. Jump with `/^EXIT` instead of scrolling."
            },
            {
              "type": "p",
              "text": "An option that takes a value is searched fastest as `/^ *-s` or `/--sort`. After the first hit, `n`."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "grep --help | grep -i -- 'count'        # find the option for a job; -- ends grep's own options\nVAR=value command                       # set an environment variable for this one call only\ncommand; echo $?                        # exit status of the last command: 0 = success"
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Read the task for **absolute paths** and write results with them: `> /opt/course/x/result.txt`"
              ]
            },
            {
              "type": "p",
              "text": "works from every directory, `> result.txt` only from the right one."
            },
            {
              "type": "ul",
              "items": [
                "Quote patterns for `find` and `grep` (`'*.log'`); leave them unquoted where the shell should"
              ]
            },
            {
              "type": "p",
              "text": "expand them (`ls *.log`). Quote variables and names with spaces: `\"$f\"`."
            },
            {
              "type": "ul",
              "items": [
                "Look before you act: run `find ...` alone, read the list, then add `-delete` or `-exec`.",
                "Unknown tool? `--help` first (ten seconds), `man` and `/SECTION` second. Guessing options costs"
              ]
            },
            {
              "type": "p",
              "text": "more time than reading, and a plausible wrong output is worse than an error."
            },
            {
              "type": "ul",
              "items": [
                "`cat` the result file before you move on: it is what gets graded."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Fast command-line navigation in timed exams",
          "difficulty": "easy",
          "stem": "In a bash shell, which shortcut jumps immediately to the start of the line and which searches previous commands interactively?",
          "options": [
            {
              "text": "`Ctrl+A` (start of line) and `Ctrl+R` (reverse history search)",
              "correct": true,
              "explain": "Ctrl+A/Ctrl+E jump to line boundaries and Ctrl+R recalls long kubectl commands in seconds."
            },
            {
              "text": "`Ctrl+Z` and `Ctrl+D`",
              "correct": false,
              "explain": "Ctrl+Z suspends a process; Ctrl+D sends EOF/closes the shell."
            },
            {
              "text": "`Ctrl+C` and `Ctrl+L`",
              "correct": false,
              "explain": "Ctrl+C interrupts; Ctrl+L clears the screen."
            },
            {
              "text": "`Alt+F4` and `Tab`",
              "correct": false,
              "explain": "Alt+F4 closes desktop windows."
            }
          ],
          "explanation": "Pairing `Ctrl+A`, `Ctrl+E`, `Ctrl+R`, and `alias k=kubectl` saves minutes on every CKA/CKAD/CKS task."
        }
      ],
      "localLabs": [
        {
          "slug": "command-lookup",
          "title": "What does the shell really run?",
          "difficulty": "easy",
          "minutes": 6
        },
        {
          "slug": "find-large-logs",
          "title": "Find large, old log files",
          "difficulty": "easy",
          "minutes": 5
        },
        {
          "slug": "read-tool-manual",
          "title": "Learn an unfamiliar tool from its help and manual",
          "difficulty": "medium",
          "minutes": 8
        }
      ]
    },
    {
      "id": "linux/vim",
      "track": "LINUX",
      "trackId": "linux",
      "slug": "vim",
      "title": "Vim",
      "weight": 20,
      "objective": "Edit quickly and safely in Vim - modes, motions, search and replace, blocks and YAML indentation.",
      "featured": false,
      "diagram": {
        "title": "Linux Exam & Incident Triage Flow",
        "kind": "linux",
        "steps": [
          {
            "node": "nav",
            "label": "1. Fast Context",
            "detail": "Use shell shortcuts, aliases, and Vim motions (:set nu, /, ciw, :%s) to inspect and edit manifests accurately under exam time pressure."
          },
          {
            "node": "inspect",
            "label": "2. Inspect Processes & Logs",
            "detail": "Combine ss -tulpn, ps aux, systemctl status, and journalctl -u <unit> to isolate failed services or port conflicts."
          },
          {
            "node": "pipe",
            "label": "3. Filter with Pipes",
            "detail": "Chain grep, awk, sort, uniq -c, and jq/jsonpath to extract exact signals without scrolling through thousands of lines."
          },
          {
            "node": "verify",
            "label": "4. Verify Fix",
            "detail": "Re-test service health, exit codes, and permissions before moving to the next task."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**20% of the skills assessment.** In the Kubernetes exams every manifest is edited in a terminal under time pressure, and `vim` is the editor that is always there. You need about thirty keys."
            }
          ]
        },
        {
          "heading": "Modes: the one idea",
          "blocks": [
            {
              "type": "p",
              "text": "Vim starts in **normal mode**, where keys are commands. Esc always brings you back to it."
            },
            {
              "type": "code",
              "lang": "text",
              "code": "i  a        insert before / after the cursor         I  A     at the start / end of the line\no  O        open a new line below / above            Esc      back to normal mode\nv  V  Ctrl-v   select characters / lines / a column block\n:           command line:  :w  save    :q  quit    :wq  both    :q!  quit and discard changes"
            },
            {
              "type": "p",
              "text": "Lost? Press Esc twice, then `u` to undo or `:q!` to leave without saving. Nothing is written to disk before `:w`."
            }
          ]
        },
        {
          "heading": "Move",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "h j k l     left, down, up, right (the arrow keys work too)\nw  b        next / previous word                      0  ^  $   line start, first non-blank, line end\ngg  G       first / last line                         42G or :42    line 42\n/text       search forward, n next match, N previous  ?text         search backward\nfx          jump to the next x on this line           %             matching bracket"
            }
          ]
        },
        {
          "heading": "Edit: operator + motion",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "x  r3       delete a character / replace it by 3      cw      change to the end of the word\ndd  3dd     delete (cut) one / three lines            dw  D   delete a word / the rest of the line\nyy  3yy     yank (copy) lines                         p  P    paste below / above the cursor line\nci\"         change the text inside the quotes         dap     delete a paragraph with its blank line\n>>  <<      indent / unindent the line                J       join the next line to this one\n.           repeat the last change                    u  Ctrl-r    undo / redo"
            },
            {
              "type": "p",
              "text": "A count goes in front (`5>>`, `3dd`), and every delete is a cut: `dd`, move, `p` moves a line. The `.` key is the fastest tool there is: make a change once, go to the next place, press `.`."
            }
          ]
        },
        {
          "heading": "Search and replace",
          "blocks": [
            {
              "type": "code",
              "lang": "vim",
              "code": ":s/old/new/            \" first match on the current line\n:%s/old/new/g          \" every match in the file\n:%s/old/new/gc         \" ask at each match: y yes, n no, a all, q quit\n:10,20s/^/# /          \" lines 10 to 20: comment out\n:%s/\\<warn\\>/warning/g \" whole words only: not \"warning\", not \"prewarn\"\n:%s/= warn$/= warning/ \" anchored at the end of the line\n:g/pattern/#           \" list matching lines with numbers;  :v/pattern/#  lists the others"
            },
            {
              "type": "p",
              "text": "Look before you replace: `:g/old/#` shows what a pattern hits. One `u` undoes a whole substitute."
            }
          ]
        },
        {
          "heading": "Blocks and columns",
          "blocks": [
            {
              "type": "code",
              "lang": "text",
              "code": "V  then j/k        select lines;   > or < shifts them,  d cuts,  y copies,  . repeats the shift\nCtrl-v  5j  I# Esc   insert \"# \" in front of six lines (it appears on all lines after Esc)\nCtrl-v  5j  l  x     delete a two-column block from six lines (uncomment)\nCtrl-v  5j  $  A; Esc   append to the end of six lines\nCtrl-q             the same as Ctrl-v, for terminals in which Ctrl-v pastes"
            }
          ]
        },
        {
          "heading": "YAML: the settings that matter",
          "blocks": [
            {
              "type": "p",
              "text": "The lab host's `~/.vimrc` sets these already. On any other machine type the line after `:`, or put it into `~/.vimrc` once:"
            },
            {
              "type": "code",
              "lang": "vim",
              "code": "set tabstop=2 shiftwidth=2 expandtab autoindent"
            },
            {
              "type": "p",
              "text": "`expandtab` makes the Tab key insert spaces (YAML forbids tabs), `shiftwidth` is the step of `>>` and `<<`, and `autoindent` starts a new line at the depth of the one above."
            },
            {
              "type": "code",
              "lang": "vim",
              "code": ":set nu          \" line numbers (:set nonu)           :set list     \" show tabs as ^I (:set nolist)\n:retab           \" turn existing tabs into spaces     :set paste    \" before pasting from the clipboard\n:14,24>          \" shift lines 14-24 one level        :set nopaste  \" afterwards"
            },
            {
              "type": "p",
              "text": "Without `:set paste`, autoindent adds indentation to every pasted line and the block walks off to the right like a staircase. A key belongs to the block whose keys start in the same column: after pasting, compare the first column of the new lines with their future siblings."
            }
          ]
        },
        {
          "heading": "Recover",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "vim -r file          # load unsaved work from the swap file .file.swp after a crash\nrm .file.swp         # afterwards; Vim never removes it for you"
            },
            {
              "type": "p",
              "text": "Opening a file whose swap file exists shows `E325: ATTENTION`: `R` recovers, `D` deletes the swap file, `Q` leaves everything alone. Recovered text is on disk only after `:w`."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Stuck or unsure what you changed: Esc, `u` until it looks right, or `:q!` and open the file again.",
                "`E37: No write since last change`: Vim refuses to quit. `:wq` to keep the changes, `:q!` to drop them.",
                "\"Permission denied\" on `:w`: you needed `sudo vim`. `:w /tmp/copy`, quit, `sudo cp` it into place.",
                "The screen froze: you pressed Ctrl-s. Ctrl-q unfreezes it. Ctrl-z suspended Vim: `fg` brings it back.",
                "Copy existing blocks (`V`, `y`, `p`) and change the values instead of typing YAML from memory.",
                "After editing a manifest, read the left edge of the file once from top to bottom: wrong depth"
              ]
            },
            {
              "type": "p",
              "text": "shows there, and `:set list` shows a tab that slipped in."
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Clean YAML indentation and bulk replace in Vim",
          "difficulty": "easy",
          "stem": "Which Vim Ex command replaces every occurrence of `nginx:1.25` with `nginx:1.27` across an entire manifest file?",
          "options": [
            {
              "text": "`:%s/nginx:1.25/nginx:1.27/g`",
              "correct": true,
              "explain": "`%` targets all lines, `s` substitutes, and `g` replaces every match on each line."
            },
            {
              "text": "`:wq! nginx:1.27`",
              "correct": false,
              "explain": "`:wq!` writes and quits; it does not substitute text."
            },
            {
              "text": "`:set paste`",
              "correct": false,
              "explain": "`:set paste` prevents auto-indent corruption when pasting YAML, but does not substitute text."
            },
            {
              "text": "`dd`",
              "correct": false,
              "explain": "`dd` deletes the current line."
            }
          ],
          "explanation": "Use `:set nu`, `:set ts=2 sw=2 et`, and `:%s/old/new/g` for fast, error-free YAML edits."
        }
      ],
      "localLabs": [
        {
          "slug": "vim-block-edit",
          "title": "Switch a server pool by editing columns",
          "difficulty": "medium",
          "minutes": 6
        },
        {
          "slug": "vim-first-edit",
          "title": "Change one setting and save",
          "difficulty": "easy",
          "minutes": 3
        },
        {
          "slug": "vim-fix-deployment",
          "title": "Fix a Deployment manifest before it is applied",
          "difficulty": "hard",
          "minutes": 9
        },
        {
          "slug": "vim-recover-swap",
          "title": "Recover unsaved work from a swap file",
          "difficulty": "medium",
          "minutes": 5
        },
        {
          "slug": "vim-reorder-stages",
          "title": "Put the pipeline stages in order",
          "difficulty": "medium",
          "minutes": 6
        },
        {
          "slug": "vim-replace-level",
          "title": "Replace a value without touching its look-alikes",
          "difficulty": "medium",
          "minutes": 5
        }
      ]
    },
    {
      "id": "linux/pipes-transformations",
      "track": "LINUX",
      "trackId": "linux",
      "slug": "pipes-transformations",
      "title": "Pipes & Transformations",
      "weight": 12,
      "objective": "Combine sort, uniq, cut, tr, sed, awk and jq into pipelines; redirect input and output.",
      "featured": false,
      "diagram": {
        "title": "Linux Exam & Incident Triage Flow",
        "kind": "linux",
        "steps": [
          {
            "node": "nav",
            "label": "1. Fast Context",
            "detail": "Use shell shortcuts, aliases, and Vim motions (:set nu, /, ciw, :%s) to inspect and edit manifests accurately under exam time pressure."
          },
          {
            "node": "inspect",
            "label": "2. Inspect Processes & Logs",
            "detail": "Combine ss -tulpn, ps aux, systemctl status, and journalctl -u <unit> to isolate failed services or port conflicts."
          },
          {
            "node": "pipe",
            "label": "3. Filter with Pipes",
            "detail": "Chain grep, awk, sort, uniq -c, and jq/jsonpath to extract exact signals without scrolling through thousands of lines."
          },
          {
            "node": "verify",
            "label": "4. Verify Fix",
            "detail": "Re-test service health, exit codes, and permissions before moving to the next task."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**12% of the skills assessment.** Small tools that each do one thing, connected so that the output of one is the input of the next. Build a pipeline one stage at a time and look at the output after each."
            }
          ]
        },
        {
          "heading": "Streams and redirection",
          "blocks": [
            {
              "type": "p",
              "text": "Every command has one input and two outputs: stdin (0), stdout (1) for results, stderr (2) for complaints."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "cmd > out.txt                 # stdout to a file (replaces it); >> appends\ncmd > out.txt 2> err.txt      # stderr has its own operator: each stream to its own file\ncmd > all.txt 2>&1            # both into one file: \"2 goes where 1 goes now\", so the order matters\ncmd 2>/dev/null               # throw the complaints away\ncmd < in.txt                  # the file becomes stdin\ncmd1 | cmd2                   # stdout of cmd1 becomes stdin of cmd2; stderr still goes to the terminal\ncmd | tee out.txt             # see the output and save it (tee -a appends)\necho \"$?\"                     # exit code of the last command: 0 = success. Read it at once"
            },
            {
              "type": "ul",
              "items": [
                "After a pipeline, `$?` belongs to the **last** command. All codes: `\"${PIPESTATUS[@]}\"`.",
                "`sort file > file` empties the file before `sort` reads it. Write to another file, then `mv`.",
                "`sudo echo x > /etc/file` fails: the redirection is done by your shell. Use `echo x | sudo tee /etc/file`."
              ]
            },
            {
              "type": "p",
              "text": "A here-document feeds lines to stdin; quote the delimiter to keep `$` literal:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "cat > app.conf <<'EOF'\npath = $HOME/app\nEOF"
            }
          ]
        },
        {
          "heading": "Count and rank: sort, uniq, cut, tr, wc",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "sort -n file                  # numeric; -r reverse; -u unique; -k2,2 by field 2; -t: sets the separator\nsort | uniq -c | sort -rn     # THE ranking idiom: uniq only merges neighbours, so sort first\ncut -d: -f1,7 /etc/passwd     # fields 1 and 7, separator \":\" (exactly one character)\ntr -s ' ' | cut -d' ' -f3     # squeeze runs of blanks first, or cut counts empty fields\ntr 'a-z' 'A-Z'                # translate characters; tr -d '\\r' deletes them\nwc -l                         # count lines; head -n 5 keeps the first five"
            }
          ]
        },
        {
          "heading": "awk: fields, conditions, sums",
          "blocks": [
            {
              "type": "p",
              "text": "awk splits each line at blanks into `$1`, `$2`, ... (`$0` is the line, `NF` the number of fields)."
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "awk '{print $1, $7}' access.log                       # columns\nawk '$9 >= 500 {print $7}' access.log                 # condition on a FIELD, not on the whole line\nawk -F: '$3 >= 1000 {print $1}' /etc/passwd           # another separator\nawk '$9 == 200 {sum += $10} END {print sum}' access.log        # add up a column\nawk '{count[$1]++} END {for (k in count) print count[k], k}'   # count per key"
            },
            {
              "type": "p",
              "text": "Count the fields on one sample line first: `head -1 file | awk '{print $7, $9}'`. Text that only looks like the field (`grep 500`) also matches paths, sizes and timestamps."
            }
          ]
        },
        {
          "heading": "sed: substitute, delete, insert",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "sed 's/old/new/' file              # first match in each line, result to stdout; s/old/new/g every match\nsed -n '10,20p' file               # print lines 10 to 20 only\nsed '/^#/d' file                   # delete lines that match\nsed '/^listen/s/80/8080/' file     # substitute only on lines that match the address\nsed '/^port/i # added' file        # insert a line before the match (a appends after it)\nsed -i 's|/old/path|/new/path|g' file   # edit the file in place; any delimiter works"
            },
            {
              "type": "p",
              "text": "`.` matches any character: write `\\.` for a dot. Run without `-i` first, or keep a copy with `-i.bak`."
            }
          ]
        },
        {
          "heading": "Many files: find, xargs, command substitution",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "find . -name '*.conf' -print0 | xargs -0 sed -i 's/old/new/g'   # safe for blanks and quotes in names\nfind . -name '*.conf' -exec grep -l old {} +                    # the same without xargs\ntoday=$(date +%F); tar czf \"backup-$today.tgz\" conf/            # $(...) inserts a command's output"
            },
            {
              "type": "p",
              "text": "Plain `find | xargs` and `for f in $(find ...)` split names at blanks. Always `-print0 | xargs -0`."
            }
          ]
        },
        {
          "heading": "Compare: diff",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "diff -u old.conf new.conf          # - lines only in the first file, + lines only in the second\ndiff -uwB a b                      # ignore blanks (-w) and blank lines (-B)\ndiff <(sort a) <(sort b)           # compare the OUTPUT of two commands: normalise, then diff"
            }
          ]
        },
        {
          "heading": "JSON: jq",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "jq . file.json                                  # pretty-print; jq '.items | length' counts\njq -r '.items[].metadata.name' pods.json        # -r: raw strings, ready for sort, uniq, wc\njq -r '.items[] | select(.status.phase != \"Running\") | \"\\(.metadata.namespace)/\\(.metadata.name)\"' pods.json\njq '[.items[].status.containerStatuses[]?.restartCount] | add' pods.json   # collect numbers, add them"
            },
            {
              "type": "p",
              "text": "`.a[]` walks an array, `select()` filters, `\"\\(...)\"` builds text, `[]?` and `// 0` survive missing fields. With a cluster: `kubectl get pods -A -o json | jq -r '...'`."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Build left to right: run the first stage, look, add `| next`, look again. Add `| head` while testing.",
                "Read the required output format twice: order, separator, one item per line. Then `cat` your file.",
                "Select by field or by file name first, then transform. Never edit what you have not listed.",
                "Results go to a new file. The input stays untouched until you have looked at the result."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Counting top error sources with Unix pipes",
          "difficulty": "easy",
          "stem": "Why must `sort` run BEFORE `uniq -c` when counting duplicate lines from an access log?",
          "options": [
            {
              "text": "`uniq` only collapses adjacent identical lines",
              "correct": true,
              "explain": "Without sorting first, identical lines separated by other entries are counted separately."
            },
            {
              "text": "`uniq` deletes unsorted files",
              "correct": false,
              "explain": "`uniq` reads stdin/files without modifying them."
            },
            {
              "text": "`sort` converts JSON to YAML",
              "correct": false,
              "explain": "`sort` only orders lines."
            },
            {
              "text": "`uniq -c` requires root privileges otherwise",
              "correct": false,
              "explain": "`uniq` runs unprivileged."
            }
          ],
          "explanation": "The classic SRE frequency pipeline is `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -10`."
        }
      ],
      "localLabs": [
        {
          "slug": "access-log-report",
          "title": "Rank the failing paths in an access log",
          "difficulty": "medium",
          "minutes": 6
        },
        {
          "slug": "bulk-edit-spaced-names",
          "title": "Edit many files whose names contain blanks",
          "difficulty": "medium",
          "minutes": 7
        },
        {
          "slug": "config-drift",
          "title": "Find and repair configuration drift",
          "difficulty": "medium",
          "minutes": 8
        },
        {
          "slug": "jq-pod-summary",
          "title": "Summarise a cluster snapshot with jq",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "split-output-streams",
          "title": "Separate output, errors and the exit code",
          "difficulty": "easy",
          "minutes": 4
        }
      ]
    },
    {
      "id": "linux/incident-troubleshooting",
      "track": "LINUX",
      "trackId": "linux",
      "slug": "incident-troubleshooting",
      "title": "Incident Troubleshooting",
      "weight": 8,
      "objective": "Put it together under time pressure - full disks, runaway processes, broken configuration.",
      "featured": false,
      "diagram": {
        "title": "Linux Exam & Incident Triage Flow",
        "kind": "linux",
        "steps": [
          {
            "node": "nav",
            "label": "1. Fast Context",
            "detail": "Use shell shortcuts, aliases, and Vim motions (:set nu, /, ciw, :%s) to inspect and edit manifests accurately under exam time pressure."
          },
          {
            "node": "inspect",
            "label": "2. Inspect Processes & Logs",
            "detail": "Combine ss -tulpn, ps aux, systemctl status, and journalctl -u <unit> to isolate failed services or port conflicts."
          },
          {
            "node": "pipe",
            "label": "3. Filter with Pipes",
            "detail": "Chain grep, awk, sort, uniq -c, and jq/jsonpath to extract exact signals without scrolling through thousands of lines."
          },
          {
            "node": "verify",
            "label": "4. Verify Fix",
            "detail": "Re-test service health, exit codes, and permissions before moving to the next task."
          }
        ]
      },
      "sections": [
        {
          "heading": "Overview",
          "blocks": [
            {
              "type": "p",
              "text": "**8% of the skills assessment.** No new commands here: the tasks combine what you already know, under time pressure. What counts is the order of your steps, and that you do not make it worse."
            }
          ]
        },
        {
          "heading": "A fixed order: look, narrow down, change one thing, verify",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "df -h; df -i                             # full disk? out of inodes?\nfree -m; uptime                          # memory, load\nps aux --sort=-%mem | head               # what runs, what is big\nss -ltn                                  # what listens\ntail -n 50 /var/log/app/app.log          # what does the service itself say?"
            },
            {
              "type": "p",
              "text": "Change one thing at a time and test after each change. A service stops at the first error it meets, so the second problem only becomes visible once the first is fixed: start, read the log, fix, start again."
            }
          ]
        },
        {
          "heading": "\"No space left on device\": two budgets",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "df -h /srv/data                          # blocks: Use%\ndf -i /srv/data                          # inodes: IUse%; 100% = no new file, whatever df -h says\ndu -xh --max-depth=1 /srv/data | sort -h # which directory occupies the space\ndu -a /srv/data | sort -rn | head        # ... down to single files\nfind /srv/data -xdev -type f -printf '%h\\n' | sort | uniq -c | sort -rn | head   # files per directory"
            },
            {
              "type": "ul",
              "items": [
                "`ls -l` shows the **length** of a file, `du` and `ls -s` what it **occupies**. A sparse file"
              ]
            },
            {
              "type": "p",
              "text": "(database image, VM disk) can be gigabytes long and use nothing: deleting it frees nothing."
            },
            {
              "type": "ul",
              "items": [
                "Thousands of empty files use no space and one inode each: `du` does not see them, the count does.",
                "A deleted file that a process still holds open keeps its space until the process ends"
              ]
            },
            {
              "type": "p",
              "text": "(`lsof +L1` lists them): restart the process or truncate with `: > file`."
            },
            {
              "type": "p",
              "text": "Clean up by a test, and look before you delete:"
            },
            {
              "type": "code",
              "lang": "bash",
              "code": "find /srv/data/cache -type f -mtime +7 | wc -l      # first: what would go?\nfind /srv/data/cache -type f -mtime +7 -delete      # then delete; -delete comes LAST"
            },
            {
              "type": "p",
              "text": "`-mtime +7` is \"more than 7 days\", `-mtime 7` exactly 7. `rm dir/*` skips hidden files and fails with \"Argument list too long\" when there are too many; `find` has neither problem."
            }
          ]
        },
        {
          "heading": "A service that fails after a change: log, diff, permissions",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "tail -n 20 var/log/app.log               # 1. the first ERROR after the last \"starting\"\ndiff app.conf.bak app.conf               # 2. what did the change really change?\nls -l etc/secret.token; id appuser       # 3. may the service account do what it needs?\nsudo -u appuser head -c 1 etc/secret.token          # test as the user the service runs as"
            },
            {
              "type": "ul",
              "items": [
                "Fix the line that is wrong, not the whole file: restoring the backup also undoes what the"
              ]
            },
            {
              "type": "p",
              "text": "change was made for."
            },
            {
              "type": "ul",
              "items": [
                "\"Permission denied\" for a service: give **that account** the access (`chown`, or `chgrp` with"
              ]
            },
            {
              "type": "p",
              "text": "mode 640). `chmod 777`, `644` on a secret, or running the service as root hide the problem and create a worse one."
            },
            {
              "type": "ul",
              "items": [
                "A missing directory in an error message is usually a typo in the path, not a directory to create."
              ]
            }
          ]
        },
        {
          "heading": "One request, several logs",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "grep ORD-7731 gateway.log                # from what the customer knows to the request id\ngrep -hw 7f3a9c *.log                    # every line of that request; -h no file names, -w whole word\ngrep -hw 7f3a9c *.log | sort             # in time order, if all lines start with the same timestamp format\njq -c 'select(.request_id == \"7f3a9c\")' orders.log  # JSON logs: select by field"
            },
            {
              "type": "p",
              "text": "Read along the call chain. \"upstream failed\" and \"service X returned 504\" are messengers; the origin is the deepest service that reports an error **of its own**. Without `-w`, a short id also matches inside longer strings and foreign lines slip into the trace."
            }
          ]
        },
        {
          "heading": "Collecting evidence: a support bundle",
          "blocks": [
            {
              "type": "code",
              "lang": "bash",
              "code": "stage=$(mktemp -d)\ntar -cf - --exclude='*.key' --exclude='*.env' app/etc app/log/app.log | tar -xpf - -C \"$stage\"\nsed -i 's/^db_password *=.*/db_password = REDACTED/' \"$stage/app/etc/app.conf\"     # redact the COPY\ntar -czf bundle.tar.gz -C \"$stage\" app   # -C: members are called app/..., not /tmp/...\ntar -tzvf bundle.tar.gz                  # list: paths, modes\ntar -xzOf bundle.tar.gz | grep -a -i -e password -e 'PRIVATE KEY'    # search everything inside"
            },
            {
              "type": "p",
              "text": "Name the directory (`app/etc`), not `app/etc/*`: the pattern skips hidden files. Copy with `cp -a`, `rsync -a` or a tar pipe; plain `cp -r` loses modes and times."
            }
          ]
        },
        {
          "heading": "Habits that save points",
          "blocks": [
            {
              "type": "ul",
              "items": [
                "Evidence first: note `wc -l` of a log before you start, copy before you edit"
              ]
            },
            {
              "type": "p",
              "text": "(`cp -p app.conf app.conf.$(date +%s)`), filter logs into a new file, never in place."
            },
            {
              "type": "ul",
              "items": [
                "Never delete what you have not listed. Run the `find` without `-delete`, the `rm` as `ls` first.",
                "The quick fix is graded too: `rm -rf` of the directory, `chmod 777`, an emptied log or a service"
              ]
            },
            {
              "type": "p",
              "text": "started as root make the symptom disappear and fail the task."
            },
            {
              "type": "ul",
              "items": [
                "Verify like the user: the health URL answers, the file can be created, the bundle unpacks. A"
              ]
            },
            {
              "type": "p",
              "text": "command that printed no error has proven nothing yet."
            },
            {
              "type": "ul",
              "items": [
                "Write down cause and fix in one sentence each. If you cannot, you have not found the cause."
              ]
            }
          ]
        }
      ],
      "quizzes": [
        {
          "title": "Checking which process holds a TCP port",
          "difficulty": "easy",
          "stem": "A service fails to bind port `8080` with `address already in use`. Which single command shows listening TCP/UDP sockets with numeric ports and owning processes?",
          "options": [
            {
              "text": "`ss -tulpn`",
              "correct": true,
              "explain": "`ss -tulpn` lists TCP/UDP listening sockets with process names/PIDs and numeric ports."
            },
            {
              "text": "`df -h`",
              "correct": false,
              "explain": "`df -h` reports filesystem disk usage."
            },
            {
              "text": "`chmod 600 /etc/hosts`",
              "correct": false,
              "explain": "`chmod` changes file permissions."
            },
            {
              "text": "`uptime`",
              "correct": false,
              "explain": "`uptime` shows system load averages."
            }
          ],
          "explanation": "Reach for `ss -tulpn`, `systemctl status`, and `journalctl -xeu <service>` first when triaging service startup failures."
        }
      ],
      "localLabs": [
        {
          "slug": "broken-after-deploy",
          "title": "Down since last night's change",
          "difficulty": "hard",
          "minutes": 10
        },
        {
          "slug": "disk-full-or-inodes",
          "title": "No space left on device",
          "difficulty": "medium",
          "minutes": 9
        },
        {
          "slug": "support-bundle",
          "title": "A support bundle without the secrets",
          "difficulty": "medium",
          "minutes": 10
        },
        {
          "slug": "trace-request-id",
          "title": "Follow one request through three logs",
          "difficulty": "easy",
          "minutes": 7
        }
      ]
    }
  ],
  "config": {
    "repoUrl": "https://github.com/Mistral-valaise/kubedojo",
    "hostedLabsIssueUrl": "https://github.com/Mistral-valaise/kubedojo/issues/16",
    "brevoFormUrl": ""
  }
};
