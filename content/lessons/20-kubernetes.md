---
id: kubernetes
title: Kubernetes
group: Kubernetes
order: 20
level: intermediate → advanced
time: 14h
summary: Kubernetes runs your containers across many machines and keeps them healthy, scaled and reachable by continuously matching the state you declare in YAML.
clear: true
---
## Overview
Kubernetes (K8s, started at Google, now a CNCF project) is a container orchestrator. Docker answers "how do I build and run one container on one machine". Kubernetes answers "how do I run hundreds of containers across many machines, replace the ones that die, add more when traffic grows, update them without downtime, and let them find each other". You describe the **desired state** in YAML (for example "3 copies of this image, reachable on port 80") and a set of controllers works non-stop to make reality match.

In the DevOps pipeline it sits at the end of the delivery chain: code is committed, CI builds and scans an image, the image goes to a registry, and a deploy step (a pipeline running `kubectl apply`, Helm, or a GitOps tool such as Argo CD) tells the cluster to run the new version. Monitoring (Prometheus, Grafana) then watches the cluster. Terraform or a cloud provider creates the cluster itself; Kubernetes runs what is inside it.

After this lesson you will be able to explain the architecture and trace what happens when you create a pod, write Deployments, Services, ConfigMaps, Secrets, Ingress and PersistentVolumeClaims by hand, run a full app on a free local cluster (minikube or kind on your 16 GB Ubuntu machine), debug the common failure states, and apply the basic security controls (RBAC, securityContext, NetworkPolicy, Secret handling) that every production cluster needs.

**You will be able to:**
- Explain desired state, controllers and the control plane and worker node components.
- Run an app with Pods, Deployments, Services, ConfigMaps, Secrets, probes and resource limits.
- Expose, store, scale and secure workloads with Ingress, PVCs, HPA, RBAC and NetworkPolicy.
- Debug a broken workload in order: status, events, logs, shell.

