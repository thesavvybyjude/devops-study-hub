---
id: k8s-security
title: Kubernetes Security
group: Kubernetes
order: 21
level: advanced
time: 9h
summary: Lock down a Kubernetes cluster with RBAC, Secrets handling, NetworkPolicies, Pod Security and admission policies so one mistake cannot become a full compromise.
clear: true
---
## Overview
A default Kubernetes cluster is built to be easy to use, not hard to attack. Every pod can talk to every other pod, containers run as root unless you say otherwise, Secrets are only base64-encoded, and anyone who gets a powerful credential can do anything. **Kubernetes security** is the set of controls you add so that a single bug, leaked token or sloppy manifest stays a small problem instead of a cluster takeover.

In the DevOps pipeline this topic sits at the **Run** stage, but it only works if you shift it left. You scan the image and the manifests in CI (Trivy, Checkov, Kubescape), you enforce rules at the door with admission policies (Pod Security Admission, Kyverno), and you limit what workloads can do once they run (RBAC, NetworkPolicy, securityContext). Git and GitOps (Argo CD) give you the audit trail for every change.

The mental model has four layers, often called the 4Cs: **Cloud/infrastructure, Cluster, Container, Code**. Each layer assumes the one inside it can fail. This lesson focuses on the cluster and container layers, with enough on supply chain, secrets and monitoring to connect them.

After this lesson you will be able to: audit and write least-privilege RBAC and verify it with `kubectl auth can-i`; handle Secrets without leaking them; apply default-deny NetworkPolicies; enforce the Pod Security "restricted" profile; write a Kyverno policy that blocks bad manifests; scan images and manifests in CI; and explain each control in an interview.

**You will be able to:**
- Explain the 4Cs and the three gates every API request passes: authentication, authorization, admission.
- Write least-privilege RBAC and ServiceAccounts, and audit over-privileged bindings.
- Handle Secrets honestly, and harden pods with securityContext, Pod Security Admission and NetworkPolicy.
- Enforce policy at admission, scan images and manifests, and detect with audit logs and runtime tools.

