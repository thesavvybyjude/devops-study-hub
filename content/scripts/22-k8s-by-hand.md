---
module: k8s-by-hand
title: The most important file in Kubernetes is one nobody backs up
length: 85
hook_style: fear of loss
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You have one file. Lose it, and your whole company goes offline. | ONE FILE | A single file in a dark room | drawing | 6 |
| 2 | Most teams never copy it. They find out on the worst day. | NOBODY COPIES IT | Many teams walk past the file | drawing | 6 |
| 3 | To see why, look at who does what inside a cluster. | WHO DOES WHAT | A page opens on five desks, each with a name plate | diagram: control plane | 5 |
| 4 | The API server is the front desk. Everybody talks to it, and only to it. | FRONT DESK | All arrows go to one desk | diagram: API server in the centre | 7 |
| 5 | The scheduler picks a machine for each new app. | PICKS A SEAT | A pod is shown to a chair | diagram: scheduler | 5 |
| 6 | The controllers check, all day: is this what you asked for? | IS THIS RIGHT? | A list on paper next to a room plan, with lines between them | diagram: control loop | 5 |
| 7 | And etcd is the memory. Every app, every setting, every secret. | THE MEMORY | The file from the start slides into a drawer called etcd | diagram: etcd | 5 |
| 8 | That is the file. Everything else can be rebuilt. The memory cannot. | THAT FILE | The drawer lights up red | big number: 1 FILE | 6 |
| 9 | So run one command every night. A snapshot. | SNAPSHOT | A camera flash over the drawer | terminal: etcdctl snapshot save backup.db | 4 |
| 10 | A copy on the same machine is not a backup. So it goes somewhere else. | MOVE IT | The copy travels to another building | diagram: off-site copy | 7 |
| 11 | Then comes the part people skip. You destroy your test cluster. | DESTROY IT | The whole room goes dark | drawing | 5 |
| 12 | New machine. Restore the snapshot. Start the control plane. | RESTORE | Three steps tick on | terminal: etcdutl snapshot restore backup.db | 5 |
| 13 | The apps appear again, one by one. Same names. Same settings. | IT IS BACK | Lights return desk by desk | diagram: cluster returns | 5 |
| 14 | Two more dates to watch. Certificates expire after a year, and you upgrade one minor version at a time. | 1 YEAR, 1 STEP | A calendar and a staircase | checklist: kubeadm certs check-expiration | 9 |
| 15 | A backup you never restored is only a hope. | ONLY A HOPE | The file wears a small question mark, then a tick | drawing | 5 |

**Held question:** Can a dead cluster come back from one file?
**What the viewer keeps:**
1. Everything talks to the API server; etcd holds the memory.
2. Take etcd snapshots and store them somewhere else.
3. Practise the restore, watch the certificate dates, upgrade one minor version at a time.

**Who shares it:** Send this to the person who runs your cluster. Ask when they last restored it.
**Comment question:** When did you last test a restore?

**Payoff line:** RESTORE IT ONCE / Then you can call it a backup.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your whole Kubernetes cluster lives in one database called etcd. Copy it, move the copy, and restore it once before you need it.
**Lessons that teach the rest:** Layers of a cluster, Reconcile loop, Scheduler and kubelet, Static pods, Certificates and PKI, Bootstrapping with kubeadm, Pod networking with Cilium, Gateway API, Helm, StatefulSets and more