**Before you start:** You can run and build containers ([Docker](#docker)) and know basic YAML. Container isolation ideas from [Containers From Scratch](#containers-scratch) help.

## Why it matters
**Before:** your app is a handful of containers started with `docker compose` or `docker run` on one server. The backend crashes at night and the site stays down until a person notices and restarts it. Traffic grows from 1,000 to 50,000 users and someone has to start more copies and put a load balancer in front by hand. Services hard-code IPs and ports, one memory-hungry container can starve its neighbours on the same host, and a deploy means downtime.

**After:** you declare "run 3 backends, restart them if the health check fails, spread them over the nodes, add up to 10 when CPU passes 70 percent". A crashed pod is replaced in seconds, a dead node's pods are rescheduled elsewhere, a new image rolls out one pod at a time with an instant rollback, and every service is reachable at a stable DNS name no matter how many pods stand behind it.

**Real-world example:** a Nigerian fintech runs a payments API as 6 pods on 3 nodes. A node fails during a salary-day peak. The controller sees 2 pods missing, the scheduler places 2 replacements on healthy nodes, the Service stops routing to the dead pods through readiness checks, and customers never see an outage. With plain Docker on one VM, the whole API would have been down until an engineer woke up.

Honest caveat: Kubernetes is not a silver bullet. It has a large learning curve and attack surface, and a database does not magically become scalable just because it runs in a pod. For a single small app, Compose on one VM is often the right answer.

## Diagram
```mermaid
flowchart LR
    U["You: kubectl apply"] --> API["API server"]
    API <--> ETCD[("etcd: cluster state")]
    CM["Controller manager"] -->|"sees desired not equal actual"| API
    SCH["Scheduler"] -->|"picks a node for new pods"| API
    API --> KL["kubelet on worker node"]
    KL --> RT["Container runtime: containerd"]
    RT --> POD["Pod with your container"]
    KP["kube-proxy"] --> POD
    SVC["Service: stable IP and DNS"] --> KP
    ING["Ingress controller"] --> SVC
    USER["Users"] --> ING
```

## Core concepts
### Desired state and the control loop
Everything in Kubernetes is an **object** with a `spec` (what you want) and a `status` (what exists). A **controller** is a loop that compares the two and acts until they match. If you ask for 3 replicas and one pod dies, the loop notices 2 is not 3 and creates one more. Analogy: a thermostat. You set 21 degrees; it keeps heating or cooling without you pressing anything. This is why you edit YAML and re-apply instead of running commands one by one: the file is the single source of truth.

<!-- simple: You tell Kubernetes what you want, like ordering three of something. Controllers are loops that keep checking, and fix any difference between wanted and actual. -->
<!-- deep: Every object has a <code>spec</code> (desired) and <code>status</code> (observed). A controller watches and reconciles, creating or deleting things until status matches spec. This is why you declare, not command. -->

### Architecture: control plane and worker nodes
The **control plane** decides; the **worker nodes** execute.
- **kube-apiserver**: the front door. Every request (kubectl, controllers, kubelets) goes through it, and it is where authentication, authorization and admission checks happen. Only it talks to etcd.
- **etcd**: a consistent key-value store holding all cluster state. It is the thing you back up.
- **kube-scheduler**: picks a node for each new pod based on requested CPU and memory, taints and affinity.
- **kube-controller-manager**: runs the built-in controllers (ReplicaSet, Node, Endpoints and so on).
- **cloud-controller-manager**: translates Kubernetes requests (a LoadBalancer Service, a disk) into cloud-provider API calls. Absent on-premises.
- **kubelet** (every node): the node agent; makes the containers match the pod spec and reports health.
- **kube-proxy** (every node): programs iptables or IPVS rules so a Service's virtual IP reaches a real pod.
- **Container runtime**: containerd or CRI-O, anything implementing the Container Runtime Interface. Note: Docker as a runtime path (dockershim) was removed in Kubernetes 1.24. Images built with Docker still run fine, because images follow the OCI standard.

Trace one pod creation to remember it: kubectl, API server, etcd stores it, scheduler picks a node, kubelet asks the runtime to start it, kubelet reports status back.

<!-- simple: The control plane is the management office and the nodes are the workshops. The API server is the only front door. -->
<!-- deep: Control plane: kube-apiserver (front door), etcd (data store), scheduler (places pods), controller-manager (loops). Nodes: kubelet (runs pods), a container runtime and kube-proxy or equivalent networking. -->

### Pod
The smallest deployable unit: one or more containers that share one IP address, `localhost` and optional volumes. Most pods hold one container; extra ones are **sidecars** (log shipper, service-mesh proxy) or **init containers** (run to completion before the app starts, for example to wait for a database). The pod, not the container, gets the IP, and that IP changes whenever the pod is replaced. A **bare pod** that dies stays dead, so you almost never create pods directly.

<!-- simple: A pod is the smallest unit: one or more containers sharing one address, like housemates sharing a front door. -->
<!-- deep: Containers in a pod share an IP, localhost and volumes. Most pods hold one container. Bare pods are not recreated if they die, so use a controller. -->

### ReplicaSet and Deployment
A **ReplicaSet** keeps N identical pods running, chosen by label selector. A **Deployment** owns ReplicaSets and adds rolling updates, rollbacks and revision history. The chain is Deployment, ReplicaSet, Pods, and you only write the Deployment. Delete a pod and the ReplicaSet creates a replacement at once. Changing only `replicas` scales; changing the **pod template** (image, env) creates a new ReplicaSet and triggers a rollout.

<!-- simple: A ReplicaSet keeps N copies running. A Deployment manages ReplicaSets and gives you rolling updates and rollback. -->
<!-- deep: A ReplicaSet selects pods by label and maintains the count. A Deployment owns ReplicaSets, performs rolling updates and keeps revision history for <code>rollout undo</code>. -->

### Labels, selectors and annotations
**Labels** are key-value tags on objects (`app: payments`). **Selectors** are queries over labels, and they are how a Service finds pods and a ReplicaSet counts them. **Annotations** are non-identifying metadata read by tools (for example ingress rewrite rules). A selector that is off by one character matches nothing, which is the number one cause of "my Service has no endpoints".

<!-- simple: Labels are sticky notes on objects. Selectors are searches over those notes, and they are how things find each other. -->
<!-- deep: Labels are key-value tags (<code>app: payments</code>). Services, ReplicaSets and policies use selectors. A mismatched label is the most common reason a Service has no endpoints. -->

### Service
A stable virtual IP and DNS name in front of a changing set of pods, found by selector. It does three jobs: load balancing, discovery, exposure. Types:
- **ClusterIP** (default): reachable only inside the cluster.
- **NodePort**: also opens a port (30000-32767) on every node.
- **LoadBalancer**: asks the cloud for a public load balancer. On minikube or kind it stays `<pending>` unless you run `minikube tunnel` or MetalLB.
- **Headless** (`clusterIP: None`): no virtual IP; DNS returns pod IPs directly, used with StatefulSets.
- **ExternalName**: a DNS alias to something outside the cluster, such as a managed database.
Inside the cluster the name is `<service>.<namespace>.svc.cluster.local` (short form `<service>` inside the same namespace). Default to ClusterIP; every wider type is an exposure decision.

<!-- simple: A Service is a stable phone number in front of a changing set of pods. Pods come and go, the number stays. -->
<!-- deep: A virtual IP and DNS name selecting pods by label. Types: ClusterIP (internal), NodePort, LoadBalancer. It load-balances and provides discovery. <code>port</code> is what clients use, <code>targetPort</code> the container port. -->

### Namespace
A virtual cluster inside the cluster: it scopes names, RBAC, quotas and network policies. Defaults: `default`, `kube-system` (cluster components, do not deploy apps there), `kube-public`, `kube-node-lease`. Pods, Services, ConfigMaps and Secrets are namespaced; nodes and PersistentVolumes are not. Namespaces share the physical nodes, so on their own they are not a security boundary; combine with RBAC, ResourceQuota and NetworkPolicy.

<!-- simple: A namespace is a separate room inside the cluster, with its own names, access rules and quotas. -->
<!-- deep: Namespaces scope names, RBAC, quotas and network policies. Defaults: <code>default</code> and <code>kube-system</code>. They are not a hard security boundary on their own. -->

### ConfigMap and Secret
Config outside the image so one image runs in dev, staging and prod. A **ConfigMap** holds non-sensitive values; a **Secret** holds passwords, tokens and certificates. Both are consumed as environment variables or as mounted files. Env vars are fixed at container start, so a changed ConfigMap needs a pod restart (`kubectl rollout restart`); mounted files refresh in running pods after about a minute (not for `subPath` mounts). Important: a Secret is only base64-encoded, which is trivially reversible, not encrypted.

<!-- simple: Keep settings outside the image so the same image runs everywhere. A ConfigMap is for ordinary settings, a Secret for sensitive ones. -->
<!-- deep: ConfigMaps and Secrets mount as files or environment variables. Secrets are only base64-encoded by default, so restrict access with RBAC and consider encryption at rest and an external secret store. -->

### Probes and resources
- **readinessProbe**: while failing, the pod is removed from Service endpoints (no traffic).
- **livenessProbe**: while failing, the kubelet restarts the container.
- **startupProbe**: holds off the other two for slow-starting apps.
- **requests** drive scheduling (the node must have that much free); **limits** cap usage. Exceed the memory limit and the container is `OOMKilled`; exceed the CPU limit and it is throttled. QoS classes follow: Guaranteed (requests equal limits), Burstable, BestEffort (none set, evicted first).

<!-- simple: Readiness asks 'are you ready for visitors?' and liveness asks 'are you stuck?'. Resources say how much the pod needs and may use. -->
<!-- deep: A failing readiness probe removes the pod from Service endpoints. A failing liveness probe makes the kubelet restart the container. Requests drive scheduling, limits cap usage (memory over limit means OOMKilled). -->

### Ingress and Gateway API
NodePort and one LoadBalancer per app do not scale: odd ports, no hostnames, no TLS, one cloud bill per service. **Ingress** is a set of L7 rules (host and path to Service) at the cluster edge, and it does nothing without an **Ingress controller** (a pod such as NGINX that watches Ingress objects). One entry point, path routing, TLS termination. **Gateway API** is the newer, more expressive successor with three role-separated resources: **GatewayClass** (platform team, which controller), **Gateway** (infra team, listeners), **HTTPRoute** (app team, routing rules, weights, rewrites). Its traffic splitting (`weight: 8` and `weight: 2` for 80/20) replaces the messy per-controller annotations Ingress needed. For new work, prefer Gateway API. The community **ingress-nginx** controller was retired in March 2026: it still runs, but it gets no more security fixes, so keep it for local practice and use a maintained controller anywhere real.

<!-- simple: Ingress is one front desk that routes visitors to many apps by hostname and path, instead of one door per app. -->
<!-- deep: Ingress defines L7 rules, implemented by a controller (NGINX and others). The Gateway API is the modern, more expressive alternative with traffic weights. TLS terminates here. -->

### Persistent storage
A container's filesystem dies with it. `emptyDir` lives as long as the pod. For data that must survive, a pod requests storage with a **PersistentVolumeClaim (PVC)**; Kubernetes binds it to a **PersistentVolume (PV)**, usually created automatically by a **StorageClass** (dynamic provisioning). Access mode `ReadWriteOnce` means one node at a time, so several replicas cannot share it. Use a **StatefulSet** for per-replica stable names (`db-0`, `db-1`) and one PVC each (`volumeClaimTemplates`), with a headless Service for DNS. Recommended practice: use a managed database instead of running your own in the cluster.

<!-- simple: A container's disk disappears with it. A PersistentVolumeClaim is a request for disk that outlives the pod. -->
<!-- deep: <code>emptyDir</code> lasts as long as the pod. A PVC binds to a PersistentVolume, often provisioned by a StorageClass. StatefulSets give each replica its own PVC. -->

### Other workload types
**DaemonSet**: one pod per node (log agents, node exporters). **Job**: run to completion with retries. **CronJob**: a Job on a schedule. **StatefulSet**: see above.

<!-- simple: Different jobs need different shapes: one per node, run once, run on a schedule, or stable identity. -->
<!-- deep: DaemonSet (one per node), Job (run to completion), CronJob (scheduled), StatefulSet (stable names and storage). -->

### Autoscaling
- **HPA** (Horizontal Pod Autoscaler): adds or removes pods from CPU or custom metrics; needs metrics-server and resource requests.
- **VPA**: right-sizes pod requests.
- **Cluster Autoscaler or Karpenter**: adds or removes nodes.

<!-- simple: Autoscaling adds and removes pods or nodes as load changes. -->
<!-- deep: HPA scales pod counts from CPU or custom metrics and needs metrics-server and resource requests. VPA adjusts requests. Cluster autoscaler adds nodes. -->

### KEDA: scaling on events, down to zero
A tailor does not hire staff because the shop feels warm. She hires when the pile of cloth waiting to be sewn gets high. CPU is the warmth. The **queue** is the pile. An HPA that watches CPU can miss work completely: a worker waiting on a slow network uses almost no CPU while ten thousand messages wait.

**KEDA** (Kubernetes Event-Driven Autoscaling) lets you scale on the real signal: queue length, Kafka lag, a Prometheus query, a cron schedule and many more. It does not replace the HPA. It **creates and feeds one** for you, and it adds something the HPA does not normally do: going from one pod down to **zero** and back.

```yaml
# scaledobject.yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: worker
spec:
  scaleTargetRef:
    name: worker             # the Deployment to scale
  minReplicaCount: 0         # sleep when there is nothing to do
  maxReplicaCount: 20        # protect the database behind it
  cooldownPeriod: 300        # seconds of quiet before going to zero
  triggers:
    - type: rabbitmq
      metadata:
        queueName: orders
        mode: QueueLength
        value: "10"          # aim for about 10 messages per pod
      authenticationRef:
        name: rabbitmq-auth  # a TriggerAuthentication, so no password here
```

Read it as a sentence: keep about ten waiting orders per worker, never more than twenty workers, and none at all when the queue is empty.

Before you use it:

- **Do not put your own HPA on the same Deployment.** Two managers giving orders will fight.
- **Zero means a cold start.** The first message waits for a pod to start. That is fine for reports and bad for a checkout page, so keep one there.
- **Set a real maximum.** Twenty workers may be more than your database can take.
- **Workers must finish or hand back a message** when they are stopped, or scaling down loses work.

<!-- simple: Hire more tailors when the pile of cloth grows, not when the room feels hot. KEDA counts the pile. -->
<!-- deep: KEDA's operator handles the step between 0 and 1 itself (activation) and serves external metrics so the HPA handles 1 to N. Defaults are a 30 second polling interval, a 300 second cooldown, a minimum of 0 and a maximum of 100 replicas. For long jobs use a ScaledJob, which starts one Job per piece of work and never kills it half way. -->

### Node autoscaling with Karpenter
Your HPA asked for more pods, but the pods are **Pending**. There is no seat left on any bus. Something has to send another bus, and that is **node autoscaling**.

There are two ways to do it:

- **Cluster Autoscaler** is a depot with fixed bus sizes. You define node groups in advance, and it adds one more of the same.
- **Karpenter** looks at who is waiting and hires a vehicle that fits. It reads the pending pods, picks a machine type from everything you allow, and starts it directly.

```yaml
# nodepool.yaml (AWS)
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: default
spec:
  template:
    spec:
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
      expireAfter: 720h             # replace nodes every 30 days, so they stay patched
  limits:
    cpu: "200"                      # the most this pool may ever grow to
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 1m
```

The second half of its job saves the money. **Consolidation** notices two half-empty nodes, moves the pods onto one, and returns the other.

That means Karpenter **will move your pods while they run**, so get three things right first:

1. **Resource requests.** Karpenter buys machines from the requests, not from real use. Wrong requests mean a wrong bill.
2. **PodDisruptionBudgets** and more than one replica, so moving a pod is not an outage.
3. **`limits`** on the pool. Without it, a bug that creates pods for ever also buys servers for ever.

Use spot machines only for work that can be stopped with little warning. AKS offers this idea as node auto-provisioning, and EKS Auto Mode runs it for you.

<!-- simple: When every seat is taken, send another bus, and send the right size. When two buses are half empty, put everyone on one. -->
<!-- deep: Karpenter watches unschedulable pods, simulates scheduling against instance types, and creates NodeClaims without node groups. It respects PodDisruptionBudgets and the do-not-disrupt annotation. Disruption budgets inside the NodePool limit how many nodes may be replaced at once, for example none during office hours. -->

### Rollout strategies
**RollingUpdate** (default): replaces pods gradually, tuned by `maxSurge` and `maxUnavailable` (default 25 percent each). **Recreate**: stop all, then start all (downtime, simple). **Blue/green** and **canary** are built on top with two Deployments plus Service or Gateway weights, or tools like Argo Rollouts.

<!-- simple: Rolling update swaps pods gradually. Recreate stops all then starts. You can tune how many extra or missing pods are allowed. -->
<!-- deep: RollingUpdate uses <code>maxSurge</code> and <code>maxUnavailable</code> (default 25 percent). Recreate has downtime. Blue-green and canary need extra tooling or labels. -->

### RBAC
Authentication proves who you are (Kubernetes has no user objects; it uses certificates, OIDC and cloud IAM). Authorization (RBAC) decides what you may do. A **Role** (namespaced) or **ClusterRole** lists allowed verbs on resources; a **RoleBinding** or **ClusterRoleBinding** attaches it to a user, group or **ServiceAccount** (the identity of a pod). RBAC is allow-only and default-deny. A Role without a binding does nothing. Every request passes: authentication (fail gives 401), authorization (403), then admission controllers.

<!-- simple: Authentication proves who you are. RBAC decides what you may do, using roles and bindings. -->
<!-- deep: Kubernetes has no user objects: it uses certificates, OIDC and cloud IAM. Roles list verbs on resources, RoleBindings attach them to subjects. Prefer least privilege and test with <code>auth can-i</code>. -->

### Extending Kubernetes: CRDs, operators, Helm, GitOps
A **CustomResourceDefinition (CRD)** registers a new object type (for example Istio `VirtualService`, Argo CD `Application`); a **custom controller** or **operator** watches those objects and acts, exactly like built-in controllers. A custom resource with no controller does nothing. Install CRDs before the objects that use them (otherwise "no matches for kind"). **Helm** packages manifests as charts with `values.yaml`; an installed chart is a release. **Kustomize** (`kubectl apply -k`) layers overlays on a base. **GitOps** (Argo CD, Flux) keeps manifests in Git and the cluster continuously syncs to it.

<!-- simple: You can teach Kubernetes new object types (CRDs), package apps (Helm), customise them (Kustomize) and let Git drive the cluster (GitOps). -->
<!-- deep: CRDs register new kinds, operators act on them. Helm templates charts, Kustomize patches overlays and GitOps tools reconcile from Git. -->

## Commands and examples
### Install kubectl and a local cluster on Ubuntu
Use minikube (feature-rich) or kind (Kubernetes inside Docker, great for CI and multi-node). Both are free; the Docker driver needs no VM.
```bash
# kubectl: official binary (check kubernetes.io/docs/tasks/tools for the current steps)
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# minikube: official binary
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

minikube start --driver=docker --memory=4096 --cpus=2   # single-node cluster, 4 GB RAM
kubectl get nodes                                       # STATUS should be Ready
# alternative: kind create cluster --name dev
echo 'alias k=kubectl' >> ~/.bashrc                     # optional shortcut
```

**Predict first.** What is the difference between minikube and kind? <details><summary>Check your prediction</summary>minikube is feature-rich, and kind runs Kubernetes inside Docker, which suits CI and multi-node tests. Not run here: no Docker or cluster.</details>

**Trace it.**
1. Install kubectl.
2. Install a local cluster.
3. Start it.
4. Check nodes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get ___
```
<details><summary>Check the blanks</summary><code>nodes</code></details>

### Inspect the cluster
Your first look at any cluster.
```bash
kubectl cluster-info                      # API server and CoreDNS addresses
kubectl get nodes -o wide                 # nodes, versions, internal IPs
kubectl get pods -A                       # all namespaces; shows coredns, etcd, kube-proxy...
kubectl get all -n default                # pods, services, deployments, replicasets
kubectl config get-contexts               # which cluster and namespace kubectl talks to
kubectl config set-context --current --namespace=demo   # default to a namespace
```

**Predict first.** Which commands give your first look at any cluster? <details><summary>Check your prediction</summary><code>kubectl cluster-info</code>, <code>get nodes</code> and <code>get pods -A</code>. Not run here: no cluster.</details>

**Trace it.**
1. Cluster info.
2. Nodes.
3. All pods.
4. Events.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get pods ___
```
<details><summary>Check the blanks</summary><code>-A</code></details>

### Run a first pod and meet its limits
A pod is a declarative `docker run`. Good for learning; never use bare pods in production.
```yaml
# pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: web
  labels: { app: web }
spec:
  containers:
    - name: nginx
      image: nginx:1.30          # pin a version, never :latest
      ports:
        - containerPort: 80
```
```bash
kubectl apply -f pod.yaml
kubectl get pods -o wide                 # shows pod IP and node
kubectl describe pod web                 # events at the bottom explain failures
kubectl logs web                         # container stdout
kubectl delete pod web                   # it stays deleted: no controller owns it
```

**Predict first.** Why avoid bare pods in production? <details><summary>Check your prediction</summary>Nothing recreates them if they die or the node fails. Not run here: no cluster.</details>

**Trace it.**
1. Write pod.yaml.
2. Apply.
3. Describe.
4. Delete.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kind: ___
```
<details><summary>Check the blanks</summary><code>Pod</code></details>

### Deployment with probes, resources and a hardened container
The standard way to run a stateless app.
```yaml
# deploy.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  labels: { app: web }
spec:
  replicas: 3
  selector:
    matchLabels: { app: web }        # must equal the pod template labels below
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }   # never drop below 3 ready pods
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: nginxinc/nginx-unprivileged:1.30   # runs as non-root on port 8080
          ports:
            - containerPort: 8080
          readinessProbe:                  # join the Service only when ready
            httpGet: { path: /, port: 8080 }
            initialDelaySeconds: 3
            periodSeconds: 5
          livenessProbe:                   # restart if it hangs
            httpGet: { path: /, port: 8080 }
            initialDelaySeconds: 10
          resources:
            requests: { cpu: 100m, memory: 64Mi }   # used for scheduling
            limits:   { cpu: 500m, memory: 128Mi }  # hard caps
          securityContext:
            runAsNonRoot: true
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
            seccompProfile: { type: RuntimeDefault }
          volumeMounts:
            - { name: tmp, mountPath: /tmp }        # writable scratch for a read-only root
      volumes:
        - { name: tmp, emptyDir: {} }
```
```bash
kubectl apply -f deploy.yaml
kubectl get deploy,rs,pods               # shows the Deployment, ReplicaSet, Pods chain
kubectl get pods -w                      # watch live; delete one pod in another terminal
```

**Predict first.** What happens to traffic while the readiness probe fails? <details><summary>Check your prediction</summary>The pod is removed from the Service endpoints, so no traffic reaches it. Not run here: no cluster.</details>

**Trace it.**
1. Set replicas.
2. Add probes.
3. Set requests and limits.
4. Harden the container.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
readinessProbe:
  httpGet: { path: /, port: ___ }
```
<details><summary>Check the blanks</summary><code>80</code> (the container port)</details>

### Expose a Deployment with a Service
Stable name and load balancing; port is what clients use, targetPort is the container port.
```yaml
# service.yaml
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ClusterIP
  selector: { app: web }        # must match pod labels, not the Deployment's own labels
  ports:
    - port: 80
      targetPort: 8080
```
```bash
kubectl apply -f service.yaml
kubectl get endpoints web                       # should list 3 pod IPs; empty means selector mismatch
kubectl port-forward svc/web 8080:80            # debug tunnel to localhost:8080 (Ctrl+C to stop)
kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- wget -qO- http://web   # in-cluster DNS test
minikube service web --url                      # for NodePort Services on minikube
```

**Predict first.** Which field is the client port and which is the container port? <details><summary>Check your prediction</summary><code>port</code> is what clients use and <code>targetPort</code> is the container port. Not run here: no cluster.</details>

**Trace it.**
1. Select pods by label.
2. Set port.
3. Set targetPort.
4. Check endpoints.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ports:
  - port: 80
    ___: 8080
```
<details><summary>Check the blanks</summary><code>targetPort</code></details>

### Scale, update and roll back
Day-to-day delivery operations.
```bash
kubectl scale deploy/web --replicas=5                 # live change only; update replicas in Git too
kubectl set image deploy/web web=nginxinc/nginx-unprivileged:1.30   # container=image, triggers a rollout
kubectl rollout status deploy/web                     # waits until done or failed
kubectl rollout history deploy/web                    # revisions
kubectl rollout undo deploy/web                       # back to the previous revision
kubectl rollout undo deploy/web --to-revision=1       # back to a specific one
kubectl rollout restart deploy/web                    # rolling restart (picks up changed ConfigMap env)
```

**Predict first.** Does <code>kubectl scale</code> change the YAML file? <details><summary>Check your prediction</summary>No, it is a live change only; update the file too or the next apply reverts it. Not run here: no cluster.</details>

**Trace it.**
1. Scale.
2. Set a new image.
3. Watch rollout.
4. Undo.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl rollout ___ deploy/web
```
<details><summary>Check the blanks</summary><code>undo</code></details>

### Namespaces and quotas
Separate environments and cap what a team can use.
```bash
kubectl create namespace dev
kubectl create namespace prod
kubectl -n dev create deployment api --image=nginx:1.30
kubectl -n dev get all
kubectl create quota dev-quota -n dev --hard=pods=10,requests.cpu=2,requests.memory=2Gi
kubectl delete namespace dev            # deletes everything inside it
```

**Predict first.** What do quotas do? <details><summary>Check your prediction</summary>Cap what a namespace can use. Not run here: no cluster.</details>

**Trace it.**
1. Create namespaces.
2. Apply a quota.
3. Try to exceed it.
4. Read the error.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl create ___ dev
```
<details><summary>Check the blanks</summary><code>namespace</code></details>

### ConfigMap and Secret
Keep config and credentials out of the image.
```yaml
# config.yaml
apiVersion: v1
kind: ConfigMap
metadata: { name: app-config }
data:
  LOG_LEVEL: "info"
  DB_HOST: "db"
---
apiVersion: v1
kind: Secret
metadata: { name: app-secret }
type: Opaque
stringData:                       # plain text here; the API stores it base64-encoded
  DB_PASSWORD: "change-me-locally"   # never commit real values to Git
```
```yaml
# fragment of a container spec
          envFrom:
            - configMapRef: { name: app-config }     # every key becomes an env var
          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef: { name: app-secret, key: DB_PASSWORD }   # one key from a Secret
```
```bash
kubectl create secret generic db-cred --from-literal=password='s3cret'   # without writing YAML
kubectl get secret app-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d   # shows base64 is reversible
kubectl exec deploy/web -- env | grep LOG_LEVEL          # check what the container sees
```

**Predict first.** Is a Secret encrypted? <details><summary>Check your prediction</summary>By default it is only base64-encoded, so restrict access and consider encryption at rest. Not run here: no cluster.</details>

**Trace it.**
1. Create the ConfigMap.
2. Create the Secret.
3. Mount or inject.
4. Restrict access.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kind: ___
```
<details><summary>Check the blanks</summary><code>Secret</code></details>

### Ingress with the NGINX controller on minikube
One entry point with host and path routing.
```bash
minikube addons enable ingress                 # installs the NGINX ingress controller
kubectl get pods -n ingress-nginx              # wait for Running
```
```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: demo
spec:
  ingressClassName: nginx
  rules:
    - host: demo.local
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend: { service: { name: backend, port: { number: 5000 } } }   # Service port, not container port
          - path: /
            pathType: Prefix
            backend: { service: { name: web, port: { number: 80 } } }
```
```bash
kubectl apply -f ingress.yaml
kubectl get ingress                            # ADDRESS stays empty until the controller syncs
echo "$(minikube ip) demo.local" | sudo tee -a /etc/hosts   # with the docker driver run: minikube tunnel and use 127.0.0.1
curl http://demo.local/                        # or: curl --resolve demo.local:80:$(minikube ip) http://demo.local/
```

**Predict first.** What does the Ingress need in order to work? <details><summary>Check your prediction</summary>A controller such as NGINX running in the cluster. Not run here: needs minikube.</details>

**Trace it.**
1. Enable the addon.
2. Write the Ingress.
3. Map the host.
4. Curl it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
minikube addons enable ___
```
<details><summary>Check the blanks</summary><code>ingress</code></details>

### Gateway API with HTTPRoute and traffic weights
The modern alternative, tried on kind. Install a controller (for example Envoy Gateway) by following its docs; it brings the Gateway API CRDs.
```yaml
# gateway.yaml (names of GatewayClass depend on the controller you installed)
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata: { name: edge }
spec:
  gatewayClassName: eg
  listeners:
    - { name: http, protocol: HTTP, port: 80 }
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: web }
spec:
  parentRefs: [{ name: edge }]
  hostnames: ["www.example.com"]
  rules:
    - backendRefs:
        - { name: web-v1, port: 80, weight: 8 }   # 80 percent
        - { name: web-v2, port: 80, weight: 2 }   # 20 percent canary
