import { container, deploy, get, patch, service } from "./kube";
import { filesFor } from "./linux";
import type { Seed, SimState } from "./model";

const image = "nginx:1.27-alpine";
const readinessProbe = { httpGet: { path: "/ready", port: 8080 }, periodSeconds: 5 };
const livenessProbe = { tcpSocket: { port: 8080 }, initialDelaySeconds: 10, periodSeconds: 10 };
const pods = (s: SimState, name: string) => get(s, "deploy/" + name, "spec.replicas");
const routed = (s: SimState) =>
  get(s, "svc/orders", "spec.selector.tier") === "api" &&
  get(s, "svc/orders", "spec.selector.app") === "orders" &&
  Object.keys((get(s, "svc/orders", "spec.selector") ?? {}) as object).length === 2;
const canary = (s: SimState) => pods(s, "shop-canary") === 1 && pods(s, "shop-stable") === 4;
const labs: Omit<Seed, "track">[] = [
  {
    id: "blue-green-switch",
    ns: "app-gecko",
    title: "Switch from blue to green",
    minutes: 5,
    task: "A new api-green Deployment is staged at zero replicas. Scale it to 3, then move Service api to app=api,color=green. Keep all three blue Pods running for rollback.",
    resources: {
      "deploy/api-blue": deploy("api", "httpd:2.4-alpine", 3, {}, {}, { app: "api", color: "blue" }),
      "deploy/api-green": deploy("api", image, 0, {}, {}, { app: "api", color: "green" }),
      "svc/api": service({ app: "api", color: "blue" }),
    },
    hints: [
      "Compare the color labels on both Pod templates.",
      "Scale api-green, then change the Service selector with kubectl set selector.",
    ],
    solution: [
      "kubectl scale deployment/api-green --replicas=3",
      "kubectl set selector service/api app=api,color=green",
    ],
    criteria: [
      [
        "Green capacity",
        "Prepare three green replicas.",
        (s) => pods(s, "api-green") === 3,
        (s) => String(pods(s, "api-green")) + " Pods",
      ],
      [
        "Live route",
        "Select only the green API with both labels.",
        (s) => get(s, "svc/api", "spec.selector.app") === "api" && get(s, "svc/api", "spec.selector.color") === "green",
        (s) => String(get(s, "svc/api", "spec.selector.color")),
      ],
      ["Rollback", "Keep blue at full capacity.", (s) => pods(s, "api-blue") === 3],
    ],
  },
  {
    id: "canary-deployment",
    ns: "app-ferret",
    title: "Send one fifth to the canary",
    minutes: 5,
    task: "Deployments shop-stable and shop-canary already share the shop Service. Set APP_VERSION=v2 on the canary. Distribute five replicas so the canary supplies 20% of endpoints. Leave stable on v1 and the Service unchanged.",
    resources: {
      "deploy/shop-stable": deploy("shop", image, 5, { env: [{ name: "APP_VERSION", value: "v1" }] }),
      "deploy/shop-canary": deploy("shop", image, 0, { env: [{ name: "APP_VERSION", value: "v1" }] }),
      "svc/shop": service({ app: "shop" }),
    },
    hints: [
      "With five endpoints, each one represents one fifth of capacity.",
      "Use set env on the canary and scale both Deployments.",
    ],
    solution: [
      "kubectl set env deploy/shop-canary APP_VERSION=v2",
      "kubectl scale deploy/shop-canary --replicas=1",
      "kubectl scale deploy/shop-stable --replicas=4",
    ],
    criteria: [
      [
        "Version",
        "Change the environment on the canary alone.",
        (s) =>
          container(s, "shop-canary", "env.0.value") === "v2" && container(s, "shop-stable", "env.0.value") === "v1",
      ],
      [
        "Distribution",
        "One canary plus four stable Pods gives the intended ratio.",
        canary,
        (s) => pods(s, "shop-canary") + " canary · " + pods(s, "shop-stable") + " stable",
      ],
      [
        "Service",
        "The shared selector must include both releases.",
        (s) => JSON.stringify(get(s, "svc/shop", "spec.selector")) === '{"app":"shop"}',
      ],
    ],
  },
  {
    id: "cronjob-schedule-limits",
    ns: "app-beaver",
    title: "Prevent overlapping reports",
    minutes: 4,
    task: "CronJob report-sync must run every 15 minutes. Skip a new run when the previous one is active and abandon starts delayed by more than 45 seconds. Edit only the scheduling fields.",
    resources: {
      "cronjob/report-sync": {
        spec: { schedule: "0 * * * *", concurrencyPolicy: "Allow", startingDeadlineSeconds: 300 },
      },
    },
    hints: [
      "Inspect kubectl get cronjob report-sync for the existing fields.",
      "The first cron field represents minutes. Forbid skips overlapping runs.",
    ],
    solution: [
      patch("cronjob/report-sync", {
        spec: { schedule: "*/15 * * * *", concurrencyPolicy: "Forbid", startingDeadlineSeconds: 45 },
      }),
    ],
    criteria: [
      [
        "Schedule",
        "Every quarter hour starts at minute zero.",
        (s) => ["*/15 * * * *", "0,15,30,45 * * * *"].includes(String(get(s, "cronjob/report-sync", "spec.schedule"))),
        (s) => String(get(s, "cronjob/report-sync", "spec.schedule")),
      ],
      [
        "Concurrency",
        "Forbid avoids overlapping Jobs.",
        (s) => get(s, "cronjob/report-sync", "spec.concurrencyPolicy") === "Forbid",
      ],
      [
        "Deadline",
        "startingDeadlineSeconds limits the delay before launch.",
        (s) => get(s, "cronjob/report-sync", "spec.startingDeadlineSeconds") === 45,
      ],
    ],
  },
  {
    id: "job-parallel-completions",
    ns: "app-bobcat",
    title: "Tune the thumbnail queue",
    minutes: 4,
    task: "The suspended thumbnailer Job already requires six successful completions. Set three parallel workers, allow two failed retries and resume the Job. Preserve the completion count.",
    resources: { "job/thumbnailer": { spec: { suspend: true, completions: 6, parallelism: 1, backoffLimit: 6 } } },
    hints: [
      "Inspect the Job spec with kubectl get job thumbnailer.",
      "Patch parallelism, backoffLimit and suspend. Boolean false needs no quotes.",
    ],
    solution: [patch("job/thumbnailer", { spec: { parallelism: 3, backoffLimit: 2, suspend: false } })],
    criteria: [
      ["Workers", "parallelism caps simultaneous Pods.", (s) => get(s, "job/thumbnailer", "spec.parallelism") === 3],
      [
        "Retries",
        "backoffLimit controls the failure budget.",
        (s) => get(s, "job/thumbnailer", "spec.backoffLimit") === 2,
      ],
      [
        "Queue",
        "Resume the Job with all six completions required.",
        (s) =>
          get(s, "job/thumbnailer", "spec.suspend") === false && get(s, "job/thumbnailer", "spec.completions") === 6,
      ],
    ],
  },
  {
    id: "service-selector-fix",
    ns: "app-skunk",
    title: "Remove workers from the HTTP route",
    minutes: 5,
    task: "Service orders fails intermittently. Inspect the Pod labels on Deployments api and worker. Retain the app=orders selector and narrow it with tier so only API Pods receive requests. Preserve two replicas of each Deployment.",
    resources: {
      "deploy/api": deploy("api", image, 2, {}, {}, { app: "orders", tier: "api" }),
      "deploy/worker": deploy("worker", "busybox:1.36", 2, {}, {}, { app: "orders", tier: "worker" }),
      "svc/orders": service({ app: "orders" }),
    },
    status: (s) => (routed(s) ? "orders → API only" : "Inspect the Service selector against the Pod templates."),
    hints: [
      "Both templates share the app label. Look for the key that differs.",
      "kubectl set selector service NAME key=value,key=value replaces the selector.",
    ],
    solution: ["kubectl get deployments", "kubectl set selector service orders app=orders,tier=api"],
    criteria: [
      [
        "Routing",
        "Select both app and tier.",
        routed,
        (s) => JSON.stringify(get(s, "svc/orders", "spec.selector")) ?? "No selector",
      ],
      [
        "Workloads",
        "Keep both workload pools at their original size.",
        (s) => pods(s, "api") === 2 && pods(s, "worker") === 2,
      ],
    ],
  },
  {
    id: "configmap-env-volume",
    ns: "app-ocelot",
    title: "Inject the upstream settings",
    minutes: 5,
    task: "Create ConfigMap gateway-config containing UPSTREAM_HOST=orders.app-ocelot.svc and UPSTREAM_TIMEOUT=15. Load both as environment variables with the same names on Deployment gateway using ConfigMap key references.",
    resources: { "deploy/gateway": deploy("gateway", image) },
    hints: [
      "Use kubectl create configmap with one --from-literal=KEY=VALUE flag per key.",
      "kubectl set env deploy/NAME --from=configmap/NAME imports both keys.",
    ],
    solution: [
      "kubectl create configmap gateway-config --from-literal=UPSTREAM_HOST=orders.app-ocelot.svc --from-literal=UPSTREAM_TIMEOUT=15",
      "kubectl set env deploy/gateway --from=configmap/gateway-config",
    ],
    criteria: [
      [
        "ConfigMap",
        "Store both literal values as strings.",
        (s) =>
          get(s, "cm/gateway-config", "data.UPSTREAM_HOST") === "orders.app-ocelot.svc" &&
          get(s, "cm/gateway-config", "data.UPSTREAM_TIMEOUT") === "15",
      ],
      [
        "Environment",
        "Each variable should reference the matching ConfigMap key.",
        (s) =>
          ["UPSTREAM_HOST", "UPSTREAM_TIMEOUT"].every((key) =>
            [0, 1].some(
              (i) =>
                container(s, "gateway", "env." + i + ".name") === key &&
                container(s, "gateway", "env." + i + ".valueFrom.configMapKeyRef.name") === "gateway-config" &&
                container(s, "gateway", "env." + i + ".valueFrom.configMapKeyRef.key") === key,
            ),
          ),
      ],
    ],
  },
  {
    id: "debug-misconfigured-pod",
    ns: "app-moose",
    title: "Find the missing orders config",
    minutes: 5,
    task: "Read the last log line from Pod orders-0 and save it verbatim in root-cause. Deployment orders mounts app.conf in /etc/orders. Correct CONFIG_FILE and restore two replicas.",
    resources: {
      "pod/orders-0": { logs: "orders-api starting\nFATAL: config file /etc/orders/orders.conf not found" },
      "deploy/orders": deploy("api", "busybox:1.36", 1, {
        env: [{ name: "CONFIG_FILE", value: "/etc/orders/orders.conf" }],
      }),
    },
    commands: ["tail"],
    hints: [
      "Pipe kubectl logs orders-0 into tail -n 1.",
      "set env updates CONFIG_FILE on the Deployment. Scale separately.",
    ],
    solution: [
      "kubectl logs orders-0 | tail -n 1 > root-cause",
      "kubectl set env deploy/orders CONFIG_FILE=/etc/orders/app.conf",
      "kubectl scale deploy/orders --replicas=2",
    ],
    criteria: [
      [
        "Incident log",
        "Record the original failure line.",
        (s) =>
          filesFor("debug-misconfigured-pod")(s, "root-cause") ===
          "FATAL: config file /etc/orders/orders.conf not found",
      ],
      [
        "Mount path",
        "The filename must match the mounted key.",
        (s) => container(s, "orders", "env.0.value") === "/etc/orders/app.conf",
      ],
      ["Capacity", "Run two copies of the repaired Deployment.", (s) => pods(s, "orders") === 2],
    ],
  },
  {
    id: "liveness-readiness-probes",
    ns: "app-koala",
    title: "Gate traffic during warm-up",
    minutes: 7,
    task: "For container web in Deployment shop, add HTTP readiness on /ready port 8080 every 5 seconds and TCP liveness on 8080 every 10 seconds after a 10-second delay. Preserve the image. Use a strategic patch to merge by container name.",
    resources: { "deploy/shop": deploy("web", image, 3) },
    hints: [
      "The probes belong in spec.template.spec.containers next to name and image.",
      "Use kubectl patch deploy/shop -p with a JSON containers array containing name web, readinessProbe.httpGet and livenessProbe.tcpSocket.",
    ],
    solution: [
      `kubectl patch deploy/shop -p '${JSON.stringify({ spec: { template: { spec: { containers: [{ name: "web", readinessProbe, livenessProbe }] } } } })}'`,
    ],
    criteria: [
      [
        "Ready",
        "HTTP readiness gates Service traffic.",
        (s) =>
          container(s, "shop", "readinessProbe.httpGet.path") === "/ready" &&
          container(s, "shop", "readinessProbe.httpGet.port") === 8080 &&
          container(s, "shop", "readinessProbe.periodSeconds") === 5,
      ],
      [
        "Alive",
        "Use a TCP socket, periodSeconds and initialDelaySeconds.",
        (s) =>
          container(s, "shop", "livenessProbe.tcpSocket.port") === 8080 &&
          container(s, "shop", "livenessProbe.periodSeconds") === 10 &&
          container(s, "shop", "livenessProbe.initialDelaySeconds") === 10,
      ],
      ["Image", "Strategic patches merge containers by name.", (s) => container(s, "shop", "image") === image],
    ],
  },
];
export const ckad: Seed[] = labs.map((l) => ({ ...l, track: "ckad" }));
