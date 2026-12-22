---
module: k8s-by-hand
title: Kubernetes by Hand: kubeadm, etcd and Upgrades
length: 80
hook_style: problem-first
character: Halima
---

**Topic tag:** MODULE 22 / K8S-BY-HAND

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Machines run an operating system and a container runtime. | LAYERS OF A CLUSTER | The Hardware node lights up | diagram: Layers of a cluster | 5 |
| 2 | You declare what you want. | RECONCILE LOOP | The Desired state node lights up | diagram: Reconcile loop | 5 |
| 3 | A new Pod has no node. | SCHEDULER AND KUBELET | The Pod node lights up | diagram: Scheduler and kubelet | 5 |
| 4 | kubeadm writes manifests in /etc/kubernetes/manifests. | STATIC PODS | The Manifest file node lights up | diagram: Static pods | 5 |
| 5 | A cluster CA signs every certificate. | CERTIFICATES AND PKI | The CA node lights up | diagram: Certificates and PKI | 5 |
| 6 | Swap off, modules loaded, runtime configured. | BOOTSTRAPPING WITH KUB | The Prepare nodes node lights up | diagram: Bootstrapping with kubeadm | 5 |
| 7 | Pods need addresses and routes between nodes. | POD NETWORKING WITH CI | The Pod A node lights up | diagram: Pod networking with Cilium | 5 |
| 8 | Traffic arrives at a Gateway. | GATEWAY API | The Client node lights up | diagram: Gateway API | 5 |
| 9 | A chart is a template package. | HELM | The Chart node lights up | diagram: Helm | 5 |
| 10 | Each Pod gets a stable name. | STATEFULSETS | The StatefulSet node lights up | diagram: StatefulSets | 5 |
| 11 | A RoleBinding links a user to a Role. | RBAC | The User node lights up | diagram: RBAC | 5 |
| 12 | etcdctl snapshot save writes a file. | ETCD BACKUP AND RESTOR | The etcd node lights up | diagram: etcd backup and restore | 5 |
| 13 | Upgrade the control plane first. | UPGRADING NODE BY NODE | The Control plane node lights up | diagram: Upgrading node by node | 5 |
| 14 | Stop a component or expire a certificate in a lab. | BREAKING IT ON PURPOSE | The Break one thing node lights up | diagram: Breaking it on purpose | 5 |

**Payoff line:** YOU CAN EXPLAIN IT, THEN YOU CAN FIX IT
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Kubernetes by Hand of the Study Hub: Kubernetes by Hand: kubeadm, etcd and Upgrades.
**On-screen terms:** layers of a cluster, reconcile loop, scheduler and kubelet, static pods, certificates and pki, bootstrapping with kubeadm
**Motion notes:**
- Each beat reuses the matching motion diagram from the module.