```
```bash
kubectl get gatewayclass,gateway,httproute
curl -H "Host: www.example.com" http://localhost:9090/    # after port-forwarding the proxy Service; send 100+ requests to see the split
```

**Predict first.** What does an HTTPRoute weight do? <details><summary>Check your prediction</summary>Splits traffic between backends by proportion. Not run here: needs a Gateway controller.</details>

**Trace it.**
1. Install a controller.
2. Create a Gateway.
3. Create a route.
4. Set weights.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
backendRefs:
  - name: web-v2
    ___: 10
```
<details><summary>Check the blanks</summary><code>weight</code></details>

### Persistent storage with a PVC
Data that survives pod deletion.
```yaml
# pvc.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata: { name: data }
spec:
  accessModes: [ReadWriteOnce]
  resources: { requests: { storage: 1Gi } }     # minikube provisions this dynamically
---
apiVersion: v1
kind: Pod
metadata: { name: writer }
spec:
  containers:
    - name: c
      image: busybox:1.36
      command: ["sh", "-c", "date >> /data/log.txt; sleep 3600"]
      volumeMounts: [{ name: vol, mountPath: /data }]
  volumes:
    - name: vol
      persistentVolumeClaim: { claimName: data }
```
```bash
kubectl apply -f pvc.yaml
kubectl get pvc,pv                       # STATUS Bound
kubectl get sc                           # StorageClasses available (standard on minikube)
```