**Before you start:** You know Pods, Deployments and RBAC basics ([Kubernetes](#kubernetes)) and container hardening ([Container Security](#container-security)).

## Why it matters
**Before:** a team ships fast. The CI service account is bound to `cluster-admin` "because the deploy failed once". The database password sits in plain text in the Deployment YAML. Every pod runs as root and can reach the database. Dashboards are green, pods are `Running`, and nobody notices that the app prints its environment variables on its home page.

**After:** CI has a namespaced Role that can only update Deployments. Passwords come from a Secret (or an external secret store), and RBAC stops developers reading them. A NetworkPolicy lets only the backend reach the database. Pods run as non-root with a read-only filesystem and no extra privileges. An admission policy rejects any manifest that breaks these rules before it is stored.

**Real example:** in the incident-style lab series this lesson draws on, a pipeline and cluster looked perfectly healthy while the app leaked `DB_PASSWORD` over HTTP and the CI identity could read every Secret and delete every workload. Nothing was "broken", so monitoring stayed quiet. The lesson of that lab is the lesson of this topic: a healthy cluster is not a secure cluster, and the fix is several small controls layered together, not one big switch. Real-world breaches of exposed dashboards, over-privileged tokens and open kubelet ports follow the same pattern.

## Diagram
```mermaid
flowchart LR
    U[kubectl or CI or pod] --> AUTHN[1 Authenticate]
    AUTHN --> AUTHZ[2 RBAC authorize]
    AUTHZ --> ADM[3 Admission control]
    ADM -->|Pod Security and Kyverno| ETCD[(etcd)]
    ETCD --> KL[kubelet runs pod]
    KL --> POD[Pod with securityContext]
    POD -->|NetworkPolicy| NET[Allowed traffic only]
    SEC[Secrets] -.->|encrypted at rest| ETCD
    CI[CI scan Trivy Checkov] -.->|blocks bad image and YAML| U
```

## Core concepts
### The shared attack surface and the 4Cs
Think of the cluster as a building. The **API server** is the front desk: every action goes through it. **etcd** is the vault holding all state, including Secrets. The **kubelet** on each node is the caretaker with a master key to that floor. If an attacker reaches the desk with a strong badge, the vault, or a node, the rest falls fast.

The 4Cs layer your defence: **Cloud** (VPC, IAM, private API endpoint), **Cluster** (RBAC, admission, network policy), **Container** (non-root, minimal image, scanned), **Code** (no hardcoded secrets, dependency scanning). You cannot skip a layer because the others exist. Also remember **shared responsibility**: on EKS, AKS or GKE the provider secures the control plane, you secure workloads, RBAC and config.

<!-- simple: The cluster is a building. The API server is the front desk, etcd is the records room, nodes are the offices. Defend each layer: cloud, cluster, container and code. -->
<!-- deep: The 4Cs: Cloud, Cluster, Container, Code, each layer building on the one outside it. The API server and etcd are the crown jewels: everything goes through one and all state lives in the other. -->

### Authentication, authorization, admission
Every API request passes three gates in order. **Authentication** answers "who are you?" (client certificate, OIDC token, ServiceAccount token). **Authorization** answers "may you do this?" (RBAC). **Admission control** answers "is this object acceptable?" (Pod Security Admission, Kyverno, OPA Gatekeeper) and can reject or modify the request. Only after all three is the object saved to etcd.

Kubernetes has **no user object** and no `useradd`. Human identity comes from outside: OIDC and SSO providers such as Keycloak or Okta, AWS IAM on EKS, Entra ID on AKS. It is like "Login with Google": the cluster trusts the identity provider and then applies its own RBAC. Workloads use **ServiceAccounts**, which are plain YAML resources.

<!-- simple: Every request passes three doors: who are you, are you allowed, and does the request itself look acceptable. -->
<!-- deep: Authentication (certificates, OIDC, tokens), authorization (RBAC), then admission (validating and mutating policy). A request must pass all three. -->

### RBAC: subject, role, binding
RBAC has three parts. A **subject** (user, group or ServiceAccount) is the who. A **Role** is a list of allowed verbs on resources inside one namespace; a **ClusterRole** is the same cluster-wide (and covers non-namespaced things like nodes). A **RoleBinding** or **ClusterRoleBinding** attaches the role to the subject. A Role without a binding grants nothing. Think of the Role as an IAM policy and the binding as attaching it.

RBAC is **allow-only and default-deny**: there are no deny rules, so you grant the minimum. A ClusterRole bound by a RoleBinding only applies in that namespace, which is a tidy way to reuse common roles. Tiny example: `verbs: [get, list]` on `pods` lets you read pods and nothing else.

<!-- simple: RBAC is who (subject), what they can do (role) and the glue (binding). Roles are lists of verbs on resources. -->
<!-- deep: Subjects are users, groups and ServiceAccounts. A Role is namespaced, a ClusterRole cluster-wide, and bindings attach them. Permissions are additive. -->

### Least privilege and the cluster-admin trap
The classic root cause of cluster-wide compromise is a "temporary" `cluster-admin` binding added to make a deploy work and never removed. If CI holds it, anyone who steals the CI token can read all Secrets, delete workloads and change any namespace. That is the **blast radius**: how much damage one stolen identity can do.

The fix is a narrow Role (for example, `get/list/watch/create/update/patch` on `deployments` in one namespace) plus regular audits. Watch for dangerous verbs and resources: `*` wildcards, `secrets` with `get/list`, `pods/exec`, `escalate`, `bind`, `impersonate`, and anything that can create pods (creating a pod is a way to reach Secrets and nodes).

<!-- simple: The classic disaster is a 'temporary' cluster-admin handed out to make something work and never removed. -->
<!-- deep: Grant the smallest namespaced role, review bindings regularly, and treat cluster-admin outside system components as a finding. -->

### ServiceAccounts and tokens
Every pod gets the `default` ServiceAccount of its namespace unless you set `serviceAccountName`. Its token is mounted at `/var/run/secrets/kubernetes.io/serviceaccount`. Two habits fix most problems: create a **dedicated ServiceAccount per app** with only the permissions it needs, and set `automountServiceAccountToken: false` when the pod never calls the API.

Since Kubernetes 1.24, tokens are short-lived, audience-bound **projected tokens** issued through the TokenRequest API, not never-expiring Secrets. If you need a token for a tool, use `kubectl create token <sa>` and give it an expiry. Older books show the SA's Secret being read for CI; that pattern is outdated.

<!-- simple: Every pod carries an identity card (ServiceAccount token). By default it is the namespace's default one, which is more than most apps need. -->
<!-- deep: Set <code>serviceAccountName</code>, use <code>automountServiceAccountToken: false</code> where no API access is needed, and prefer short-lived bound tokens over old Secret tokens. -->

### Secrets: what they are and are not
A Secret is an API object for sensitive values (passwords, tokens, TLS keys, registry credentials). It is consumed as env vars (`secretKeyRef`) or mounted files. The value is **base64-encoded, not encrypted**: `echo <value> | base64 -d` reveals it, and anyone with `get secret` or access to etcd or to the Git repo can do the same. Some course material loosely calls base64 "encryption"; it is encoding.

Real protection comes in layers: (1) **RBAC** so only the right identities can `get`/`list` Secrets (note `list` also returns values); (2) **encryption at rest** in etcd via an `EncryptionConfiguration` or a KMS provider (managed clusters usually offer a toggle); (3) **external stores** such as HashiCorp Vault, AWS Secrets Manager or Azure Key Vault synced in by the External Secrets Operator, or **Sealed Secrets** so Git holds only ciphertext or references; (4) the app itself must never print or log its environment.

Env vars are fixed at container start (restart pods after a change); mounted files refresh in tens of seconds, except `subPath` mounts which never update. Files are generally safer than env vars because env vars leak into crash dumps, `docker inspect`-style tooling and child processes.

<!-- simple: A Secret is a labelled envelope, not a safe. By default it is only encoded, so anyone who can read it can read the value. -->
<!-- deep: Secrets are base64, not encryption. Enable encryption at rest (KMS on managed clusters), restrict RBAC on secrets, and sync from an external store with the External Secrets Operator. -->

### Pod Security: securityContext and Pod Security Admission
A container is just a Linux process, and a weak pod spec can hand it the node. The **securityContext** tightens it: `runAsNonRoot: true`, a numeric `runAsUser`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: [ALL]` and `seccompProfile: RuntimeDefault`. Avoid `privileged: true`, `hostNetwork`, `hostPID`, and `hostPath` mounts, which break the container boundary.

**PodSecurityPolicy was removed in Kubernetes 1.25.** Its built-in replacement is **Pod Security Admission (PSA)**, switched on per namespace with labels. Three standard profiles: `privileged` (no limits), `baseline` (blocks known escalations) and `restricted` (current hardening best practice). Three modes: `enforce` (reject), `audit` (log) and `warn` (tell the user). Roll out with `warn` and `audit` first, then `enforce`.

<!-- simple: A weak pod spec can hand the whole machine to an attacker. securityContext and Pod Security Admission close those doors. -->
<!-- deep: <code>runAsNonRoot</code>, <code>allowPrivilegeEscalation: false</code>, read-only root filesystem, dropped capabilities and RuntimeDefault seccomp. Namespace labels enforce baseline or restricted levels. -->

### NetworkPolicy: a firewall between pods
By default **every pod can reach every pod**. A NetworkPolicy selects pods by label and lists allowed ingress and egress. Policies are **additive allow-lists**: once any policy selects a pod for a direction, everything not allowed in that direction is denied. The standard pattern is a **default-deny** policy per namespace, then small allow policies (frontend to backend, backend to database, and DNS egress).

NetworkPolicy is enforced by the **CNI plugin**, not by Kubernetes itself. Calico, Cilium and Weave enforce it; a plain bridge or flannel setup silently ignores it. If a policy "does nothing", check the CNI first. Also remember policies are layer 3/4 and do not encrypt traffic: use TLS or a service mesh (mTLS) for that.

<!-- simple: By default every pod can talk to every pod. A NetworkPolicy is a firewall that starts at 'deny all' and opens only listed paths. -->
<!-- deep: Policies select pods by label and list allowed ingress and egress. Start with default-deny. They need a CNI that enforces them. -->

### Admission control and policy as code
Admission controllers can stop bad objects before they are stored. **Validating** webhooks reject; **mutating** webhooks change objects (for example, adding a default securityContext). **Kyverno** writes policies as plain Kubernetes YAML (no Go controller needed), **OPA Gatekeeper** uses the Rego language, and Kubernetes now has built-in **ValidatingAdmissionPolicy** using CEL expressions. Typical rules: no `:latest` tags, images only from your registry, required resource limits, no privileged pods, required labels.

Kubernetes itself happily accepts a Deployment with a plaintext password. Nothing validates security unless you add a policy or scanner. This is why you run the same rules both in CI (shift left) and in the cluster (last line of defence).

<!-- simple: Admission control is a bouncer who checks the request before it is stored. Policy as code writes the bouncer's rules in YAML. -->
<!-- deep: Validating webhooks reject, mutating ones change. Kyverno and OPA Gatekeeper express rules such as no latest tag, required limits, trusted registries. -->

### Namespaces, quotas and multi-tenancy
A **namespace** is a logical boundary for names, RBAC, quotas and policy, not a hard security wall on its own. Combine it with RBAC, NetworkPolicy and PSA labels to get real isolation. A **ResourceQuota** caps total CPU, memory and object counts per namespace; a **LimitRange** sets per-pod defaults. Limits stop one team (or one compromised pod mining crypto) from starving the node. Never deploy apps into `kube-system`.

<!-- simple: A namespace is a room with its own rules, not a vault. Combine it with quotas, RBAC and network policy for real separation. -->
<!-- deep: Namespaces scope names, RBAC, quotas and policy. For strong multi-tenancy add node isolation and policy; for hostile tenants use separate clusters. -->

### Supply chain: images, manifests and GitOps
Most real attacks arrive through what you deploy. Use small, pinned base images (multi-stage builds, distroless; image size is a security metric because fewer packages mean fewer CVEs). Scan images with **Trivy** and fail the build on `CRITICAL,HIGH`. Scan manifests with **Checkov, Kubescape or kubesec**. Pin images by **digest** for production, and **sign** them with cosign so an admission policy can verify the signature.

With **GitOps** (Argo CD or Flux) the cluster pulls its desired state from Git, so every change is a reviewed pull request with an audit trail, and manual edits are reverted. Treat the manifest repo and the GitOps controller as high-value targets: protect the repo with branch protection, and give Argo CD only the namespaces it needs.

<!-- simple: Most attacks arrive through what you deploy. Use small pinned images, scan, sign and let only Git change production. -->
<!-- deep: Pinned small base images, scanning in CI, signed images with admission verification, and GitOps so changes are reviewed and auditable. -->

### Hardening the control plane and nodes
On managed clusters (EKS, AKS, GKE) the provider handles most of this; on self-built clusters you own it. Key controls: API server with `--authorization-mode=Node,RBAC` and `--anonymous-auth=false`; the API endpoint private or IP-restricted; etcd reachable only by the API server over mutual TLS and encrypted at rest; kubelet with anonymous auth disabled and the read-only port off; supported Kubernetes versions only (end-of-support versions get no security fixes); minimal node OS patched regularly. Benchmark with **CIS Kubernetes Benchmark** using `kube-bench`.

<!-- simple: The control plane and nodes need locking down too, unless a provider does it for you. -->
<!-- deep: Restrict API server access, protect etcd with TLS and encryption, secure kubelet, and benchmark nodes with CIS checks (kube-bench). Managed services cover much of this. -->

### Detection: audit logs and runtime security
Prevention fails sometimes, so you also detect. Enable the **audit log** (an audit policy chooses what to record: who did what, when, to which object). Ship logs to Loki or ELK and alert on odd events such as a new ClusterRoleBinding, `exec` into a pod, or a Secret read from an unexpected identity. **Falco** (CNCF) watches syscalls at runtime and flags shells in containers or writes to sensitive paths. For stronger isolation, sandboxed runtimes (gVisor, Kata) add another wall between container and kernel.

<!-- simple: Prevention sometimes fails, so keep records and a smoke alarm: audit logs for API actions and runtime tools for odd behaviour. -->
<!-- deep: An audit policy chooses what to record. Falco or similar watches syscalls. Ship logs off-cluster and alert on high-signal events like exec into pods or secret reads. -->

### Cloud access for pods, with no keys to steal
Your app in Kubernetes needs to read one S3 bucket. The quick way is an access key in a Secret. That key works from anywhere, never expires, and sooner or later somebody copies it.

The better way is **workload identity**: the pod proves who it is and gets a short-lived pass. The link is the pod's **ServiceAccount**. On Amazon EKS there are two ways to do it:

- **IRSA (IAM roles for service accounts).** The cluster signs a token for the ServiceAccount. AWS trusts the cluster's OIDC address, checks the token, and hands back temporary credentials. You write the trust in the role itself, once per cluster.
- **EKS Pod Identity.** A small agent on each node does the exchange, and you link a role to a ServiceAccount with one association. There is no OIDC provider to set up, and the same role works in many clusters.

Google Cloud (Workload Identity Federation for GKE) and Azure (Microsoft Entra Workload ID) follow the same idea.

Give each app its **own** ServiceAccount and role. If you give the role to the **node**, every pod on that node gets it, including the one that was just broken into. Then block pods from reaching the node's metadata address, so nobody can borrow the node's role.

<!-- simple: Do not give the app a house key. Let it show its badge at the desk and get a visitor pass that stops working in an hour. -->
<!-- deep: In IRSA the trust policy must match the exact subject, system:serviceaccount:<namespace>:<name>. A wildcard there lets any pod in the namespace, or the cluster, take the role. On EC2 nodes, require IMDSv2 with a hop limit of 1 to keep ordinary pods away from the node's credentials. -->

## Commands and examples
### Install the local toolkit on Ubuntu
Use minikube (free, fits 16 GB RAM) for all hands-on work; avoid paid cloud clusters for practice.
```bash
# kubectl and minikube: install from the official docs (kubernetes.io/docs/tasks/tools, minikube.sigs.k8s.io)
kubectl version --client && minikube version
# Calico is a CNI that enforces NetworkPolicy; minikube's default CNI may not
minikube start --driver=docker --cni=calico --cpus=2 --memory=4096
kubectl get nodes                       # STATUS should be Ready
kubectl -n kube-system get pods | grep calico   # confirm the CNI is running
```

**Predict first.** Why use minikube for practice? <details><summary>Check your prediction</summary>It is free and fits a 16 GB laptop, avoiding paid cloud clusters. Not run here: no Docker.</details>

**Trace it.**
1. Install kubectl.
2. Install minikube.
3. Start.
4. Check nodes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
minikube ___
```
<details><summary>Check the blanks</summary><code>start</code></details>

### Audit who can do what with auth can-i
Use this to prove a permission before and after you change RBAC.
```bash
# What can I do in this namespace?
kubectl auth can-i --list -n shop
# Act as a ServiceAccount (impersonation) to test its permissions
kubectl auth can-i get secrets  --as=system:serviceaccount:shop:ci-deployer -n shop
kubectl auth can-i delete deployments --as=system:serviceaccount:shop:ci-deployer -n shop
# Who am I according to the API server?
kubectl auth whoami
```

**Predict first.** Which command asks what you can do in a namespace? <details><summary>Check your prediction</summary><code>kubectl auth can-i --list -n NS</code>. Not run here: no cluster.</details>

**Trace it.**
1. Ask for your list.
2. Check one verb.
3. Impersonate a service account.
4. Compare after changes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl auth can-i --___ -n dev
```
<details><summary>Check the blanks</summary><code>list</code></details>

### Find over-privileged bindings
Run this regularly; anything bound to cluster-admin outside the system should be justified.
```bash
# List every ClusterRoleBinding that grants cluster-admin
kubectl get clusterrolebindings -o json \
  | jq -r '.items[] | select(.roleRef.name=="cluster-admin") | .metadata.name + " -> " + ([.subjects[]? | .kind + ":" + .name] | join(","))'
# Show roles that allow wildcard verbs or resources (needs jq)
kubectl get clusterroles -o json \
  | jq -r '.items[] | select(.rules[]? | (.verbs[]? == "*") or (.resources[]? == "*")) | .metadata.name'
```

**Predict first.** What do you look for in the bindings list? <details><summary>Check your prediction</summary>Anything bound to cluster-admin outside system components, which needs justification. Not run here: no cluster.</details>

**Trace it.**
1. List ClusterRoleBindings.
2. Filter cluster-admin.
3. Check subjects.
4. Remove or justify.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get clusterrolebindings -o json | jq '.items[] | select(.roleRef.name=="___")'
```
<details><summary>Check the blanks</summary><code>cluster-admin</code></details>

### Least-privilege RBAC for CI
A dedicated ServiceAccount with a namespaced Role instead of cluster-admin.
```yaml
apiVersion: v1
kind: ServiceAccount
metadata: { name: ci-deployer, namespace: shop }
automountServiceAccountToken: false      # CI uses an external token, not an in-pod one
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: deployment-manager, namespace: shop }
rules:
  - apiGroups: ["apps"]
    resources: ["deployments"]
    verbs: ["get", "list", "watch", "create", "update", "patch"]   # no delete, no secrets
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata: { name: ci-deployer-binding, namespace: shop }
subjects:
  - kind: ServiceAccount
    name: ci-deployer
    namespace: shop                       # ServiceAccount subjects need the namespace
roleRef:
  apiGroup: rbac.authorization.k8s.io     # must be this value, not an empty string
  kind: Role
  name: deployment-manager
```

**Predict first.** Why a namespaced Role instead of a ClusterRole for CI? <details><summary>Check your prediction</summary>It limits what the account can touch to one namespace. Not run here: no cluster.</details>

**Trace it.**
1. Create the service account.
2. Create the Role.
3. Bind them.
4. Test with can-i.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
kind: ___
metadata: { name: deployer, namespace: dev }
```
<details><summary>Check the blanks</summary><code>Role</code></details>

### Create a short-lived token for a ServiceAccount
For CI or debugging. Tokens expire, unlike old Secret-based tokens.
```bash
# 1-hour token bound to the ServiceAccount
kubectl -n shop create token ci-deployer --duration=1h
# Use it from a kubeconfig-less client (never commit or echo it in logs)
TOKEN=$(kubectl -n shop create token ci-deployer --duration=15m)
kubectl --token="$TOKEN" -n shop get deployments
```

**Predict first.** Why prefer a short-lived token? <details><summary>Check your prediction</summary>It expires, unlike an old Secret-based token that lasts until deleted. Not run here: no cluster.</details>

**Trace it.**
1. Create a token for one hour.
2. Use it.
3. It expires.
4. No cleanup needed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl create ___ ci-deployer -n dev --duration=1h
```
<details><summary>Check the blanks</summary><code>token</code></details>

### Use a Secret safely (not hardcoded)
Create the Secret from the command line, consume it with `secretKeyRef`.
```bash
# Create without writing the value to a file or shell history file (leading space + HISTCONTROL=ignorespace helps)
kubectl -n shop create secret generic db-secret --from-literal=DB_PASSWORD='S3cure-demo-only'
# Prove base64 is not encryption
kubectl -n shop get secret db-secret -o jsonpath='{.data.DB_PASSWORD}' | base64 -d; echo
# describe shows only byte sizes, not values
kubectl -n shop describe secret db-secret
```
```yaml
# Deployment fragment: inject one key as an env var
        env:
          - name: DB_PASSWORD
            valueFrom:
              secretKeyRef:            # for ConfigMaps the field is configMapKeyRef
                name: db-secret
                key: DB_PASSWORD
```

**Predict first.** Why create the Secret from the command line? <details><summary>Check your prediction</summary>So the value is not written in a YAML file that could be committed. Not run here: no cluster.</details>

**Trace it.**
1. Create from literal.
2. Reference with secretKeyRef.
3. Check env.
4. Restrict RBAC.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
valueFrom:
  ___:
    name: db
    key: password
```
<details><summary>Check the blanks</summary><code>secretKeyRef</code></details>

### Encrypt Secrets at rest in etcd (self-managed clusters)
On EKS, AKS and GKE enable the provider's KMS option instead. On kubeadm clusters you pass this file to the API server.
```yaml
# /etc/kubernetes/enc/encryption-config.yaml
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources: ["secrets"]
    providers:
      - aescbc:
          keys:
            - name: key1
              secret: <BASE64-32-BYTE-KEY>   # generate with: head -c 32 /dev/urandom | base64
      - identity: {}                          # last: lets old unencrypted data still be read
# API server flag: --encryption-provider-config=/etc/kubernetes/enc/encryption-config.yaml
# After enabling, rewrite existing Secrets so they get encrypted:
#   kubectl get secrets -A -o json | kubectl replace -f -
```

**Predict first.** What does the encryption config protect? <details><summary>Check your prediction</summary>Secrets stored in etcd, which would otherwise be readable by anyone with etcd access. Not run here: needs a self-managed cluster.</details>

**Trace it.**
1. Create a key.
2. Write the config.
3. Point the API server to it.
4. Re-encrypt existing secrets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
providers:
  - ___: {}
```
<details><summary>Check the blanks</summary><code>aescbc</code> (or <code>kms</code>)</details>

### Sync secrets from an external store with External Secrets Operator
Git holds only the reference; the operator creates the real Secret in the cluster.
```bash
helm repo add external-secrets https://charts.external-secrets.io
helm install external-secrets external-secrets/external-secrets \
  -n external-secrets --create-namespace
```
```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata: { name: db-secret, namespace: shop }
spec:
  refreshInterval: 1h                    # re-read the store so rotation reaches the cluster
  secretStoreRef: { name: vault-store, kind: SecretStore }   # defined separately, points at Vault
  target: { name: db-secret }            # the Kubernetes Secret the operator will create
  data:
    - secretKey: DB_PASSWORD
      remoteRef: { key: shop/db, property: password }
```

**Predict first.** What does the operator store in Git and what does it create in the cluster? <details><summary>Check your prediction</summary>Git holds only a reference, and the operator creates the real Secret. Not run here: needs a cluster and a secret store.</details>

**Trace it.**
1. Install the operator.
2. Define a SecretStore.
3. Define an ExternalSecret.
4. Check the created Secret.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
helm repo add ___ https://charts.external-secrets.io
```
<details><summary>Check the blanks</summary><code>external-secrets</code></details>

### Harden a pod with securityContext
A restricted-profile-compatible Deployment. Every field here is a common interview point.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: api, namespace: shop }
spec:
  replicas: 2
  selector: { matchLabels: { app: api } }
  template:
    metadata: { labels: { app: api } }
    spec:
      serviceAccountName: api-sa
      automountServiceAccountToken: false
      securityContext:                      # pod-level
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: api
          image: ghcr.io/example/api:1.4.2   # pinned tag; use @sha256 digest in production
          securityContext:                   # container-level
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true     # app must write only to mounted volumes
            capabilities: { drop: ["ALL"] }
          resources:
            requests: { cpu: 100m, memory: 128Mi }
            limits:   { cpu: 500m, memory: 256Mi }
          volumeMounts: [{ name: tmp, mountPath: /tmp }]
      volumes:
        - name: tmp
          emptyDir: {}                       # writable scratch space despite read-only root
```

**Predict first.** Which fields make this pod compatible with the restricted profile? <details><summary>Check your prediction</summary>Non-root, no privilege escalation, dropped capabilities, RuntimeDefault seccomp and a read-only root filesystem. Not run here: no cluster.</details>

**Trace it.**
1. Set runAsNonRoot.
2. Block escalation.
3. Drop capabilities.
4. Set seccomp.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
securityContext:
  capabilities:
    drop: [___]
```
<details><summary>Check the blanks</summary><code>ALL</code></details>

### Enforce Pod Security Admission on a namespace
Start in warn and audit mode, then enforce. Labels only; no extra install needed.
```bash
kubectl create namespace shop
# Warn and audit first so you can see what would break
kubectl label namespace shop \
  pod-security.kubernetes.io/warn=restricted \
  pod-security.kubernetes.io/audit=restricted
# Then enforce
kubectl label namespace shop --overwrite pod-security.kubernetes.io/enforce=restricted
# Test: a privileged pod must now be rejected
kubectl -n shop run bad --image=nginx:1.30 --privileged
# Expected: Error ... violates PodSecurity "restricted:latest"
```

**Predict first.** Why start in warn and audit mode before enforce? <details><summary>Check your prediction</summary>You see what would break without blocking anything, then enforce when clean. Not run here: no cluster.</details>

**Trace it.**
1. Label with warn.
2. Label with audit.
3. Fix violations.
4. Label with enforce.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl label ns shop pod-security.kubernetes.io/___=restricted
```
<details><summary>Check the blanks</summary><code>warn</code></details>

### Default-deny and allow-list NetworkPolicies
Deny everything first, then open only the paths you need. Needs a CNI that enforces policy.
```yaml
# 1) Deny all ingress and egress for every pod in the namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-all, namespace: shop }
spec:
  podSelector: {}                 # empty selector means all pods
  policyTypes: [Ingress, Egress]
---
# 2) Allow DNS lookups out (otherwise service names stop resolving)
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-dns, namespace: shop }
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels: { kubernetes.io/metadata.name: kube-system }
      ports:
        - { protocol: UDP, port: 53 }
        - { protocol: TCP, port: 53 }
---
# 3) Only the backend may reach the database on 5432
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: db-from-backend-only, namespace: shop }
spec:
  podSelector: { matchLabels: { app: db } }
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector: { matchLabels: { app: backend } }
      ports: [{ protocol: TCP, port: 5432 }]
---
# 4) The backend may send traffic out to the database (egress counterpart)
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: backend-to-db, namespace: shop }
spec:
  podSelector: { matchLabels: { app: backend } }
  policyTypes: [Egress]
  egress:
    - to: [{ podSelector: { matchLabels: { app: db } } }]
      ports: [{ protocol: TCP, port: 5432 }]
```

**Predict first.** What does a policy with an empty podSelector deny? <details><summary>Check your prediction</summary>All traffic to every pod in the namespace until an allow rule exists. Not run here: needs an enforcing CNI.</details>

**Trace it.**
1. Deny all.
2. Allow ingress from the frontend.
3. Allow DNS egress.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
podSelector: {}
policyTypes: [___, Egress]
```
<details><summary>Check the blanks</summary><code>Ingress</code></details>

### Block bad manifests with a Kyverno policy
Admission policy as YAML: reject the `latest` tag and missing limits.
```bash
helm repo add kyverno https://kyverno.github.io/kyverno/
helm install kyverno kyverno/kyverno -n kyverno --create-namespace
kubectl -n kyverno get pods        # wait until all Running
```
```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata: { name: disallow-latest-tag }
spec:
  rules:
    - name: no-latest
      match:
        any:
          - resources: { kinds: [Pod] }
      validate:
        failureAction: Enforce        # Kyverno 1.13+; older versions use spec.validationFailureAction
        message: "Image tag latest is not allowed, pin a version."
        pattern:
          spec:
            containers:
              - image: "!*:latest"     # any image ending in :latest is rejected
```
```bash
kubectl apply -f disallow-latest.yaml
kubectl run bad --image=nginx:latest   # rejected with the policy message
kubectl run ok  --image=nginx:1.30     # admitted by this policy
```

**Predict first.** What does the Kyverno policy reject? <details><summary>Check your prediction</summary>Images using the latest tag and containers with no limits. Not run here: needs Kyverno.</details>

**Trace it.**
1. Install Kyverno.
2. Apply the policy.
3. Try a bad pod.
4. Read the denial.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl run bad --image=nginx:___
```
<details><summary>Check the blanks</summary><code>latest</code></details>

### Scan images and manifests (shift left)
Trivy handles images, IaC and live clusters; it is free and works offline once its DB is cached.
```bash
# Install Trivy on Ubuntu: follow the apt repo steps at https://trivy.dev (verify the signing key)
trivy image --severity CRITICAL,HIGH --exit-code 1 python:3.12-slim   # exit 1 fails CI on findings
trivy config ./k8s/                    # misconfigurations in Kubernetes YAML and Dockerfiles
trivy k8s --report summary cluster     # scan the running cluster (needs a kubeconfig)
# Alternatives: checkov -d ./k8s ; kubescape scan ./k8s ; kubesec scan deployment.yaml
```

**Predict first.** What does Trivy scan besides images? <details><summary>Check your prediction</summary>Infrastructure as code and live clusters. Not run here: needs Trivy.</details>

**Trace it.**
1. Scan an image.
2. Scan config.
3. Scan the cluster.
4. Fix findings.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy ___ ./k8s
```
<details><summary>Check the blanks</summary><code>config</code></details>

### Scan images in CI with GitHub Actions
Fail the build on critical and high findings. Note: no space in the severity list.
```yaml
name: image-scan
on: [pull_request]
jobs:
  trivy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: docker build -t app:${{ github.sha }} .
      - uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0, pinned by commit
        with:
          image-ref: app:${{ github.sha }}
          format: table
          severity: CRITICAL,HIGH     # "CRITICAL, HIGH" with a space breaks the action
          exit-code: "1"              # 0 would make the scan "security theatre": always green
          ignore-unfixed: true
```

**Predict first.** Which setting makes the scan job fail the build? <details><summary>Check your prediction</summary>A non-zero exit code on critical and high severity. Not run here: needs GitHub Actions.</details>

**Trace it.**
1. Build.
2. Scan.
3. Fail on critical,high.
4. Push only if clean.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
severity: 'CRITICAL,___'
```
<details><summary>Check the blanks</summary><code>HIGH</code></details>

### Benchmark a node with kube-bench and read the audit trail
CIS checks for self-managed clusters; use the provider's tools on managed ones.
```bash
# Run kube-bench as a one-off Job (see the aquasecurity/kube-bench repo for the manifest)
kubectl apply -f https://raw.githubusercontent.com/aquasecurity/kube-bench/main/job.yaml
kubectl logs job/kube-bench | grep -E "\[FAIL\]|\[WARN\]" | head -20
kubectl delete job kube-bench
# Handy audit-style questions from kubectl events
kubectl get events -A --field-selector type=Warning --sort-by=.lastTimestamp | tail
```

**Predict first.** What does kube-bench check? <details><summary>Check your prediction</summary>A node against CIS Kubernetes benchmarks, for self-managed clusters. Not run here: needs a cluster node.</details>

**Trace it.**
1. Run kube-bench.
2. Read FAIL lines.
3. Fix.
4. Read audit logs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kube-___ run --targets node
```
<details><summary>Check the blanks</summary><code>bench</code></details>

### Who may take this role? Check the subject
```python
import fnmatch
def allowed(trust, token):
    return token["aud"] == "sts.amazonaws.com" and fnmatch.fnmatch(token["sub"], trust)
pods = {
    "invoice app": {"aud": "sts.amazonaws.com", "sub": "system:serviceaccount:shop:invoices"},
    "debug pod":   {"aud": "sts.amazonaws.com", "sub": "system:serviceaccount:shop:default"},
    "other team":  {"aud": "sts.amazonaws.com", "sub": "system:serviceaccount:blog:web"},
}
for name, trust in (("exact", "system:serviceaccount:shop:invoices"),
                    ("wildcard", "system:serviceaccount:*")):
    print(name)
    for pod, token in pods.items():
        print("  ", pod, "->", "gets the role" if allowed(trust, token) else "denied")
```
Output from a real run:
```text
exact
   invoice app -> gets the role
   debug pod -> denied
   other team -> denied
wildcard
   invoice app -> gets the role
   debug pod -> gets the role
   other team -> gets the role
```

**Predict first.** How many of the three pods get the role when the trust uses a wildcard? <details><summary>Check your prediction</summary>All three, even the pod from another team.</details>

**Trace it.**
1. The token says which ServiceAccount the pod runs as.
2. The audience must be right, so a token meant for another service is refused.
3. An exact subject lets in one app.
4. A star lets in everybody the cluster can vouch for.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return token["___"] == "sts.amazonaws.com" and fnmatch.fnmatch(token["___"], trust)
```
<details><summary>Check the blanks</summary><code>aud</code>, <code>sub</code></details>

## Try it
### Lab 1: Prove base64 is not encryption
Goal: show how easy it is to read a Secret, and how RBAC hides it.
1. Start the cluster: `minikube start --driver=docker --cni=calico`.
2. Create a namespace and Secret: `kubectl create ns lab1 && kubectl -n lab1 create secret generic demo --from-literal=password='Not-Real-123'`.
3. Print the stored value: `kubectl -n lab1 get secret demo -o jsonpath='{.data.password}'`.
4. Decode it with `base64 -d`.
5. Create a ServiceAccount `reader` and a Role allowing only `get` on `pods`, bind it, and test with `auth can-i`.

**Verify:** step 4 prints `Not-Real-123`. Then `kubectl auth can-i get secrets -n lab1 --as=system:serviceaccount:lab1:reader` prints `no`, and `kubectl auth can-i get pods -n lab1 --as=system:serviceaccount:lab1:reader` prints `yes`.

### Lab 2: Replace cluster-admin with least privilege
Goal: reproduce the "CI is cluster-admin" mistake, then fix and prove it.
1. `kubectl create ns lab2 && kubectl -n lab2 create sa cicd-deployer`.
2. Make it over-privileged: `kubectl create clusterrolebinding cicd-bad --clusterrole=cluster-admin --serviceaccount=lab2:cicd-deployer`.
3. Check: `kubectl auth can-i get secrets -A --as=system:serviceaccount:lab2:cicd-deployer` and `... delete deployments -n kube-system ...`.
4. Delete the binding: `kubectl delete clusterrolebinding cicd-bad`.
5. Apply the `deployment-manager` Role and RoleBinding from the examples (namespace `lab2`) and re-check each permission, including one in another namespace.
6. List remaining cluster-admin bindings with the `jq` command from the examples.

**Verify:** before the fix both checks print `yes`. After the fix, `get secrets` prints `no`, `delete deployments` prints `no`, and `kubectl auth can-i update deployments -n lab2 --as=system:serviceaccount:lab2:cicd-deployer` prints `yes`. A check in `kube-system` prints `no`.

### Lab 3: Default-deny networking and Pod Security
Goal: block an unauthorised pod from reaching a backend, and make the cluster reject a privileged pod.
1. `kubectl create ns lab3`. Run a backend: `kubectl -n lab3 run backend --image=nginx:1.30 --labels=app=myapp --port=80` and `kubectl -n lab3 expose pod backend --port=80`.
2. Run two clients: `kubectl -n lab3 run frontend --image=busybox:1.36 --labels=role=frontend -- sleep 3600` and `kubectl -n lab3 run attacker --image=busybox:1.36 -- sleep 3600`.
3. Before any policy, test both: `kubectl -n lab3 exec attacker -- wget -qO- -T 3 backend` (works).
4. Apply a NetworkPolicy selecting `app=myapp` that allows ingress only from `role=frontend` on port 80.
5. Test again from both clients.
6. Label the namespace for PSA: `kubectl label ns lab3 pod-security.kubernetes.io/enforce=restricted`, then try `kubectl -n lab3 run bad --image=nginx:1.30 --privileged`.

**Verify:** after step 4, `exec frontend -- wget -qO- -T 3 backend` prints the nginx welcome HTML while the same command from `attacker` times out (`wget: download timed out`). Step 6 prints an error containing `violates PodSecurity "restricted`.

### Lab 4: Secure the Taskboard app end to end
Goal: take the running project app (a small frontend, backend and Mongo or Postgres) through every control in this lesson, matching the pipeline from earlier lessons.
1. Put the manifests in `k8s/` in Git. In CI, run `trivy config k8s/` and `trivy image --severity CRITICAL,HIGH --exit-code 1` on the backend image; fix findings until green.
2. Create a namespace `taskboard` with PSA `restricted` enforce, a ResourceQuota and a default-deny NetworkPolicy plus the allow rules (frontend to backend, backend to DB, DNS).
3. Give each Deployment its own ServiceAccount with `automountServiceAccountToken: false`, and harden each container with the securityContext example (non-root image, writable `emptyDir` where needed).
4. Move the DB password into a Secret consumed via `secretKeyRef`; restrict who can `get secrets` with a Role; optionally sync it with External Secrets.
5. Install Kyverno and apply `disallow-latest-tag`; confirm a `:latest` deploy is rejected.
6. Add CI's ServiceAccount with the `deployment-manager` Role only. Optionally let Argo CD sync `k8s/` so Git is the only way in.
7. Run `trivy k8s --report summary cluster` and note what remains.

**Verify:** `kubectl -n taskboard get pods` shows all Running; `kubectl -n taskboard exec <random-test-pod> -- wget -T 3 -qO- db:5432` times out; `kubectl auth can-i get secrets -n taskboard --as=system:serviceaccount:taskboard:ci-deployer` prints `no`; `kubectl -n taskboard run x --image=nginx:latest` is rejected with your Kyverno message; and `curl` to the app's home page does not show any environment variables.

## Common mistakes
- **Pods are Running and checks are green but the app is insecure** — health probes measure availability, not security → add scanning, policies and RBAC audits as separate controls.
- **CI deploys everywhere and can read all Secrets** — `cluster-admin` was bound "temporarily" and never removed → replace with a namespaced Role, verify with `kubectl auth can-i`, and audit bindings regularly.
- **A Role was created but nothing changed** — no RoleBinding attaches it to the subject → create the binding, and check the `subjects` namespace for ServiceAccounts.
- **Developers can read production passwords** — `get` or `list` on Secrets is too broad (and `describe`/`edit` can expose them) → grant read on pods, deployments and ConfigMaps only.
- **"Our Secrets are encrypted"** — they are only base64-encoded → enable etcd encryption or KMS, restrict RBAC and use an external secret manager.
- **Secret exists but the password is still visible on the website** — the app prints or logs its environment → never echo env vars; fix the app, then rotate the secret.
- **A secret was committed to Git** — Git never forgets and clones or forks may exist → rotate the credential immediately; add pre-commit with gitleaks and a CI check to prevent a repeat.
- **NetworkPolicy applied but traffic is still allowed** — the CNI does not enforce policies (plain bridge or flannel) → use Calico, Cilium or Weave; test with a pod that should be blocked.
- **After default-deny, apps cannot resolve names** — DNS egress to CoreDNS was also blocked → add an egress rule for UDP and TCP 53 to `kube-system`.
- **`unknown field "configMapRef"` in an env block** — wrong field name under `valueFrom` → use `configMapKeyRef` (or `secretKeyRef`); `configMapRef`/`secretRef` belong under `envFrom`.
- **ConfigMap or Secret edited but the pod still sees the old value** — env vars are read at start → restart with `kubectl rollout restart`, or mount as a volume (not `subPath`).
- **Trivy finds CVEs yet the pipeline is green** — `exit-code: 0` or no severity filter → set `exit-code: "1"` and `severity: CRITICAL,HIGH` with no space after the comma.
- **Pod fails with `container has runAsNonRoot and image will run as root`** — the image runs as UID 0 → set a numeric `runAsUser` and build the image with a non-root `USER`.
- **App crashes with `read-only file system` after hardening** — it writes to its own filesystem → mount an `emptyDir` for `/tmp` or cache paths instead of loosening `readOnlyRootFilesystem`.
- **Cannot debug a distroless container** — no shell inside → use `kubectl debug -it <pod> --image=busybox --target=<container>` (ephemeral container) or a `:debug` image tag.

## Security notes
- **Least privilege everywhere:** dedicated ServiceAccount per workload, narrow Roles, no wildcards, and no routine `cluster-admin`. Review `rolebindings` and `clusterrolebindings` on a schedule, and prefer short-lived tokens.
- **Disable token auto-mount** (`automountServiceAccountToken: false`) for pods that never call the Kubernetes API.
- **Treat Secrets as sensitive state:** encrypt etcd at rest (or use provider KMS), limit `get`/`list`/`watch` on `secrets`, keep values out of Git, ConfigMaps, images and logs, rotate on any suspicion, and prefer an external manager (Vault, Secrets Manager, Key Vault) with External Secrets or Sealed Secrets.
- **Enforce Pod Security `restricted`** on application namespaces; no `privileged`, `hostPath`, `hostNetwork` or added capabilities without a documented exception.
- **Default-deny network traffic** and allow only labelled paths; keep the database unreachable from anything but its backend. Use TLS or mTLS for confidentiality, since policies do not encrypt.
- **Admission policy as the last gate:** Kyverno, Gatekeeper or ValidatingAdmissionPolicy to block `:latest`, unsigned or untrusted-registry images, missing limits and privileged pods. Start in audit mode, then enforce.
- **Secure the supply chain:** minimal pinned base images, multi-stage builds, Trivy on every build, Checkov or Kubescape on manifests, digest pinning and cosign signatures, and a private registry with scoped pull secrets.
- **Protect the control plane:** private or IP-allow-listed API endpoint, anonymous auth off, etcd and kubelet locked down, supported Kubernetes versions only (end-of-support versions miss security fixes), and CIS benchmarking with kube-bench.
- **Protect GitOps:** branch protection and reviews on the manifest repo, scoped Argo CD permissions, no admin password left at its initial value, and no secrets in Git.
- **Detect and respond:** enable audit logs, alert on new cluster-admin bindings, `pods/exec` and unusual Secret reads, and use Falco for runtime signals. Write down an incident runbook, including how to rotate credentials fast.
- **Cost and safety when practising:** keep experiments on minikube. Managed clusters bill continuously (an EKS control plane is roughly 0.10 USD per hour before nodes), so delete them when done, and never open Vault, dashboards or the API server to the internet.

## Interview questions
**Q:** Why is a healthy cluster not necessarily a secure one?
**A:** Probes and dashboards only show that pods run and respond. A pod can be Running while leaking secrets, running as root or holding cluster-admin through its ServiceAccount, so security needs its own checks (scanning, RBAC audits, policy).

**Q:** Explain the order of an API request through Kubernetes.
**A:** Authentication identifies the caller, authorization (RBAC) decides whether the verb on the resource is allowed, and admission control validates or mutates the object. Only then is it persisted to etcd.

**Q:** Role vs ClusterRole, and RoleBinding vs ClusterRoleBinding?
**A:** A Role grants permissions within one namespace; a ClusterRole is cluster-wide and covers non-namespaced resources. A binding attaches either to a subject, and a ClusterRole bound with a RoleBinding is limited to that namespace.

**Q:** How are users created in Kubernetes?
**A:** They are not; Kubernetes has no user object. Identity comes from an external provider (OIDC, SSO, cloud IAM or client certificates), and RBAC then maps those identities to permissions. ServiceAccounts are for workloads.

**Q:** Why not give your CI pipeline cluster-admin?
**A:** If the CI token leaks, the attacker inherits full control: read every Secret, delete workloads, edit any namespace. Use a namespaced Role with only the verbs and resources the deploy needs and verify it with `kubectl auth can-i --as=system:serviceaccount:ns:name`.

**Q:** Are Kubernetes Secrets secure by default?
**A:** No. They are base64-encoded, not encrypted, and are stored in etcd. Add RBAC, etcd encryption at rest or KMS, and ideally an external secret manager. The application must also avoid printing them.

**Q:** ConfigMap vs Secret?
**A:** They work the same way mechanically (env vars or mounted files), but a Secret is for sensitive data and can be encrypted at rest and tightly guarded by RBAC. A ConfigMap is plain, non-sensitive configuration.

**Q:** Does changing a ConfigMap update running pods?
**A:** Not for env vars, which are fixed at container start, so pods must restart. Volume-mounted ConfigMaps refresh after the kubelet sync delay, except `subPath` mounts, and the app must re-read the file.

**Q:** What replaced PodSecurityPolicy?
**A:** PSP was removed in Kubernetes 1.25. Pod Security Admission, driven by namespace labels, enforces the privileged, baseline or restricted profiles in enforce, audit or warn mode. Kyverno or Gatekeeper cover finer rules.

**Q:** A NetworkPolicy you applied has no effect. What do you check?
**A:** First the CNI: it must enforce policies (Calico, Cilium, Weave). Then check the label selectors, the namespace and the `policyTypes`, and confirm with a pod that should be blocked.

**Q:** How does default-deny work, and what must you remember to allow?
**A:** A policy with an empty `podSelector` and both `policyTypes` blocks all traffic to and from the namespace's pods. You then add allow rules for real paths and must remember DNS egress to CoreDNS.

**Q:** What are the key securityContext settings for a hardened container?
**A:** `runAsNonRoot`, a numeric non-zero `runAsUser`, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, drop all capabilities, and a `RuntimeDefault` seccomp profile. This matches the restricted profile.

**Q:** Validating vs mutating admission webhooks?
**A:** Validating webhooks accept or reject an object; mutating webhooks change it, for example by injecting defaults or a sidecar. Mutating run first, then validating.

**Q:** How would you secure the Kubernetes supply chain?
**A:** Build minimal pinned images, scan them (Trivy) and manifests (Checkov, Kubescape) in CI with a failing exit code, sign images with cosign, and verify signatures and registries in an admission policy. Deploy through GitOps so every change is reviewed.

**Q:** Scenario: you find a developer's ServiceAccount token committed to a public repo. What do you do?
**A:** Treat it as compromised: revoke or rotate it at once (delete the SA token or binding, issue a new short-lived one), review audit logs for use, and remove the secret from future commits. Rewriting history is not enough because forks and clones may exist, and add gitleaks to prevent a repeat.

**Q:** Scenario: how do you roll out the restricted Pod Security profile to an existing namespace without outages?
**A:** Label the namespace with `warn` and `audit` set to restricted, fix the workloads that report violations (non-root, drop capabilities, seccomp), then switch the label to `enforce`. Test in staging first.

**Q:** What does Kyverno give you that RBAC does not?
**A:** RBAC controls who may call the API; Kyverno controls what the objects themselves may contain. It can reject a permitted user's Deployment for using `:latest`, running privileged or lacking limits.

## Quiz
### What does base64 encoding of a Kubernetes Secret value provide?
- [ ] Strong encryption of the value in etcd
- [x] Only an encoding that anyone can reverse, so it is not protection
- [ ] A hash that cannot be reversed
- [ ] Automatic rotation of the secret
> Base64 is a reversible encoding for safe transport of bytes, so real protection needs RBAC, etcd encryption or an external store.

### Which command checks whether a ServiceAccount can read Secrets in the namespace `shop`?
- [ ] `kubectl get rolebinding --can-read-secrets`
- [ ] `kubectl describe sa ci-deployer --permissions`
- [x] `kubectl auth can-i get secrets -n shop --as=system:serviceaccount:shop:ci-deployer`
- [ ] `kubectl check secrets ci-deployer`
> `auth can-i` with `--as` impersonation tests a subject's permission without using its credentials.

### A Role exists with the right rules, but the ServiceAccount is still denied. What is the most likely cause?
- [ ] Roles only work for human users
- [ ] The Role must be named after the ServiceAccount
- [x] There is no RoleBinding attaching the Role to the subject
- [ ] Roles require a ClusterRole to be created first
> A Role only defines permissions; a binding is what grants them to a subject.

### Which object replaced PodSecurityPolicy, which was removed in Kubernetes 1.25?
- [ ] ResourceQuota
- [ ] LimitRange
- [x] Pod Security Admission, configured with namespace labels
- [ ] NetworkPolicy
> Pod Security Admission is the built-in successor, applying privileged, baseline or restricted profiles per namespace.

### You apply a NetworkPolicy but pods can still reach each other freely. What do you check first?
- [ ] Whether the pods use `latest` tags
- [x] Whether the cluster's CNI plugin enforces NetworkPolicy
- [ ] Whether the namespace has a ResourceQuota
- [ ] Whether the Secret is base64-encoded
> NetworkPolicy objects are enforced by the CNI; without a supporting plugin such as Calico or Cilium they are ignored.

### Which pod setting stops a process from gaining more privileges than its parent?
- [ ] `readOnlyRootFilesystem: true`
- [ ] `hostPID: true`
- [x] `allowPrivilegeEscalation: false`
- [ ] `imagePullPolicy: Always`
> `allowPrivilegeEscalation: false` sets the no-new-privileges behaviour, blocking setuid-style escalation inside the container.

### What does an empty `podSelector: {}` with `policyTypes: [Ingress, Egress]` and no rules do?
- [ ] Allows all traffic in the namespace
- [ ] Applies only to the pod named `default`
- [x] Denies all ingress and egress for every pod in the namespace
- [ ] Is rejected by the API server
> An empty selector matches all pods, and with no allow rules everything in the listed directions is denied.

### Why is `exit-code: 0` in a Trivy CI step dangerous?
- [ ] It makes Trivy scan slower
- [ ] It deletes the vulnerable image
- [x] The pipeline stays green even when critical vulnerabilities are found
- [ ] It disables the vulnerability database
> Exit code 0 means findings never fail the job, so the scan becomes decoration instead of a gate.

### Which layer of encryption protects Secret values stored in etcd?
- [ ] TLS between kubectl and the API server
- [ ] Base64 encoding of the manifest
- [x] An EncryptionConfiguration or KMS provider on the API server
- [ ] Setting `type: Opaque`
> Encryption at rest is configured on the API server so values are encrypted before being written to etcd; TLS only protects data in transit.

### Which statement about admission control is correct?
- [ ] It runs before authentication
- [ ] It replaces the need for RBAC
- [x] It can validate or mutate an object after authorization and before it is stored
- [ ] It only works on running pods
> Admission control is the third gate, after authentication and authorization, and before the object reaches etcd.

### Which setting stops a pod that never calls the Kubernetes API from carrying an API token?
- [ ] `hostNetwork: false`
- [ ] `privileged: false`
- [x] `automountServiceAccountToken: false`
- [ ] `runAsNonRoot: true`
> Disabling the auto-mount removes the mounted ServiceAccount token, so a compromised pod cannot use it against the API.

### Recall (Kubernetes): what does RBAC decide?
- [ ] Which node a pod runs on
- [x] What an identity may do
- [ ] How fast a pod is
- [ ] Image size
> Authorization decides allowed verbs on resources.

### Recall (Container Security): which pod setting drops all Linux capabilities?
- [ ] hostPID: true
- [ ] privileged: true
- [x] capabilities.drop: [ALL]
- [ ] replicas: 0
> Dropping ALL then adding back what is needed is least privilege.

### Recall (Git): why is a Secret committed to Git a problem?
- [x] History keeps it even after deletion
- [ ] Git is slow
- [ ] It uses disk
- [ ] It breaks branches
> A leaked secret must be rotated.

### Why is it risky to give the cloud role to the node instead of the pod?
- [ ] Nodes cannot use roles
- [ ] It costs more
- [x] Every pod on that node can use it
- [ ] It makes pods restart
> A broken-into pod would inherit everything the node may do.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `kubectl auth can-i <verb> <resource> -n ns` | Tests whether you may do an action |
| `kubectl auth can-i ... --as=system:serviceaccount:ns:sa` | Tests permissions as a ServiceAccount (impersonation) |
| `kubectl auth can-i --list -n ns` | Lists everything you can do in a namespace |
| `kubectl auth whoami` | Shows the identity the API server sees |
| `kubectl create sa <name> -n ns` | Creates a ServiceAccount |
| `kubectl create role` / `create rolebinding` | Creates a namespaced Role and its binding imperatively |
| `kubectl create token <sa> --duration=1h` | Issues a short-lived ServiceAccount token |
| `kubectl get clusterrolebindings -o wide` | Reviews who holds cluster-wide roles |
| Role / ClusterRole | Permissions in one namespace / across the cluster |
| RoleBinding / ClusterRoleBinding | Attaches a role to a user, group or ServiceAccount |
| `automountServiceAccountToken: false` | Stops the API token being mounted in the pod |
| `kubectl create secret generic x --from-literal=k=v` | Creates an Opaque Secret |
| `secretKeyRef` / `configMapKeyRef` | Injects one key as an env var |
| `base64 -d` | Decodes a Secret value (shows it is not encrypted) |
| EncryptionConfiguration | Enables etcd encryption at rest for Secrets |
| External Secrets Operator / Sealed Secrets | Keeps secrets out of Git via external store or ciphertext |
| `securityContext` | Sets user, privileges, filesystem and capabilities for pod or container |
| `runAsNonRoot`, `readOnlyRootFilesystem` | Refuse root and make the image filesystem read-only |
| `capabilities.drop: [ALL]` | Removes Linux capabilities from the container |
| Pod Security Admission labels | `pod-security.kubernetes.io/enforce\|audit\|warn=restricted` |
| NetworkPolicy | Label-based allow-list firewall between pods |
| Default-deny policy | Empty `podSelector` plus `policyTypes` blocks all traffic |
| CNI (Calico, Cilium) | The plugin that actually enforces NetworkPolicy |
| ResourceQuota / LimitRange | Caps and defaults for resources per namespace or pod |
| Kyverno ClusterPolicy | YAML admission policy that validates or mutates objects |
| ValidatingAdmissionPolicy | Built-in CEL-based admission rules |
| `trivy image` / `trivy config` / `trivy k8s` | Scans images, IaC and clusters |
| `checkov -d k8s/` / `kubescape scan` | Scans manifests for misconfiguration |
| `kube-bench` | Runs CIS Kubernetes Benchmark checks on nodes |
| cosign | Signs and verifies container images |
| Audit log / Falco | Records API activity / detects runtime syscall anomalies |

## Go deeper
- DevOps with Kubernetes (Hideto Saito and others, Packt, 2017) — RBAC, ServiceAccounts, NetworkPolicy and Secret mechanics; its API versions are old, so use the corrected current ones in this lesson.
- DevOps with OpenShift (Picozzi, Hepburn, O'Connor) — how OpenShift tightens defaults around security and multi-tenancy.
- DevOps to DevSecOps in 9 Hours (video course) — namespaces, RBAC, NetworkPolicy with Calico, Kyverno, External Secrets with Vault, and the Journey capstone project.
- DevSecOps from Zero to Production: 5 Real Security Incident Labs and Kubernetes RBAC Misconfiguration Exposed the Cluster (videos) — the leaked-secret and cluster-admin CI incident.
- Introduction to K8s RBAC (video) — users versus ServiceAccounts, Roles and bindings, and free practice clusters.
- Day-41 ConfigMaps and Secrets (video) — env vars versus volume mounts and why base64 is not encryption.
- CNCF Kubernetes and Cloud Native Associate (KCNA) course (video) — RBAC, NetworkPolicy and certificate-based user labs.
- Kubernetes security docs — https://kubernetes.io/docs/concepts/security/
- Pod Security Standards — https://kubernetes.io/docs/concepts/security/pod-security-standards/
- RBAC authorization — https://kubernetes.io/docs/reference/access-authn-authz/rbac/
- Network policies — https://kubernetes.io/docs/concepts/services-networking/network-policies/
- Kyverno docs — https://kyverno.io/docs/
