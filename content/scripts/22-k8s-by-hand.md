---
module: k8s-by-hand
title: The most important file in Kubernetes is one nobody backs up
length: 78
hook_style: fear of loss
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Ngozi has one file. Lose it, and her whole company goes offline. | ONE FILE | A single glowing file in a dark room | world scene | 5 |
| 2 | Most teams never copy it. They find out on the worst day. | NOBODY COPIES IT | Many teams walk past the file | world scene | 5 |
| 3 | To see why, look at who does what inside a cluster. | WHO DOES WHAT | A curtain opens on five figures at desks | diagram: control plane | 5 |
| 4 | The API server is the front desk. Everybody talks to it, and only to it. | FRONT DESK | All arrows go to one desk | diagram: API server in the centre | 7 |
| 5 | The scheduler picks a machine for each new app. | PICKS A SEAT | A pod is shown to a chair | diagram: scheduler | 4 |
| 6 | The controllers check, all day: is this what you asked for? | IS THIS RIGHT? | A figure compares a paper with the room | diagram: control loop | 5 |
| 7 | And etcd is the memory. Every app, every setting, every secret. | THE MEMORY | The file from the start slides into a drawer called etcd | diagram: etcd | 5 |
| 8 | That is the file. Everything else can be rebuilt. The memory cannot. | THAT FILE | The drawer glows red | big number: 1 FILE | 5 |
| 9 | So Ngozi runs one command every night. A snapshot. | SNAPSHOT | A camera flash over the drawer | terminal: etcdctl snapshot save backup.db | 4 |
| 10 | A copy on the same machine is not a backup. So it goes somewhere else. | MOVE IT | The copy travels to another building | diagram: off-site copy | 7 |
| 11 | Then comes the part people skip. She destroys her test cluster. | DESTROY IT | The whole room goes dark | world scene | 5 |
| 12 | New machine. Restore the snapshot. Start the control plane. | RESTORE | Three steps tick on | terminal: etcdutl snapshot restore backup.db | 4 |
| 13 | The apps appear again, one by one. Same names. Same settings. | IT IS BACK | Lights return desk by desk | diagram: cluster returns | 5 |
| 14 | Two more dates to watch. Certificates expire after a year, and you upgrade one minor version at a time. | 1 YEAR, 1 STEP | A calendar and a staircase | checklist: kubeadm certs check-expiration | 8 |
| 15 | A backup you never restored is only a hope. | ONLY A HOPE | The file wears a small question mark, then a tick | world scene | 4 |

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
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 6 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