**Predict first.** What happens to the data if the pod is deleted? <details><summary>Check your prediction</summary>It survives because the PVC and volume are separate from the pod. Not run here: no cluster.</details>

**Trace it.**
1. Create the PVC.
2. Mount it.
3. Delete the pod.
4. Check the data.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
accessModes: [___]
```
<details><summary>Check the blanks</summary><code>ReadWriteOnce</code></details>

### Autoscaling with an HPA
Scale on CPU. It needs metrics-server and CPU requests on the pods.
```bash
minikube addons enable metrics-server
kubectl autoscale deploy/web --cpu-percent=70 --min=2 --max=6   # quick form; prefer an HPA manifest in Git
kubectl get hpa -w                       # TARGETS shows <unknown> until metrics arrive
kubectl top pods                         # live CPU and memory
```

**Predict first.** Why must pods have CPU requests for an HPA? <details><summary>Check your prediction</summary>Utilisation is computed relative to the request. metrics-server provides the numbers. Not run here: no cluster.</details>

**Trace it.**
1. Enable metrics-server.
2. Create the HPA.
3. Generate load.
4. Watch replicas.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl autoscale deploy/web --cpu-percent=___ --min=2 --max=5
```
<details><summary>Check the blanks</summary><code>50</code></details>

### RBAC: a least-privilege ServiceAccount
Let a CI job only manage Deployments in one namespace.
```bash
kubectl create serviceaccount ci-deployer -n dev
kubectl create role deploy-manager -n dev \
  --verb=get,list,watch,create,update,patch --resource=deployments
kubectl create rolebinding ci-deployer-binding -n dev \
  --role=deploy-manager --serviceaccount=dev:ci-deployer
# test what the identity can do (impersonation)
kubectl auth can-i create deployments -n dev --as=system:serviceaccount:dev:ci-deployer   # yes
kubectl auth can-i get secrets -n dev --as=system:serviceaccount:dev:ci-deployer          # no
kubectl auth can-i --list -n dev --as=system:serviceaccount:dev:ci-deployer               # everything it may do
```

