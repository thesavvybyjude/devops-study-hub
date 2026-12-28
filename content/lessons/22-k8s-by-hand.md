---
id: k8s-by-hand
title: "Kubernetes by Hand: kubeadm, etcd and Upgrades"
group: Kubernetes
order: 22
level: advanced
time: 16h
summary: Build a real cluster with kubeadm, understand certificates and static pods, install Gateway API, Helm apps and a StatefulSet, back up and restore etcd, upgrade node by node, then break the cluster on purpose and repair it.
clear: true
---
## Overview
Managed Kubernetes hides the control plane. This module takes the lid off. You first run a small local cluster to install an ingress layer with the Gateway API, an application with Helm, a database in a StatefulSet and a set of access rules. Then you build a real cluster with `kubeadm` on three machines you own: you prepare the nodes, run `kubeadm init` and `join`, follow how certificates and static pods work, install the Cilium network, take an etcd snapshot and restore from it, upgrade the cluster one node at a time, and finally break it on purpose and repair it.

The aim is to be able to answer one question calmly during an outage: which layer is broken? A cluster is layers: machines, the container runtime, the kubelet, the control plane, the network, then your workloads. You learn each layer by building it and each failure by causing it.

You need three Ubuntu 24.04 machines or virtual machines with 2 CPUs, 2 GB of memory and 20 GB of disk each (one control plane and two workers), able to reach each other and the internet. For the local part you need Docker, `kind`, `kubectl` and `helm` on your laptop. Version numbers change quickly, so wherever a command contains a version, check the official Kubernetes docs for the current supported one.

**You will be able to:**
- Describe the layers of a cluster, the reconcile loop, the scheduler, kubelet and static pods.
- Bootstrap a cluster with kubeadm and add a Cilium pod network.
- Install apps with Helm, run a StatefulSet and set RBAC.
- Back up and restore etcd, upgrade node by node and diagnose failures you cause on purpose.

