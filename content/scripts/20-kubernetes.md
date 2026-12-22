---
module: kubernetes
title: Delete a pod. How many are left?
length: 93
hook_style: quiz / edge case
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Quiz time. Three pods are running. You delete one. | QUICK QUIZ | Three small boxes. One pops like a bubble | drawing | 5 |
| 2 | How many pods after ten seconds? | 10 SECONDS | A huge white question mark pulses, a ten-second ring drains around it. | big number: ? | 3 |
| 3 | Two? Three? Say your answer out loud. | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 4 | You run a payments API on one server. | ONE SERVER | A laptop, and a single box behind it | drawing | 4 |
| 5 | At night, the backend crashes. The site stays down until someone wakes up. | DOWN ALL NIGHT | Two halves. Left: a moon and a dead box. Right: a queue of waiting dots | versus split | 6 |
| 6 | Kubernetes fixes this with one idea. You declare the state you want. | DECLARE IT | A line-art YAML card draws on and a thermostat dial sits beside it. | diagram: desired state | 6 |
| 7 | Write replicas: 3 and run kubectl apply. | REPLICAS: 3 | Terminal punches in, the command types, three green pods appear. | terminal: `kubectl apply -f deploy.yaml` | 4 |
| 8 | A Deployment creates a ReplicaSet, and the ReplicaSet creates three pods. | THE CHAIN | Three nested boxes draw on, tokens drop down to three pods. | diagram: Deployment, ReplicaSet, Pods | 5 |
| 9 | Now delete one pod. | DELETE ONE | Terminal command types, one pod line flashes red. | terminal: `kubectl delete pod <pod-name>` | 3 |
| 10 | A controller compares the file with reality. Two is not three. | 2 IS NOT 3 | Controller gear spins, two badges clash with a "3" badge, a mismatch sign lights up. | diagram: control loop | 5 |
| 11 | Within seconds a new pod appears. So the quiz answer is three. | ANSWER: 3 | Watch output scrolls, a new pod line goes ContainerCreating then Running. | terminal: `kubectl get pods -w` | 6 |
| 12 | But a bare pod has no controller. Delete it and it stays gone. | BARE POD | Split: left Deployment pod regrows, right bare pod fades and stays empty. | versus split | 6 |
| 13 | Next, a Service gives those pods one stable name and shares traffic. | ONE STABLE NAME | A client token hits a single Service box and fans out to three pods. | diagram: Service fan-out | 6 |
| 14 | A readiness probe keeps traffic away from any pod that is not ready yet. | READINESS PROBE | One pod dims, the arrow to it breaks, then relights when it passes. | diagram: readiness probe | 7 |
| 15 | Roll out a new image one pod at a time, and undo it in one command. | ROLL BACK | Pods swap v1 to v2 one by one, then rewind in a single sweep. | terminal: `kubectl rollout undo deploy/web` | 7 |
| 16 | Last, lock it down. Use namespaced roles, never cluster-admin. | LEAST PRIVILEGE | Checklist ticks: namespaced Role, own ServiceAccount, no cluster-admin crossed out. | checklist | 5 |
| 17 | You sleep through the night. The cluster keeps its promise. | SLEEPS WELL | A moon, while small boxes quietly redraw themselves below it | drawing | 5 |
| 18 | Declare it. Kubernetes keeps it true. | DECLARE IT | Teal "replicas: 3" fills the frame, three pods lock into place. | big number: 3 | 3 |

**Held question:** How many pods are left after ten seconds?
**What the viewer keeps:**
1. You say what you want; controllers keep making it true.
2. A bare pod that dies stays dead, so use a Deployment.
3. A Service gives changing pods one stable name.

**Who shares it:** Send this to someone who thinks Kubernetes is just "Docker, but more".
**Comment question:** What did you answer: two or three?

**Payoff line:** DECLARE IT / Kubernetes keeps it true
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** You delete one of three pods. How many are left in ten seconds? Three. That is the control loop, and it is why Kubernetes lets you sleep.
**On-screen terms:** pod, Deployment, ReplicaSet, replicas: 3, kubectl apply, kubectl delete pod, kubectl get pods -w, controller, desired state, bare pod, Service, readiness probe, kubectl rollout undo, Role, ServiceAccount, cluster-admin