**Predict first.** How do you prove the deployer cannot do more than intended? <details><summary>Check your prediction</summary><code>kubectl auth can-i</code> with <code>--as</code>. Not run here: no cluster.</details>

**Trace it.**
1. Create a service account.
2. Create a role.
3. Bind it.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl auth ___ delete secrets --as=system:serviceaccount:dev:ci-deployer -n dev
```
<details><summary>Check the blanks</summary><code>can-i</code></details>

### NetworkPolicy: allow only the frontend to reach the backend
By default all pods talk to all pods. The cluster needs a CNI that enforces policies (Calico, Cilium); minikube can use `--cni=calico`.
```yaml
# netpol.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: backend-allow-frontend, namespace: dev }
spec:
  podSelector: { matchLabels: { app: backend } }     # the pods being protected
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector: { matchLabels: { app: frontend } }   # only these pods may connect
      ports:
        - { protocol: TCP, port: 5000 }
```

**Predict first.** What must the cluster have for NetworkPolicy to work? <details><summary>Check your prediction</summary>A CNI that enforces policies, such as Calico or Cilium. Not run here: no cluster.</details>

**Trace it.**
1. Select backend pods.
2. Allow from frontend.
3. Everything else is denied.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ingress:
  - from:
      - podSelector:
          matchLabels: { app: ___ }
```
<details><summary>Check the blanks</summary><code>frontend</code></details>

### Debugging a broken workload
Follow this order: status, events, logs, then a shell.
```bash
kubectl get pods                                  # STATUS: Pending, ImagePullBackOff, CrashLoopBackOff...
kubectl describe pod <pod>                        # Events section is the first place to read
kubectl logs <pod>                                # current container
kubectl logs <pod> --previous                     # the crashed run (CrashLoopBackOff)
kubectl logs deploy/web --all-containers --tail=50
kubectl exec -it <pod> -- sh                      # shell inside (add -c <container> if several)
kubectl get events --sort-by=.metadata.creationTimestamp
kubectl run dbg --rm -it --image=busybox:1.36 --restart=Never -- nslookup web   # DNS check
kubectl debug -it <pod> --image=busybox:1.36 --target=web   # ephemeral debug container
```

**Predict first.** In what order do you debug? <details><summary>Check your prediction</summary>Status, events, logs, then a shell. Not run here: no cluster.</details>

**Trace it.**
1. get pods.
2. describe.
3. logs.
4. exec.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ pod/web-1
```
<details><summary>Check the blanks</summary><code>describe</code></details>

### Declarative workflow: diff, dry-run, apply, prune
Make the file the source of truth and validate before changing the cluster.
```bash
kubectl apply -f k8s/ --dry-run=server           # server-side validation without changes
kubectl diff -f k8s/                             # what would change
kubectl apply -f k8s/                            # create or update everything in the folder
kubectl delete -f k8s/                           # remove exactly what the files define
kubectl get deploy web -o yaml                   # live object including status
kubectl create deployment demo --image=nginx:1.30 --dry-run=client -o yaml > demo.yaml   # generate YAML to edit
kubectl explain deployment.spec.strategy         # built-in field documentation
```

**Predict first.** What does server-side dry-run check? <details><summary>Check your prediction</summary>That the API server would accept the manifests, without changing anything; diff shows what would change. Not run here: no cluster.</details>

**Trace it.**
1. dry-run.
2. diff.
3. apply.
4. prune.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl apply -f k8s/ --dry-run=___
```
<details><summary>Check the blanks</summary><code>server</code></details>

### Helm: install monitoring from a chart
Packaged install for third-party software. Always `helm repo update` first.
```bash
sudo snap install helm --classic                 # Helm 4 is current; charts written for Helm 3 still work
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace               # works for first install and later upgrades
kubectl get pods -n monitoring                   # wait for Running
kubectl -n monitoring port-forward svc/monitoring-grafana 3000:80   # Grafana at localhost:3000
kubectl -n monitoring get secret monitoring-grafana -o jsonpath='{.data.admin-password}' | base64 -d; echo
helm list -A                                     # releases
helm uninstall monitoring -n monitoring          # clean removal
```

**Predict first.** Why run <code>helm repo update</code> first? <details><summary>Check your prediction</summary>So you install the latest chart versions listed in the repository. Not run here: needs network and a cluster.</details>

**Trace it.**
1. Add repo.
2. Update.
3. Install.
4. List releases.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
helm repo ___
```
<details><summary>Check the blanks</summary><code>update</code></details>

### Kustomize overlays
Same base manifests, different settings per environment, without templating.
```yaml
# overlays/prod/kustomization.yaml
resources:
  - ../../base                 # base/ holds deployment.yaml, service.yaml, kustomization.yaml
replicas:
  - name: web
    count: 5                   # prod runs more replicas than dev
images:
  - name: nginxinc/nginx-unprivileged
    newTag: "1.27.1"           # pin the prod image tag here
```
```bash
kubectl kustomize overlays/prod        # preview the rendered YAML
kubectl apply -k overlays/prod         # apply it
```

**Predict first.** What does an overlay change? <details><summary>Check your prediction</summary>Settings for one environment on top of shared base manifests. Not run here: no kustomize run.</details>

**Trace it.**
1. Base manifests.
2. Overlay patches.
3. Build.
4. Apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl apply -___ overlays/prod
```
<details><summary>Check the blanks</summary><code>k</code></details>

### Jobs, CronJobs and CRDs
Batch work and a look at API extensions.
```bash
kubectl create job hello --image=busybox:1.36 -- echo "Hello"
kubectl create cronjob tick --image=busybox:1.36 --schedule="*/1 * * * *" -- date
kubectl get jobs,cronjobs
kubectl get crd                          # custom resource types installed in the cluster
kubectl api-resources | head -20         # every kind the API server knows
```

**Predict first.** What does a CronJob create on schedule? <details><summary>Check your prediction</summary>A Job, which runs pods to completion. Not run here: no cluster.</details>

**Trace it.**
1. Create a Job.
2. Create a CronJob.
3. List CRDs.
4. Clean up.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl create ___ hello --image=busybox:1.36 -- echo Hello
```
<details><summary>Check the blanks</summary><code>job</code></details>

### Production clusters and cleanup
minikube, kind, k3s and MicroK8s are for learning and CI. Real clusters are managed (EKS, GKE, AKS) or built with kOps or kubeadm. Cloud clusters cost money every hour, so always delete them.
```bash
eksctl create cluster --name demo --region eu-west-1 --nodes 2   # BILLABLE: control plane plus EC2 nodes
aws eks update-kubeconfig --name demo --region eu-west-1         # point kubectl at it
eksctl delete cluster --name demo --region eu-west-1             # stop the charges (also check load balancers and volumes)
minikube delete --all                                            # local cleanup, frees RAM and disk
```

**Predict first.** Why are minikube and kind not for production? <details><summary>Check your prediction</summary>They are for learning and CI; real clusters are managed (EKS, GKE, AKS) or built with tools like kOps. Not run here: no cluster.</details>

**Trace it.**
1. Learn locally.
2. Choose managed.
3. Harden.
4. Clean up.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind delete ___
```
<details><summary>Check the blanks</summary><code>cluster</code></details>

## Try it
### Lab 1: Self-healing in five minutes
Goal: see that a Deployment replaces dead pods and a bare pod does not.
1. `minikube start --driver=docker` and confirm `kubectl get nodes` shows Ready.
2. Apply the bare `pod.yaml` from the examples, then `kubectl delete pod web`.
3. Apply `deploy.yaml` (3 replicas).
4. In terminal 2 run `kubectl get pods -w`. In terminal 1 run `kubectl delete pod <one-of-the-web-pods>`.
5. Run `kubectl scale deploy/web --replicas=5`, then `kubectl get rs`.

**Verify:** `kubectl get pods -l app=web` shows 5 pods Running. In the watch you saw a new pod appear within seconds of the deletion, while `kubectl get pod web` earlier returned `NotFound` and never came back.