**Before you start:** You know Kubernetes objects ([Kubernetes](#kubernetes)), Linux administration ([Linux for DevOps](#linux)) and certificates at a basic level ([Network Troubleshooting](#network-troubleshooting)).

## Why it matters
**Before:** a team runs a cluster someone else built. A control plane certificate expires on a Friday, the API server stops answering, nobody knows where the certificates live, and the on-call person starts reinstalling.

**After:** the engineer runs `kubeadm certs check-expiration`, sees the expired client certificate, renews it, restarts the static pods and is done in ten minutes. They also have a weekly etcd snapshot, so the worst case is a restore, not a rebuild.

**Real-world example:** the most common cause of a surprise full-cluster outage is not a hack. It is expiry (certificates, tokens, disk) and a failed upgrade nobody rehearsed.

## Diagram
```mermaid
flowchart TD
    subgraph CP[Control plane node]
      KL[kubelet] --> SP[Static pods]
      SP --> API[kube-apiserver]
      SP --> ETCD[(etcd)]
      SP --> SCH[scheduler]
      SP --> CM[controller-manager]
    end
    API --> ETCD
    SCH --> API
    CM --> API
    subgraph W[Worker node]
      WK[kubelet] --> CRI[containerd]
      CRI --> PODS[Your pods]
    end
    WK --> API
    CNI[Cilium] --- PODS
```
The kubelet is the only component installed as a system service. It reads static pod files from a folder and starts the control plane from them, which is how a cluster bootstraps itself.

## Core concepts
### The layers of a cluster
From the bottom: the machine (kernel, swap off, clock in sync), the container runtime (containerd), the kubelet (the node agent), the control plane (API server, etcd, scheduler, controller manager), the network (a CNI plugin such as Cilium) and then add-ons and workloads. When something breaks, check from the bottom up. A pod stuck in `Pending` is a scheduler or capacity problem, but a node that is `NotReady` is almost always the kubelet, the runtime or the network.

<!-- simple: A cluster is a stack: machine, container runtime, kubelet, control plane, then your apps. When something breaks, find which layer. -->
<!-- deep: From the bottom: the machine (kernel, swap off, clock in sync), containerd, the kubelet node agent, control plane components, networking and add-ons, then workloads. -->

### The reconcile loop and operators
Every Kubernetes controller does the same thing forever: read the desired state from the API server, look at reality, and act to make them match. A Deployment controller creates ReplicaSets, a ReplicaSet controller creates pods, the scheduler picks a node for each pod, and the kubelet on that node starts the containers. An **operator** is a controller you write or install for your own kind of object, such as a database, using a CustomResourceDefinition.

This is why you do not "run" things in Kubernetes. You write down what you want and controllers keep working until it is true, including after a crash.

<!-- simple: Every controller does one thing forever: look at what is wanted, look at what exists, fix the difference. Operators apply the same idea to databases and more. -->
<!-- deep: Controllers read desired state from the API server, compare with reality and act. Operators encode operational knowledge for an application as a controller plus CRDs. -->

### Nodes, the scheduler and the kubelet
The **scheduler** watches for pods with no node, filters out nodes that cannot run them (not enough CPU or memory, taints without tolerations, wrong labels) and scores the rest. It writes only one thing: the chosen node name. The **kubelet** on that node sees a pod assigned to it, asks the runtime to pull images and start containers, runs probes and reports status back.

Because the kubelet talks to the runtime through the CRI, the same kubelet works with containerd or CRI-O.

<!-- simple: The scheduler is the matchmaker between pods and nodes. The kubelet is the node's manager who starts what it is told. -->
<!-- deep: The scheduler filters nodes that cannot run a pod, scores the rest and binds the pod. The kubelet watches for pods bound to its node and drives the runtime. -->

### Static pods and how the control plane starts
A **static pod** is defined by a YAML file in a folder on the node, `/etc/kubernetes/manifests` by default, and is run by the kubelet itself with no help from the API server. `kubeadm` writes manifests for `kube-apiserver`, `kube-controller-manager`, `kube-scheduler` and `etcd` there. The kubelet starts them, and then it registers read-only "mirror pods" in the API so you can see them with `kubectl`.

Two consequences matter. To change a control plane flag you edit the manifest file, not a Deployment, and the kubelet restarts the pod. And if you move a manifest out of the folder, the component stops.

<!-- simple: Static pods are started from files on the node itself, which is how the control plane starts before there is an API server. -->
<!-- deep: The kubelet runs manifests from <code>/etc/kubernetes/manifests</code> and creates mirror pods in the API. kubeadm runs apiserver, controller-manager, scheduler and etcd this way. -->

### Certificates and the PKI
A kubeadm cluster is held together by certificates under `/etc/kubernetes/pki`: a cluster CA, the API server's serving certificate, client certificates for the kubelet and the other components, and a separate CA for etcd. Components trust each other because the certificates chain to a CA they know. The kubeconfig files in `/etc/kubernetes` embed client certificates, including `admin.conf` for the cluster admin.

Leaf certificates last one year by default and the CAs ten years. `kubeadm upgrade` renews the leaf certificates as part of the upgrade, so a cluster that is upgraded at least once a year never hits an expiry. Check with `kubeadm certs check-expiration` and renew with `kubeadm certs renew all`.

<!-- simple: A cluster is held together by certificates, like ID cards signed by one authority. They expire, so renewal matters. -->
<!-- deep: Under <code>/etc/kubernetes/pki</code>: a cluster CA, API server serving certificate, client certificates and etcd certificates. kubeadm certificates last about one year unless renewed by upgrades. -->

### Bootstrapping with kubeadm
`kubeadm init` on the first node does the following in order: pre-flight checks, creates the certificates, writes kubeconfigs and static pod manifests, starts the kubelet, waits for the API server, stores the configuration in a ConfigMap and prints a `kubeadm join` command with a bootstrap token. On each worker, `kubeadm join` uses that token to find the API server, verifies the CA with a hash, asks for a client certificate through a certificate signing request and starts its kubelet.

Pre-flight is where most failures happen: swap enabled, the runtime not running, missing kernel modules or ports in use. Read the error, fix the machine and run `kubeadm reset` before trying again.

<!-- simple: kubeadm init follows a fixed recipe: checks, certificates, config files, control plane pods, then prints the join command. -->
<!-- deep: Pre-flight checks, certificates, kubeconfigs, static pod manifests, wait for the control plane, install CoreDNS and kube-proxy, print the join command with a token. -->

### Pod networking with Cilium
A new cluster has nodes but no pod network, so nodes stay `NotReady` and CoreDNS stays `Pending`. A CNI plugin supplies the network: every pod gets an IP, and pods on different nodes can reach each other without NAT. **Cilium** does this with eBPF programs in the kernel, replaces much of `kube-proxy` if you ask it to, and enforces NetworkPolicy. You install it with its CLI or Helm, then check with `cilium status` and its connectivity test.

<!-- simple: A new cluster has machines but no pod network, so nodes stay NotReady until a network plugin such as Cilium is installed. -->
<!-- deep: A CNI plugin supplies pod IPs and routing. Until it runs, nodes are <code>NotReady</code> and CoreDNS is <code>Pending</code>. Cilium uses eBPF and enforces NetworkPolicy. -->

### Gateway API for traffic from outside
The **Gateway API** is the newer, more expressive way to bring traffic into a cluster than Ingress. A **GatewayClass** names the controller, a **Gateway** opens listeners (ports and hostnames) and **HTTPRoute** objects attach to a Gateway and send paths or hosts to Services. Roles are split: the platform team owns the Gateway, application teams own their routes. Gateway API objects are only definitions: you must also install a controller that implements them.

<!-- simple: Gateway API is the newer, more expressive way to bring traffic into a cluster, with roles for who owns what. -->
<!-- deep: A GatewayClass names a controller, a Gateway opens listeners and routes attach rules. It supports weights, header matching and clear ownership. -->

### Helm for applications
**Helm** packages a set of Kubernetes manifests as a **chart** with values you can override, and tracks each install as a **release** with a revision history. `helm install` renders templates with your values and applies them, `helm upgrade` makes a new revision and `helm rollback` returns to an older one. Always read what a chart will create with `helm template` and pin the chart version.

<!-- simple: Helm packages manifests as charts you can install with your own values, and tracks each install as a release you can roll back. -->
<!-- deep: A chart plus values makes a release. <code>helm install</code>, <code>upgrade</code>, <code>history</code> and <code>rollback</code> manage it. Read what a chart will create before installing. -->

### StatefulSets and persistent data
A **StatefulSet** runs pods that need a stable identity: names `db-0`, `db-1`, a headless Service that gives each pod a stable DNS name and a `volumeClaimTemplates` section that gives each pod its own PersistentVolumeClaim that survives restarts. Pods start and stop in order. Use one for a database or anything with local state, and remember that a StatefulSet running one database pod is not a backup strategy.

<!-- simple: A StatefulSet is for pods with names that must stay the same and their own disk, like database members. -->
<!-- deep: Stable names (db-0, db-1), a headless Service for DNS per pod and a volume claim per pod. Ordered start and stop. -->

### Access rights with RBAC
RBAC answers "who may do what to which objects". A **Role** lists allowed verbs on resources in one namespace and a **RoleBinding** gives it to users, groups or ServiceAccounts. **ClusterRole** and **ClusterRoleBinding** work cluster-wide. You test rules with `kubectl auth can-i VERB RESOURCE --as USER -n NAMESPACE`. Start with no rights and add the smallest set.

<!-- simple: RBAC answers who may do what to which objects, with roles and bindings. -->
<!-- deep: Role plus RoleBinding in a namespace, ClusterRole plus ClusterRoleBinding cluster-wide. Verify with <code>auth can-i</code>. -->

### etcd backup and restore
etcd holds all cluster state: every object you created. If you lose it, you lose the cluster. A **snapshot** is a point-in-time copy made with `etcdctl snapshot save`, and a **restore** with `etcdutl snapshot restore` builds a new data directory from it, which you then point the etcd static pod at. Take snapshots on a schedule, copy them off the node and rehearse a restore on a spare cluster. A backup you never restored is only a hope.

<!-- simple: etcd is the cluster's memory. Without a backup, losing it loses the cluster. -->
<!-- deep: A snapshot is a point-in-time copy of etcd. Restore to a new data directory, point the etcd manifest at it and restart. Rehearse on a lab. -->

### Upgrading a cluster node by node
Kubernetes releases a new minor version about three times a year and supports each for roughly a year. You upgrade **one minor version at a time**: control plane first, then workers. The **version skew** rules say the kubelet may be older than the API server by a few minor versions (check the current policy), never newer, and `kubectl` may be one minor version either side.

For each node: upgrade the `kubeadm` package, run `kubeadm upgrade apply` (first control plane node) or `kubeadm upgrade node` (others), **drain** the node so workloads move away, upgrade `kubelet` and `kubectl`, restart the kubelet and **uncordon** the node. Read the release notes for removed APIs first.

<!-- simple: Upgrade one minor version at a time, control plane first, then nodes one by one, draining each. -->
<!-- deep: Kubernetes supports each minor version for about a year. Use <code>kubeadm upgrade plan</code> and <code>apply</code>, then drain, upgrade packages, <code>upgrade node</code> and uncordon each worker. -->

### Breaking it on purpose
You learn most by causing failures in a lab: stop the kubelet, delete a static pod manifest, fill a disk, expire a certificate by changing the clock, remove a CNI file, change a control plane flag to something invalid. For each, write down the symptom you see first, the layer it lives in, the evidence that confirms it and the fix. That table is your troubleshooting map.

<!-- simple: You learn most by breaking a lab on purpose: stop things, delete things, fill the disk, and watch what you see. -->
<!-- deep: Stop the kubelet, delete a static pod manifest, fill a disk, expire a certificate. Each failure has a recognisable symptom and fix. -->

## Commands and examples
Version placeholders are written as shell variables. Set them to a currently supported release from the Kubernetes documentation before you run a command.

### Local cluster for the add-on labs
`kind` runs a cluster in Docker containers on your laptop. This config opens ports 80 and 443 on one control-plane node.

```yaml
# kind-config.yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
    extraPortMappings:
      - containerPort: 80
        hostPort: 8080
        protocol: TCP
  - role: worker
  - role: worker
```

```bash
kind create cluster --name lab --config kind-config.yaml
kubectl cluster-info --context kind-lab
kubectl get nodes -o wide
```

**Predict first.** What does the kind config expose? <details><summary>Check your prediction</summary>Ports 80 and 443 on the control-plane node, for ingress labs. Not run here: no Docker.</details>

**Trace it.**
1. Write the config.
2. Create the cluster.
3. Check nodes.
4. Delete later.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kind create cluster --config ___
```
<details><summary>Check the blanks</summary><code>kind.yaml</code></details>

### Install the Gateway API and a route
Install the standard CRDs, then a controller of your choice. The release version is a variable; check the Gateway API project for the current one. Envoy Gateway is one controller; any conformant controller works.

```bash
GW_VERSION=v1.3.0   # check https://github.com/kubernetes-sigs/gateway-api/releases
kubectl apply -f "https://github.com/kubernetes-sigs/gateway-api/releases/download/${GW_VERSION}/standard-install.yaml"
kubectl get crd gateways.gateway.networking.k8s.io
```

```yaml
# gateway.yaml
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: lab
spec:
  controllerName: example.com/gateway-controller   # replace with your controller's name
---
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: web
spec:
  gatewayClassName: lab
  listeners:
    - name: http
      port: 80
      protocol: HTTP
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: hello
spec:
  parentRefs:
    - name: web
  hostnames: ["hello.local"]
  rules:
    - matches:
        - path: { type: PathPrefix, value: / }
      backendRefs:
        - name: hello
          port: 80
```

**Predict first.** What do the Gateway API CRDs add? <details><summary>Check your prediction</summary>New object kinds (Gateway, HTTPRoute) that a controller then implements. Not run here: needs a cluster.</details>

**Trace it.**
1. Install the CRDs.
2. Install a controller.
3. Create a Gateway.
4. Create a route.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl apply -f ___
```
<details><summary>Check the blanks</summary><code>standard-install.yaml</code> (the Gateway API release manifest)</details>

### Install an application with Helm
Add a repository, read what it will create, install with your own values and look at the history.

```bash
helm repo add podinfo https://stefanprodan.github.io/podinfo   # a small demo app
helm repo update
helm show values podinfo/podinfo | head -40
helm template web podinfo/podinfo --set service.type=ClusterIP | head -60
helm install web podinfo/podinfo --set service.type=ClusterIP --namespace demo --create-namespace
helm list -n demo
helm upgrade web podinfo/podinfo --set replicaCount=2 --set service.type=ClusterIP -n demo
helm history web -n demo
helm rollback web 1 -n demo
```

**Predict first.** Why read what a chart will create before installing? <details><summary>Check your prediction</summary>A chart can create many resources and permissions, so you check them first. Not run here: needs a cluster and network.</details>

**Trace it.**
1. Add the repo.
2. Show or template.
3. Install with values.
4. Look at history.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
helm ___ myrelease repo/chart
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Run a database in a StatefulSet
A headless Service, a StatefulSet with its own volume per pod and a Secret for the password. Use this for learning, not as your production database design.

```yaml
# db.yaml
apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
    - port: 5432
---
apiVersion: v1
kind: Secret
metadata:
  name: db-secret
type: Opaque
stringData:
  POSTGRES_PASSWORD: change-me-lab-only
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 1
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
        - name: postgres
          image: postgres:16
          envFrom:
            - secretRef:
                name: db-secret
          ports:
            - containerPort: 5432
          volumeMounts:
            - name: data
              mountPath: /var/lib/postgresql/data
              subPath: pgdata
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 1Gi
```

```bash
kubectl apply -f db.yaml
kubectl get pods,pvc -l app=db
kubectl exec db-0 -- psql -U postgres -c "create table t(id int); insert into t values (1);"
kubectl delete pod db-0
kubectl wait --for=condition=Ready pod/db-0 --timeout=120s
kubectl exec db-0 -- psql -U postgres -c "select * from t;"
```

**Predict first.** Why does each database pod get its own volume? <details><summary>Check your prediction</summary>Each replica needs its own data that survives restarts, via volumeClaimTemplates. Not run here: needs a cluster.</details>

**Trace it.**
1. Headless Service.
2. StatefulSet.
3. Secret for password.
4. Check PVCs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
serviceName: ___
```
<details><summary>Check the blanks</summary><code>db</code> (the headless Service name)</details>

### Give a user read access only
A Role that reads pods in one namespace and a binding to a user, then a test with `can-i`.

```yaml
# rbac.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: demo
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-pods
  namespace: demo
subjects:
  - kind: User
    name: amaka
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io
```

```bash
kubectl apply -f rbac.yaml
kubectl auth can-i list pods -n demo --as amaka
kubectl auth can-i delete pods -n demo --as amaka
kubectl auth can-i list pods -n default --as amaka
```

**Predict first.** What does can-i say for a verb the user does not have? <details><summary>Check your prediction</summary><code>no</code>. Not run here: needs a cluster.</details>

**Trace it.**
1. Create the Role.
2. Bind to the user.
3. Test allowed verbs.
4. Test a denied verb.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl auth can-i delete pods --as=___
```
<details><summary>Check the blanks</summary><code>jane</code> (the user)</details>

### Prepare every machine for kubeadm
Run this on all three machines. It turns off swap, loads the kernel modules, sets the network sysctls and installs containerd with the systemd cgroup driver.

```bash
sudo swapoff -a
sudo sed -i '/ swap / s/^/#/' /etc/fstab

cat <<'EOF' | sudo tee /etc/modules-load.d/k8s.conf
overlay
br_netfilter
EOF
sudo modprobe overlay
sudo modprobe br_netfilter

cat <<'EOF' | sudo tee /etc/sysctl.d/k8s.conf
net.bridge.bridge-nf-call-iptables  = 1
net.bridge.bridge-nf-call-ip6tables = 1
net.ipv4.ip_forward                 = 1
EOF
sudo sysctl --system

sudo apt-get update
sudo apt-get install -y containerd
sudo mkdir -p /etc/containerd
containerd config default | sudo tee /etc/containerd/config.toml > /dev/null
sudo sed -i 's/SystemdCgroup = false/SystemdCgroup = true/' /etc/containerd/config.toml
sudo systemctl restart containerd
sudo systemctl enable containerd
```

**Predict first.** Why turn swap off? <details><summary>Check your prediction</summary>The kubelet by default will not run with swap on. Not run here: needs root on a VM.</details>

**Trace it.**
1. Turn swap off.
2. Load kernel modules.
3. Set sysctls.
4. Install containerd.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo swapoff -___
```
<details><summary>Check the blanks</summary><code>a</code></details>

### Install the Kubernetes packages
The package repository is per minor version. Set the minor version you want, install and hold the packages so an unattended upgrade cannot move them.

```bash
K8S_MINOR=v1.37   # choose a supported minor from kubernetes.io/releases
sudo apt-get install -y apt-transport-https ca-certificates curl gpg
sudo mkdir -p -m 755 /etc/apt/keyrings
curl -fsSL "https://pkgs.k8s.io/core:/stable:/${K8S_MINOR}/deb/Release.key" \
  | sudo gpg --dearmor -o /etc/apt/keyrings/kubernetes-apt-keyring.gpg
echo "deb [signed-by=/etc/apt/keyrings/kubernetes-apt-keyring.gpg] https://pkgs.k8s.io/core:/stable:/${K8S_MINOR}/deb/ /" \
  | sudo tee /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
sudo apt-get install -y kubelet kubeadm kubectl
sudo apt-mark hold kubelet kubeadm kubectl
sudo systemctl enable --now kubelet
```

**Predict first.** Why hold the Kubernetes packages? <details><summary>Check your prediction</summary>So an ordinary apt upgrade does not change versions unexpectedly. Not run here: needs root and network.</details>

**Trace it.**
1. Choose a minor version.
2. Add the repo.
3. Install.
4. Hold.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt-mark ___ kubelet kubeadm kubectl
```
<details><summary>Check the blanks</summary><code>hold</code></details>

### Initialise the control plane
Run only on the first machine. Use its private IP for the advertise address. Cilium does not require a pod CIDR flag in its default mode.

```bash
sudo kubeadm init --apiserver-advertise-address=<control-plane-ip> --node-name=cp1
mkdir -p $HOME/.kube
sudo cp /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown "$(id -u):$(id -g)" $HOME/.kube/config
kubectl get nodes
kubectl get pods -A
```

**Predict first.** Which address do you pass and why the private IP? <details><summary>Check your prediction</summary>The control plane's private IP as the advertise address, so nodes join over the internal network. Not run here: needs machines.</details>

**Trace it.**
1. Run init.
2. Copy kubeconfig.
3. Check pods.
4. Save the join command.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo kubeadm init --apiserver-advertise-address=___
```
<details><summary>Check the blanks</summary><code>&lt;private-ip&gt;</code></details>

### Join the workers
Use the exact command printed by `init`. If you lost it, make a new one on the control plane.

```bash
# on the control plane
sudo kubeadm token create --print-join-command

# on each worker, with the output of the command above
sudo kubeadm join <control-plane-ip>:6443 --token <token> --discovery-token-ca-cert-hash sha256:<hash>

# back on the control plane
kubectl get nodes
```

**Predict first.** What if you lost the join command? <details><summary>Check your prediction</summary>Create a new one on the control plane with <code>kubeadm token create --print-join-command</code>. Not run here: needs a cluster.</details>

**Trace it.**
1. Run the join.
2. Check nodes.
3. Wait for Ready.
4. Label workers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubeadm token create --print-join-___
```
<details><summary>Check the blanks</summary><code>command</code></details>

### Install the Cilium network
Install the Cilium CLI from its releases page, then install and wait. Nodes turn `Ready` and CoreDNS starts.

```bash
cilium install
cilium status --wait
kubectl get nodes
kubectl -n kube-system get pods -l k8s-app=kube-dns
cilium connectivity test
```

**Predict first.** What changes when Cilium is installed? <details><summary>Check your prediction</summary>Nodes turn Ready and CoreDNS starts. Not run here: needs a cluster.</details>

**Trace it.**
1. Install the CLI.
2. cilium install.
3. cilium status --wait.
4. Check nodes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cilium ___ --wait
```
<details><summary>Check the blanks</summary><code>status</code></details>

### Look at the static pods and the certificates
See the files the kubelet runs, the mirror pods in the API and the certificate dates.

```bash
sudo ls /etc/kubernetes/manifests
sudo grep staticPodPath /var/lib/kubelet/config.yaml
kubectl -n kube-system get pods -o wide | grep -E 'etcd|apiserver|scheduler|controller'
sudo kubeadm certs check-expiration
sudo ls /etc/kubernetes/pki /etc/kubernetes/pki/etcd
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -subject -dates
```

**Predict first.** Where do static pod manifests live? <details><summary>Check your prediction</summary><code>/etc/kubernetes/manifests</code>, and the certificates in <code>/etc/kubernetes/pki</code>. Not run here: needs a control plane node.</details>

**Trace it.**
1. List manifests.
2. List mirror pods.
3. Check certificates.
4. Read dates.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo kubeadm certs ___
```
<details><summary>Check the blanks</summary><code>check-expiration</code></details>

### Take an etcd snapshot
Run on the control plane node. `etcdctl` can come from the `etcd-client` package or from inside the etcd pod.

```bash
sudo apt-get install -y etcd-client
sudo ETCDCTL_API=3 etcdctl snapshot save /var/backups/etcd-$(date +%F).db \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key
sudo ETCDCTL_API=3 etcdctl snapshot status /var/backups/etcd-$(date +%F).db --write-out=table
```

**Predict first.** Which tool takes the snapshot? <details><summary>Check your prediction</summary><code>etcdctl snapshot save</code> with the right certificates. Not run here: needs an etcd node.</details>

**Trace it.**
1. Find the certificates.
2. Save a snapshot.
3. Verify it.
4. Copy it off the node.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
etcdctl snapshot ___ /backup/etcd.db
```
<details><summary>Check the blanks</summary><code>save</code></details>

### Restore etcd from a snapshot
The cluster is down while you do this, so rehearse it on a lab cluster. Restore to a new directory, point the static pod at it and let the kubelet restart etcd.

```bash
sudo mv /etc/kubernetes/manifests/etcd.yaml /tmp/etcd.yaml      # stops etcd
sudo etcdutl snapshot restore /var/backups/etcd-2026-12-12.db --data-dir /var/lib/etcd-restored
sudo sed -i 's#path: /var/lib/etcd$#path: /var/lib/etcd-restored#' /tmp/etcd.yaml
sudo mv /tmp/etcd.yaml /etc/kubernetes/manifests/etcd.yaml      # starts etcd on restored data
sleep 30
kubectl get nodes
kubectl get pods -A | head
```

**Predict first.** Why rehearse an etcd restore? <details><summary>Check your prediction</summary>The cluster is down while you do it, so practice on a lab first. Not run here: needs an etcd node.</details>

**Trace it.**
1. Restore to a new directory.
2. Point the manifest at it.
3. Wait for etcd.
4. Check the API.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
etcdctl snapshot ___ /backup/etcd.db --data-dir /var/lib/etcd-new
```
<details><summary>Check the blanks</summary><code>restore</code></details>

### Upgrade the control plane
One minor version at a time. Replace the version numbers with the real next version shown by `kubeadm upgrade plan`.

```bash
NEXT_MINOR=v1.38      # one minor version above your current one
NEXT_PATCH=1.38.0     # the exact patch version shown by apt-cache madison kubeadm
sudo sed -i "s#stable:/v[0-9.]*#stable:/${NEXT_MINOR}#" /etc/apt/sources.list.d/kubernetes.list
sudo apt-get update
sudo apt-mark unhold kubeadm
sudo apt-get install -y "kubeadm=${NEXT_PATCH}-*"
sudo apt-mark hold kubeadm
sudo kubeadm upgrade plan
sudo kubeadm upgrade apply "v${NEXT_PATCH}"
kubectl drain cp1 --ignore-daemonsets
sudo apt-mark unhold kubelet kubectl
sudo apt-get install -y "kubelet=${NEXT_PATCH}-*" "kubectl=${NEXT_PATCH}-*"
sudo apt-mark hold kubelet kubectl
sudo systemctl daemon-reload
sudo systemctl restart kubelet
kubectl uncordon cp1
```

**Predict first.** What is the upgrade order? <details><summary>Check your prediction</summary>Control plane first, one minor version at a time. Not run here: needs a cluster.</details>

**Trace it.**
1. Plan.
2. Apply on the control plane.
3. Upgrade kubelet.
4. Restart.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo kubeadm upgrade ___ v1.38.x
```
<details><summary>Check the blanks</summary><code>apply</code></details>

### Upgrade a worker
The same idea with `upgrade node`. Drain from the control plane, work on the worker, uncordon from the control plane.

```bash
# on the control plane
kubectl drain worker1 --ignore-daemonsets --delete-emptydir-data

# on worker1, after changing the apt repository and installing kubeadm as above
sudo kubeadm upgrade node
sudo apt-get install -y "kubelet=${NEXT_PATCH}-*" "kubectl=${NEXT_PATCH}-*"
sudo systemctl daemon-reload
sudo systemctl restart kubelet

# on the control plane
kubectl uncordon worker1
kubectl get nodes
```

**Predict first.** Which node commands do you run from where? <details><summary>Check your prediction</summary>Drain and uncordon from the control plane, upgrade on the worker. Not run here: needs a cluster.</details>

**Trace it.**
1. Drain.
2. Upgrade node.
3. Restart kubelet.
4. Uncordon.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl drain node1 --ignore-daemonsets --delete-___-data
```
<details><summary>Check the blanks</summary><code>emptydir</code></details>

### Break the cluster on purpose
Each step shows a failure, what you will notice, and the fix. Do them one at a time on the lab cluster.

```bash
# 1. Stop the kubelet on a worker: the node turns NotReady after about 40 seconds
sudo systemctl stop kubelet
kubectl get nodes -w
sudo systemctl start kubelet

# 2. Remove the scheduler's static pod: new pods stay Pending
sudo mv /etc/kubernetes/manifests/kube-scheduler.yaml /tmp/
kubectl run test --image=nginx && kubectl get pod test
sudo mv /tmp/kube-scheduler.yaml /etc/kubernetes/manifests/

# 3. Break the CNI: new pods stay ContainerCreating
sudo mv /etc/cni/net.d /etc/cni/net.d.off
kubectl run test2 --image=nginx && kubectl describe pod test2 | tail -5
sudo mv /etc/cni/net.d.off /etc/cni/net.d
```

**Predict first.** What do you expect after stopping the kubelet on a worker? <details><summary>Check your prediction</summary>The node becomes NotReady after a short time, and its pods get rescheduled elsewhere eventually. Not run here: needs a lab cluster.</details>

**Trace it.**
1. Stop kubelet.
2. Watch node status.
3. Restart.
4. Confirm recovery.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo systemctl ___ kubelet
```
<details><summary>Check the blanks</summary><code>stop</code></details>

## Try it
### Lab 1: A local cluster with an app and a route
Goal: traffic from your laptop reaches a pod through the Gateway API.
1. Create the kind cluster from the config.
2. Install the Gateway API CRDs and a controller.
3. Deploy a simple web Deployment and a Service named `hello`, then apply the Gateway and HTTPRoute.
4. Call it with `curl -H "Host: hello.local" http://localhost:8080/`.

**Verify:** the curl returns the page from your Deployment. `kubectl get httproute hello -o yaml` shows `Accepted: True` in its status.

### Lab 2: State that survives
Goal: prove a StatefulSet keeps its data.
1. Apply the database manifest.
2. Create a table and a row.
3. Delete the pod and wait for it to come back.

**Verify:** the row is still there after the pod restart, and `kubectl get pvc` still shows one bound claim named `data-db-0`.

### Lab 3: Build a three-node cluster with kubeadm
Goal: a real cluster you built yourself.
1. Prepare all three machines, install the packages, run `init` and the two `join` commands.
2. Install Cilium and wait for `Ready`.
3. Run `cilium connectivity test`.

**Verify:** `kubectl get nodes` lists three `Ready` nodes and `kubectl get pods -A` shows no pod stuck in `Pending` or `CrashLoopBackOff`.

### Lab 4: Back up, destroy and restore
Goal: survive losing the cluster state.
1. Create a Deployment named `before-backup` and take an etcd snapshot.
2. Create a Deployment named `after-backup`.
3. Restore the snapshot as in the example.

**Verify:** after the restore `before-backup` exists and `after-backup` does not. Write down how long the restore took.

### Lab 5: Upgrade one minor version
Goal: upgrade without downtime for a two-replica app.
1. Run a two-replica Deployment spread across the workers.
2. Upgrade the control plane, then each worker, draining before and uncordoning after.
3. Watch the app with a `curl` loop from another machine during the whole upgrade.

**Verify:** `kubectl get nodes` shows the new version everywhere and the `curl` loop never failed for more than a few seconds.

### Lab 6: Break it and repair it
Goal: a troubleshooting table you wrote yourself.
1. Cause the three failures from the example, plus one of your own.
2. For each, write the first symptom, the layer, the evidence command and the fix.
3. Ask a friend to break something while you look away, then repair it from your table.

**Verify:** the cluster is healthy again, and every row of your table names a command you ran as evidence.

## Common mistakes
- **Swap left on** — the kubelet refuses to start or behaves oddly → turn swap off and remove it from `/etc/fstab`.
- **Runtime uses the wrong cgroup driver** — pods restart in a loop → set `SystemdCgroup = true` in containerd to match the kubelet.
- **Installing `kubeadm` without holding the packages** — an `apt upgrade` moves the cluster version by accident → `apt-mark hold` and upgrade deliberately.
- **Skipping a minor version in an upgrade** — it is unsupported and can break the cluster → upgrade one minor at a time.
- **Upgrading workers before the control plane** — the kubelet must never be newer than the API server → control plane first.
- **Backups kept on the same node** — losing the node loses the backup too → copy snapshots off the machine and test a restore.
- **Editing a control plane flag in the wrong place** — a typo in a static pod manifest takes down the API server → copy the file first and check `crictl ps -a` and the kubelet log after the edit.
- **Forgetting certificate expiry** — the API server stops trusting its clients one year after install → check expiry monthly and upgrade at least yearly.
- **Treating a StatefulSet with one replica as a backup** — a deleted claim loses the data → back up the database itself.

## Security notes
- **Protect `admin.conf` and the PKI folder** — they are cluster-admin keys; restrict file permissions and do not copy them into chat or repositories.
- **Use RBAC with least privilege** — create a Role per job instead of handing out `cluster-admin`, and test with `kubectl auth can-i`.
- **Rotate and expire bootstrap tokens** — they are short-lived by default, so do not make permanent ones.
- **Restrict etcd access** — it holds Secrets, so only the API server should reach port 2379 and snapshots must be stored encrypted and access-controlled.
- **Enable encryption at rest for Secrets and NetworkPolicies** — default Secrets are only base64 encoded and default networking is flat.
- **Keep the cluster upgraded** — old minors stop receiving security fixes, so a cluster you never upgrade becomes a risk.

## Interview questions
**Q:** What happens when you run `kubeadm init`?
**A:** It runs pre-flight checks, creates the certificates and kubeconfigs, writes static pod manifests for the control plane, starts the kubelet, waits for the API server, stores the configuration and prints a join command with a token.

**Q:** What is a static pod and why does it matter?
**A:** A pod defined by a file on a node's disk and run by the kubelet itself, without the API server. kubeadm uses static pods for the control plane so the cluster can bootstrap itself.

**Q:** Why are new nodes `NotReady` until you install a CNI plugin?
**A:** The kubelet reports the node not ready while no network plugin is configured. Once the CNI is installed, pods get IPs and the node becomes ready.

**Q:** How do you back up and restore etcd?
**A:** `etcdctl snapshot save` with the endpoint and the etcd certificates, copied off the node. Restore with `etcdutl snapshot restore` into a new data directory, then point the etcd static pod at it.

**Q:** How do you upgrade a kubeadm cluster?
**A:** One minor version at a time. Upgrade `kubeadm`, run `kubeadm upgrade apply` on the first control plane node, then drain each node, upgrade kubelet and kubectl, restart the kubelet and uncordon. Read the release notes for removed APIs first.

**Q:** What is version skew?
**A:** The allowed difference between component versions. The kubelet may be older than the API server within a limit but never newer, and `kubectl` can be one minor version either way.

**Q:** What is the difference between Ingress and the Gateway API?
**A:** Gateway API splits infrastructure (GatewayClass, Gateway) from application routing (HTTPRoute), supports more protocols and is more expressive and portable than Ingress annotations.

**Q:** When do you use a StatefulSet instead of a Deployment?
**A:** When each pod needs a stable name, stable storage or ordered startup, such as a database or a clustered system.

**Q:** How do you check what a user can do in a cluster?
**A:** `kubectl auth can-i VERB RESOURCE --as USER -n NAMESPACE`, and read the Roles and bindings.

**Q:** A pod is `Pending`. Where do you look?
**A:** `kubectl describe pod` events: not enough resources, unmatched taints or node selectors, an unbound volume claim, or a scheduler that is not running.

**Q:** What does etcd store and why does it matter that it is backed up?
**A:** etcd holds all cluster state: objects, config and secrets. Losing it means losing the cluster's record of what should exist, so I take regular snapshots, store them off the node and test a restore.

**Q:** Walk through what happens between `kubectl apply` and a running pod.
**A:** The API server authenticates, validates and stores the object in etcd. The scheduler picks a node for the unscheduled pod, then the kubelet on that node sees it, asks the container runtime to pull images and start containers, and reports status back.

**Q:** A node shows NotReady. Where do you look?
**A:** I check the kubelet service and its logs, the container runtime, the node's resources and disk, network connectivity to the API server and the node conditions from `kubectl describe node`. Certificates and time skew are also worth checking.

**Q:** Why drain a node before maintenance?
**A:** Draining cordons the node and evicts its pods so they are rescheduled elsewhere gracefully, respecting pod disruption budgets. Rebooting without draining causes avoidable downtime.

## Quiz
### Where does kubeadm put the control plane component definitions?
- [ ] In Deployments in the `default` namespace
- [x] As static pod manifests in `/etc/kubernetes/manifests`
- [ ] In a Helm chart
- [ ] In the container registry
> The kubelet runs those files directly, which lets the control plane start before the API server exists.

### What keeps a node `NotReady` on a fresh cluster until you act?
- [ ] A missing ingress controller
- [x] No CNI network plugin installed
- [ ] An empty namespace
- [ ] A missing Service
> Without a CNI the kubelet reports the network as not ready, so the node stays `NotReady` and CoreDNS cannot start.

### In what order do you upgrade a cluster?
- [ ] Workers first, then the control plane
- [x] Control plane first, then workers, one minor version at a time
- [ ] All nodes at once
- [ ] Skip minor versions to save time
> The kubelet must not be newer than the API server, and skipping minors is unsupported.

### What does `kubectl drain` do?
- [ ] Deletes the node permanently
- [x] Marks the node unschedulable and evicts its pods so they move elsewhere
- [ ] Restarts the kubelet
- [ ] Wipes the disk
> Drain is the safe way to empty a node before maintenance, and `uncordon` makes it schedulable again.

### What is a good test of an etcd backup?
- [ ] Checking the file size
- [x] Restoring it on a spare cluster and checking the objects are there
- [ ] Reading the file in a text editor
- [ ] Copying it to the same disk
> Only a restore proves the backup is usable.

### Which command shows when the control plane certificates expire?
- [ ] `kubectl get certs`
- [x] `kubeadm certs check-expiration`
- [ ] `systemctl status kubelet`
- [ ] `cilium status`
> kubeadm tracks the certificates it created under `/etc/kubernetes/pki` and lists their expiry.

### What does a StatefulSet give each pod that a Deployment does not?
- [ ] More CPU
- [x] A stable name and its own persistent volume claim
- [ ] A public IP address
- [ ] A faster scheduler
> Names like `db-0` and per-pod volumes survive restarts, which stateful systems need.

### Which Gateway API object attaches paths and hosts to Services?
- [ ] GatewayClass
- [ ] Gateway
- [x] HTTPRoute
- [ ] Namespace
> A GatewayClass names the controller, a Gateway opens listeners, and HTTPRoutes map requests to backends.

### Why does `kubeadm init` fail if swap is on?
- [ ] Swap breaks DNS
- [x] The kubelet's default requires swap to be off, so pre-flight checks fail
- [ ] Swap fills the etcd disk
- [ ] containerd refuses to start
> Kubernetes scheduling assumes memory limits are real, so swap must be off unless you configure it deliberately.

### You edit `/etc/kubernetes/manifests/kube-apiserver.yaml` with a typo and the API stops. What is the safest recovery?
- [ ] Reinstall the cluster
- [x] Restore the saved copy of the manifest and let the kubelet restart the pod, checking `crictl ps -a` and the kubelet logs
- [ ] Delete the node object
- [ ] Reboot all workers
> The kubelet reads the file, so fixing the file fixes the pod. That is why you copy a manifest before editing it.

### Recall (Kubernetes): what does the scheduler do?
- [ ] Stores data
- [ ] Routes traffic
- [x] Chooses a node for a pod
- [ ] Builds images
> The scheduler binds unscheduled pods to nodes.

### Recall (Kubernetes Security): why back up etcd?
- [ ] It holds images
- [ ] It holds logs only
- [x] It holds all cluster state
- [ ] It speeds up pods
> Lose etcd and you lose the cluster's objects.

### Recall (Infrastructure as Code Cluster): why do upgrades use serial: 1?
- [ ] It is faster
- [ ] It saves money
- [ ] It skips drain
- [x] One node at a time keeps the cluster available
> Rolling through nodes limits risk.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `kubeadm init` | Create the first control plane node |
| `kubeadm join` | Add a node using a token and the CA hash |
| `kubeadm token create --print-join-command` | Make a new join command |
| `kubeadm certs check-expiration` | List certificate expiry dates |
| `kubeadm certs renew all` | Renew all leaf certificates |
| `kubeadm upgrade plan` / `apply` | Check and run a control plane upgrade |
| `kubeadm upgrade node` | Upgrade the kubelet config on another node |
| `kubectl drain NODE --ignore-daemonsets` | Evict pods before maintenance |
| `kubectl uncordon NODE` | Allow pods back onto the node |
| `/etc/kubernetes/manifests` | Static pod folder |
| `/etc/kubernetes/pki` | Cluster certificates and keys |
| `etcdctl snapshot save` / `etcdutl snapshot restore` | Back up and restore etcd |
| `crictl ps -a` | List containers when the API is down |
| `helm install/upgrade/rollback/history` | Manage a chart release |
| `kubectl auth can-i VERB RES --as USER` | Test RBAC |

## Go deeper
- Kubernetes documentation, Creating a cluster with kubeadm: https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/
- Kubernetes documentation, Upgrading kubeadm clusters: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
- Kubernetes documentation, Operating etcd clusters: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
- Kubernetes version skew policy: https://kubernetes.io/releases/version-skew-policy/
- Gateway API: https://gateway-api.sigs.k8s.io/
- Cilium documentation: https://docs.cilium.io/
- Helm documentation: https://helm.sh/docs/
- Kubernetes the Hard Way (Kelsey Hightower) for building every piece with no installer.
- [Kubernetes](#kubernetes) and [Kubernetes Security](#k8s-security) in this course.