### Lab 2: Services, selectors and DNS
Goal: prove Services find pods by label and that a wrong selector breaks traffic.
1. Apply `deploy.yaml` and `service.yaml`.
2. Run `kubectl get endpoints web` and note the three pod IPs.
3. Run a tester: `kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- wget -qO- http://web`.
4. Edit `service.yaml` so the selector says `app: wbe`, apply it, and run `kubectl get endpoints web` again.
5. Restore the selector and apply.

**Verify:** with the correct selector `kubectl get endpoints web` lists 3 `IP:8080` entries and the wget prints the nginx welcome HTML. With the typo the ENDPOINTS column shows `<none>` and the wget hangs or fails.

### Lab 3: Config, Secrets and a zero-downtime update
Goal: inject configuration without rebuilding the image, then roll out and roll back.
1. Apply `config.yaml` and add the `envFrom` and `secretKeyRef` fragment to the Deployment's container, then apply.
2. `kubectl exec deploy/web -- env | grep -E 'LOG_LEVEL|DB_PASSWORD'`.
3. Change `LOG_LEVEL` to `debug` in the ConfigMap and apply. Check the env again, then run `kubectl rollout restart deploy/web` and check once more.
4. Run `kubectl set image deploy/web web=nginxinc/nginx-unprivileged:1.30` and `kubectl rollout status deploy/web`.
5. Run `kubectl rollout undo deploy/web`.

**Verify:** after step 3 (before the restart) the env still shows `LOG_LEVEL=info`; after the restart it shows `debug`. `kubectl rollout history deploy/web` lists at least three revisions, and after the undo `kubectl get deploy web -o jsonpath='{.spec.template.spec.containers[0].image}'` prints `nginxinc/nginx-unprivileged:1.30`.

### Lab 4: Ingress, persistence and least-privilege RBAC
Goal: route by path, keep data across pod deletion, and restrict a ServiceAccount.
1. Enable the ingress addon, deploy a `web` and an `api` Deployment with ClusterIP Services (any two images, for example nginx and `hashicorp/http-echo`), and apply an Ingress with `/` and `/api` paths.
2. Add `demo.local` to `/etc/hosts` (or use `curl --resolve`) and request both paths.
3. Apply the PVC and the `writer` pod. Delete the pod, re-apply it, and read `/data/log.txt`.
4. Create the `ci-deployer` ServiceAccount, Role and RoleBinding from the RBAC example.

**Verify:** `curl -s http://demo.local/api` returns the api response while `/` returns the web page. `kubectl exec writer -- cat /data/log.txt` shows two dated lines after the re-create. `kubectl auth can-i get secrets -n dev --as=system:serviceaccount:dev:ci-deployer` prints `no` and the same check for `create deployments` prints `yes`.

### Lab 5: Take the project app through the whole pipeline
Goal: run your running-project app (a small API plus database) from Git commit to a Kubernetes cluster, hardened and observable.
1. Put the app in a Git repo with a Dockerfile (multi-stage, non-root user, pinned base). Build it: `docker build -t demo-api:1.0.0 .`.
2. Scan it before it ships: `trivy image demo-api:1.0.0` (install Trivy from its docs) and fix HIGH or CRITICAL findings you control.
3. Load it into the cluster: `minikube image load demo-api:1.0.0`. In production this step is a push to a registry from CI (for example a GitHub Actions job using `docker/login-action@v4` and `docker/build-push-action@v7`).
4. Write manifests in `k8s/`: `00-namespace.yaml`, a Postgres StatefulSet or Deployment with a PVC and a Secret, the API Deployment (2 replicas, probes, resources, securityContext from the example, `imagePullPolicy: IfNotPresent`), a ClusterIP Service for each, an Ingress, and the NetworkPolicy so only the API reaches the database.
5. Label the namespace for Pod Security: `kubectl label ns demo pod-security.kubernetes.io/enforce=restricted` and fix any rejected pod.
6. Deploy: `kubectl apply -f k8s/` then `kubectl -n demo wait --for=condition=ready pod --all --timeout=180s`.
7. Release v1.0.1: rebuild, `minikube image load`, `kubectl -n demo set image deploy/api api=demo-api:1.0.1`, watch `rollout status`, then practise `rollout undo`.
8. Add observability: install `kube-prometheus-stack` with Helm and open the Kubernetes Compute Resources dashboard in Grafana.
9. Optional: put the `k8s/` folder in Git and let Argo CD sync it, or add a pipeline step `kubectl apply -f k8s/` using a namespaced ServiceAccount, not cluster-admin.

**Verify:** `kubectl -n demo get pods,svc,ingress,pvc` shows all pods Running and 1/1 Ready, the PVC Bound, and `curl -s http://demo.local/health` returns your health response. `kubectl -n demo exec deploy/api -- id` shows a non-root uid, `kubectl -n demo rollout history deploy/api` shows two revisions, and a pod from another namespace cannot reach the database port (`kubectl run t -n default --rm -it --image=busybox:1.36 --restart=Never -- nc -zv -w 2 db.demo 5432` times out). Grafana shows CPU and memory for the `demo` namespace.

## Common mistakes
- **Pod stuck in `ImagePullBackOff` or `ErrImagePull`** — wrong image name or tag, private registry without credentials, or a local image the cluster cannot see → fix the name, create an `imagePullSecret`, and for minikube run `minikube image load <image>` (it has its own container engine) with `imagePullPolicy: IfNotPresent`.
- **Pod in `CrashLoopBackOff`** — the process exits at start (bad config, missing env, database not ready) or is killed by the liveness probe → read `kubectl logs <pod> --previous` and `kubectl describe pod`, fix the config, and loosen the probe's `initialDelaySeconds` or add a startupProbe.
- **Pod `OOMKilled`** — memory limit too low for the app → check `describe` for `Reason: OOMKilled`, raise the limit with evidence from `kubectl top`, and fix leaks instead of only raising limits.
- **Pod `Pending` forever** — no node has enough requested CPU or memory, a PVC is unbound, or taints block it → `kubectl describe pod` shows the scheduler event; lower requests, add capacity, fix the PVC name or StorageClass.
- **Service has no endpoints (`<none>`)** — the selector does not match the pod template labels (even one character), or no pod is Ready → align labels exactly (use the pod template labels, not the Deployment's metadata labels) and check readiness probes.
- **Ingress `ADDRESS` stays empty and routing fails** — no Ingress controller installed, or `ingressClassName` does not match (for example `public` on MicroK8s) → install or enable one, and use the Service port rather than the container port in the backend.
- **Service type LoadBalancer shows `<pending>` on minikube or kind** — there is no cloud controller to create a load balancer → use `minikube tunnel`, MetalLB, `port-forward`, or an Ingress or Gateway.
- **Changed a ConfigMap but the app still uses the old value** — env vars are read once at container start → `kubectl rollout restart deploy/<name>`, or mount the ConfigMap as a file (and avoid `subPath`) and make the app re-read it.
- **`unknown field "configMapRef"` when applying** — wrong nesting: in `env.valueFrom` use `configMapKeyRef` with `name` and `key`; the bulk form `envFrom: - configMapRef:` is a different place → fix indentation and field names, validate with `kubectl apply --dry-run=server`.
- **`no matches for kind ...` on apply** — the CRD is not installed yet (Istio, Gateway API, cert-manager) → install CRDs first, then the objects that use them.
- **Data gone after a pod restart** — the database wrote to the container filesystem or `emptyDir` → use a PVC; for several replicas with their own data use a StatefulSet with `volumeClaimTemplates`.
- **Second replica stuck in `ContainerCreating` with a ReadWriteOnce volume** — the disk is attached to another node → use a StatefulSet with one PVC per pod, or an external database.
- **502 errors during a rollout** — traffic reaches pods before they are ready or after the process has started shutting down → add a readinessProbe, `maxUnavailable: 0`, and a short `preStop` sleep; use exec-form `CMD` so SIGTERM reaches the app.
- **Container ignores shutdown and takes 30 seconds to stop** — shell-form `CMD` makes `sh` PID 1 and it does not forward SIGTERM → use exec form (`CMD ["node","app.js"]`) or `exec` in the script.
- **Node port set to 3007 is rejected** — valid NodePorts are 30000-32767 → use for example 30007, or leave it out and let Kubernetes choose.
- **Old Helm chart or wrong values after install** — forgot `helm repo update`, or edited live objects that Helm then overwrites → update repos first and change `values.yaml`, then `helm upgrade`.
- **Backend not reachable from the browser through Ingress** — server listens on `127.0.0.1` or the front end calls `localhost` → bind to `0.0.0.0` and use a relative API path such as `/api`.

## Security notes
- **Least-privilege RBAC.** Never bind CI or apps to `cluster-admin`. A "temporary" admin grant to fix a failed deploy is the classic root cause of cluster takeovers. Use a namespaced Role, give each workload its own ServiceAccount, and audit with `kubectl auth can-i --list --as=...` and regular reviews of ClusterRoleBindings.
- **Stop mounting tokens that are not needed.** Pods get a ServiceAccount token by default; set `automountServiceAccountToken: false` on pods that never call the API.
- **Secrets are base64, not encryption.** Anyone with `get secret` (or `describe`/`edit` access to Secrets) reads them. Restrict RBAC on Secrets, enable encryption at rest for etcd (or a KMS provider), and prefer an external store (Vault, cloud secret managers) with External Secrets Operator or Sealed Secrets so Git holds only references or sealed values. Never commit Secret YAML with real values.
- **Never put credentials in images, ConfigMaps or manifests.** Do not print environment variables in HTTP responses or logs.
- **Harden every container.** Set `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, drop all capabilities, `readOnlyRootFilesystem: true`, `seccompProfile: RuntimeDefault`. Avoid `privileged: true`, `hostPath` mounts, `hostNetwork` and `hostPID`.
- **Enforce Pod Security Standards.** PodSecurityPolicy was removed in Kubernetes 1.25. Use the built-in Pod Security Admission labels (`pod-security.kubernetes.io/enforce=baseline` or `restricted`) per namespace, and policy engines such as Kyverno or OPA Gatekeeper for rules like "no `:latest`" or "must set limits".
- **Default-deny networking.** All pods can reach all pods by default. Add a default-deny NetworkPolicy per namespace, then allow specific flows, on a CNI that enforces policies (Calico, Cilium). Namespaces alone do not isolate traffic.
- **Protect the API server and etcd.** Do not expose the API server to the internet; use private endpoints, short-lived credentials and OIDC or cloud IAM for humans. Only the API server should reach etcd; encrypt and back up etcd.
- **Scan and pin images.** Pin tags (or digests), build from minimal or distroless bases, scan in CI with Trivy, and pull only from trusted registries. Prefer `imagePullPolicy: IfNotPresent` with immutable tags.
- **Limit exposure.** Default to ClusterIP; NodePort exposes every node and LoadBalancer exposes the world. Terminate TLS at the Ingress or Gateway (cert-manager with a ClusterIssuer), and never expose Prometheus, Grafana or Kubeshark publicly; they leak internals and traffic.
- **Set resource requests, limits and quotas** so one noisy or compromised pod cannot starve a node (denial of service).
- **Review what you install.** CRDs, operators and Helm charts run controllers with broad RBAC; read the chart's permissions before installing. Pin chart versions.
- **Keep the cluster patched.** Run a supported Kubernetes version (managed services warn when versions leave standard support), patch nodes, and audit configuration with kube-bench and Kubesec or Checkov in the pipeline. Enable audit logging.
- **Cloud cost is also a risk.** Practice clusters left running (EKS, GKE, AKS, load balancers, disks) generate bills; use least-privilege IAM, not root keys, to create them, and delete after each lab.

## Interview questions
**Q:** What is Kubernetes and why use it instead of Docker alone?
**A:** Kubernetes is a container orchestrator that runs containers across a cluster of machines. Docker runs containers on one host with no self-healing, scaling or built-in load balancing; Kubernetes adds auto-healing, scaling, rolling updates, service discovery and an extension model through CRDs.

**Q:** Name the control plane components and what each does.
**A:** The API server is the front door for all requests, etcd stores cluster state, the scheduler places pods on nodes, the controller manager runs reconciliation loops, and the cloud controller manager talks to the cloud API (load balancers, disks). Worker nodes run kubelet, kube-proxy and a container runtime.

**Q:** Walk me through what happens when I run `kubectl apply` for a Deployment.
**A:** kubectl sends the object to the API server, which authenticates, authorizes, validates and stores it in etcd. The Deployment controller creates a ReplicaSet, which creates Pod objects; the scheduler assigns each to a node, and that node's kubelet asks the runtime to start the containers and reports status back.

**Q:** What is a pod and why not run containers directly?
**A:** A pod is the smallest deployable unit: one or more containers sharing an IP, localhost and volumes. Kubernetes schedules and manages pods, not bare containers, which allows patterns like sidecars and init containers.

**Q:** Deployment vs ReplicaSet vs Pod?
**A:** A Pod runs the containers; a ReplicaSet keeps a set number of identical pods alive; a Deployment manages ReplicaSets to give rolling updates, rollbacks and history. You write the Deployment and let it create the rest.

**Q:** Why do we need a Service when pods already have IPs?
**A:** Pod IPs change every time a pod is replaced. A Service gives a stable virtual IP and DNS name and load balances across the pods selected by labels, so clients are unaffected by restarts and scaling.

**Q:** Compare ClusterIP, NodePort and LoadBalancer.
**A:** ClusterIP is reachable only inside the cluster. NodePort also opens a port from 30000-32767 on every node. LoadBalancer asks the cloud provider for an external load balancer, which is why it stays pending on a local cluster.

**Q:** A Service returns connection errors and `kubectl get endpoints` is empty. What do you check?
**A:** The Service selector against the pod labels (a typo is enough), and whether the pods are Ready, since failing readiness probes remove pods from the endpoints. Then `describe` the pods for events.

**Q:** Ingress vs Service vs Gateway API?
**A:** A Service exposes pods at L4 inside or outside the cluster. Ingress adds L7 host and path routing and TLS through a controller. Gateway API is the newer, more expressive and role-separated replacement (GatewayClass, Gateway, HTTPRoute) that supports weights and rewrites natively instead of annotations.

**Q:** A pod is in CrashLoopBackOff. How do you debug it?
**A:** Run `kubectl describe pod` for events and exit codes, then `kubectl logs --previous` for the crashed run. Typical causes are bad config or env, missing dependencies, a failing liveness probe or OOMKilled; fix the cause and re-apply.

**Q:** Difference between liveness and readiness probes?
**A:** A failing liveness probe makes the kubelet restart the container; a failing readiness probe only removes the pod from Service endpoints until it recovers. Use both, and a startup probe for slow starters.

**Q:** Resource requests vs limits?
**A:** Requests are what the scheduler reserves when placing the pod; limits are the maximum it may use. Exceeding the memory limit gets the container OOM-killed, exceeding CPU gets it throttled.

**Q:** ConfigMap vs Secret, and are Secrets secure?
**A:** Both inject configuration as env vars or files; Secrets are intended for sensitive data. By default they are only base64-encoded, so secure them with RBAC, encryption at rest and external secret managers.

**Q:** If I change a ConfigMap, do running pods update?
**A:** Env vars do not, because they are set at container start; you must restart the pods. Files from a volume-mounted ConfigMap update after a short sync delay (except `subPath` mounts).

**Q:** How do you do a zero-downtime release and a rollback?
**A:** Use a Deployment's RollingUpdate with readiness probes and `maxUnavailable: 0`, watch with `kubectl rollout status`, and revert with `kubectl rollout undo`. Canary or blue/green use weighted routing for finer control.

**Q:** Explain RBAC.
**A:** A Role or ClusterRole lists allowed verbs on resources, and a RoleBinding or ClusterRoleBinding attaches it to a user, group or ServiceAccount. It is allow-only and default-deny; verify with `kubectl auth can-i --as=...`.

**Q:** When would you choose a StatefulSet over a Deployment?
**A:** When each replica needs a stable name, stable DNS through a headless Service and its own persistent volume, such as databases or Kafka. For stateless apps use a Deployment, and for production databases consider a managed service.

**Q:** What is a CRD and an operator?
**A:** A CRD registers a new resource type in the API; a custom controller or operator watches those resources and reconciles real state to the declared spec. Argo CD, Istio and the Prometheus Operator work this way.

**Q:** Scenario: a developer's CI service account was compromised and it had cluster-admin. What went wrong and what do you change?
**A:** The identity had far more permission than a deploy needs, so the attacker inherited it, including reading every Secret. Replace it with a namespaced Role limited to deployments, remove token auto-mounting where unneeded, rotate secrets, and add policy checks and regular RBAC audits.

**Q:** Does Kubernetes still support Docker?
**A:** Images built with Docker run unchanged because they are OCI images. Only the dockershim runtime integration was removed in 1.24; nodes now use containerd or CRI-O (or Docker through cri-dockerd).

## Quiz
### What does a Deployment manage directly?
- [ ] Nodes
- [x] ReplicaSets
- [ ] etcd snapshots
- [ ] Container images
> A Deployment creates and updates ReplicaSets, which in turn create the pods.

### Which component stores all cluster state?
- [ ] kube-scheduler
- [ ] kubelet
- [x] etcd
- [ ] kube-proxy
> etcd is the consistent key-value store that holds every object, which is why it is the backup target.

### A Service shows `<none>` under ENDPOINTS. Which is the most likely cause?
- [ ] The cluster has no DNS
- [x] The Service selector does not match the pod labels
- [ ] The node ran out of disk
- [ ] The image tag is `latest`
> Services find pods only through label selectors, so a mismatch (or no Ready pods) leaves the endpoint list empty.

### You delete a bare pod created with `kubectl apply -f pod.yaml`. What happens?
- [ ] The scheduler recreates it
- [ ] The ReplicaSet recreates it
- [x] It stays deleted because no controller owns it
- [ ] The kubelet restarts it on another node
> Only controllers such as ReplicaSets recreate pods; a bare pod has no owner.

### Which Service type provisions a cloud load balancer through the cloud controller manager?
- [ ] ClusterIP
- [ ] NodePort
- [x] LoadBalancer
- [ ] ExternalName
> LoadBalancer asks the cloud provider for an external load balancer, so on minikube or kind it stays pending.

### You edit a ConfigMap that is injected as an environment variable. What do running pods see?
- [ ] The new value immediately
- [x] The old value until they are restarted
- [ ] The new value after 30 seconds
- [ ] The pods crash
> Environment variables are fixed when the container starts, so a rollout restart is needed.

### What is the effect of a failing readiness probe?
- [ ] The container is restarted
- [ ] The pod is deleted
- [x] The pod is removed from the Service endpoints until it passes
- [ ] The node is cordoned
> Readiness controls whether a pod receives traffic; liveness is the probe that triggers restarts.

### Which statement about Kubernetes Secrets is correct?
- [ ] They are encrypted with AES by default in etcd
- [ ] They cannot be read by anyone with namespace access
- [x] They are base64-encoded by default, so access must be restricted and encryption at rest enabled
- [ ] They are safe to commit to a public Git repository
> Base64 is an encoding, not encryption; protect Secrets with RBAC, etcd encryption and external secret stores.

### Which object ties a Role to a ServiceAccount?
- [ ] ClusterRole
- [x] RoleBinding
- [ ] NetworkPolicy
- [ ] PersistentVolumeClaim
> A Role only lists permissions; the RoleBinding attaches it to a subject.

### Which change triggers a new rollout of a Deployment?
- [ ] Changing `spec.replicas`
- [ ] Editing a ConfigMap that the pods mount
- [x] Changing the pod template, for example the image tag
- [ ] Adding a label to the Deployment's metadata
> Only a change to the pod template creates a new ReplicaSet; scaling just changes the replica count.

### Why will a NetworkPolicy have no effect on some clusters?
- [ ] NetworkPolicies only work in the `default` namespace
- [x] The CNI plugin does not enforce NetworkPolicy
- [ ] Policies need a LoadBalancer Service
- [ ] Policies apply only to nodes
> NetworkPolicy is enforced by the CNI, so you need one such as Calico or Cilium.

### On a Kubernetes cluster you cannot reach an app via Ingress and `kubectl get ingress` shows an empty ADDRESS. What is the first thing to check?
- [ ] Whether the Deployment has 3 replicas
- [x] Whether an Ingress controller is installed and the ingressClassName matches it
- [ ] Whether the Secret is base64-encoded
- [ ] Whether the PVC is Bound
> An Ingress resource is only rules; a controller must watch and implement them.

### Recall (Docker): what does a Kubernetes Pod run?
- [ ] A VM
- [ ] A database only
- [ ] A load balancer
- [x] One or more containers
> A Pod wraps containers sharing a network and volumes.

### Recall (Container Security): which pod setting blocks gaining extra privileges?
- [x] allowPrivilegeEscalation: false
- [ ] replicas: 1
- [ ] hostNetwork: true
- [ ] privileged: true
> It is part of the restricted securityContext.

### Recall (Releases and GitOps): which tool rolls back a Deployment revision?
- [ ] docker rm
- [x] kubectl rollout undo
- [ ] git blame
- [ ] ping
> The Deployment keeps revision history.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `kubectl get <type> [-o wide] [-A]` | List resources; wide adds IP and node, `-A` is all namespaces |
| `kubectl describe <type> <name>` | Full detail and Events, the first debugging step |
| `kubectl apply -f <file or dir>` | Create or update objects declaratively |
| `kubectl delete -f <file>` | Remove exactly what the file defines |
| `kubectl diff -f <file>` | Show what apply would change |
| `kubectl apply --dry-run=server -f <file>` | Validate against the API server without changing anything |
| `kubectl logs <pod> [--previous] [-f]` | Container logs; `--previous` for the crashed run |
| `kubectl exec -it <pod> -- sh` | Open a shell inside a container |
| `kubectl port-forward svc/<name> 8080:80` | Tunnel a local port to a Service for debugging |
| `kubectl scale deploy/<name> --replicas=N` | Change the replica count |
| `kubectl set image deploy/<name> c=img:tag` | Update an image and trigger a rollout |
| `kubectl rollout status\|history\|undo deploy/<name>` | Watch, list or revert rollouts |
| `kubectl rollout restart deploy/<name>` | Rolling restart of all pods |
| `kubectl auth can-i <verb> <res> --as=<who>` | Test RBAC permissions |
| `kubectl top pods\|nodes` | CPU and memory usage (needs metrics-server) |
| `kubectl get events --sort-by=.metadata.creationTimestamp` | Recent cluster events in order |
| `kubectl explain <path>` | Built-in docs for any YAML field |
| `minikube start --driver=docker` | Start a local single-node cluster |
| `minikube image load <img>` | Copy a local Docker image into minikube |
| `Pod` | Smallest unit: containers sharing IP and volumes |
| `ReplicaSet` / `Deployment` | Keeps N pods running / adds rolling updates and rollback |
| `Service` (ClusterIP, NodePort, LoadBalancer) | Stable IP and DNS with load balancing over labelled pods |
| `Ingress` / `Gateway API` | L7 host and path routing and TLS at the cluster edge |
| `ConfigMap` / `Secret` | Non-sensitive config / sensitive data (base64, not encrypted) |
| `PV` / `PVC` / `StorageClass` | Storage, a request for storage, and automatic provisioning |
| `StatefulSet` / `DaemonSet` | Stable-identity pods with own volumes / one pod per node |
| `readiness` / `liveness` probe | Gate traffic / restart a stuck container |
| `requests` / `limits` | Scheduling reservation / hard usage cap |
| `Role` + `RoleBinding` | Namespaced permissions attached to a user or ServiceAccount |
| `NetworkPolicy` | Pod-level firewall; needs a CNI that enforces it |
| `CRD` / operator | Registers a new API type / controller that acts on it |
| `helm upgrade --install <rel> <chart>` | Install or upgrade a packaged chart release |

## Go deeper
- DevOps with Kubernetes (Hideto Saito, Hui-Chuan Chloe Lee, Cheng-Yang Wu; Packt, 2017) — pod lifecycle, probes, QoS, networking internals and logging patterns (check version-specific details against current docs)
- DevOps with OpenShift (Picozzi, Hepburn, O'Connor; O'Reilly/Red Hat, 2017) — how an enterprise Kubernetes distribution adds security and build pipelines
- Kubernetes Day-30 to Day-42 video series (Abhishek Veeramalla) — architecture, pods, Deployments, Services, Ingress, CRDs, ConfigMaps and Secrets, Prometheus and Grafana
- Kubernetes Course - Full Beginners Tutorial (Containerize Your Apps!) — hands-on minikube walkthrough with Deployments and Services
- CNCF Kubernetes and Cloud Native Associate (KCNA) course (Andrew Brown, ExamPro) — broad coverage of objects, networking, storage, security and the CNCF landscape
- Kubernetes Gateway API explained (video) — Ingress limits and GatewayClass, Gateway, HTTPRoute with traffic splitting
- DevOps to DevSecOps in 9 Hours and the Kubernetes RBAC misconfiguration video — RBAC, NetworkPolicy, Kyverno and secrets handling
- Kubernetes documentation — https://kubernetes.io/docs/
- kubectl reference and cheat sheet — https://kubernetes.io/docs/reference/kubectl/
- Gateway API — https://gateway-api.sigs.k8s.io/
- Helm documentation — https://helm.sh/docs/
- minikube documentation — https://minikube.sigs.k8s.io/docs/
