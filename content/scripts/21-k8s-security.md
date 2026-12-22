---
module: k8s-security
title: Running is not secure
length: 91
hook_style: repetition (same error x3)
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Running. Running. Running. | STATUS: RUNNING | The word "Running" stamps in three times, each one brighter teal, with a soft tick sound | drawing | 3 |
| 2 | Your cluster looks perfect. Every pod is healthy. | ALL GREEN | A wall of green boxes | drawing | 4 |
| 3 | But your app prints DB_PASSWORD on its home page, for anyone to read. | PASSWORD LEAK | Browser frame draws on, a demo line DB_PASSWORD=S3cure-demo-only is highlighted in red | browser UI in thin drawn frame | 6 |
| 4 | And your CI token is cluster-admin. One leak, and the whole cluster is open. | CLUSTER-ADMIN | A key line-art draws on and fans out arrows to every pod box | diagram: CI token to all namespaces | 7 |
| 5 | Two holes so far. Which one would you close first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 6 | Healthy is not secure. So add gates, one layer at a time. | HEALTHY IS NOT SECURE | Screen splits: left "Running" struck through, right five gate icons slide in | versus split | 6 |
| 7 | Gate one, RBAC. A Role, a binding, and only the verbs CI really needs. | GATE 1: RBAC | Role, RoleBinding and ServiceAccount boxes connect with drawn arrows | diagram: ServiceAccount, RoleBinding, Role | 7 |
| 8 | Prove it with auth can-i. Can CI read secrets? No. | PROVE IT | Terminal punches in, types the command, the word "no" lights up teal | terminal: kubectl auth can-i get secrets --as=system:serviceaccount:shop:ci-deployer -n shop | 5 |
| 9 | Gate two, Secrets. Base64 is not encryption, so encrypt etcd and limit who can read. | GATE 2: SECRETS | Giant text "base64 ≠ encryption" slams in, then a padlock closes around an etcd cylinder | big claim card | 7 |
| 10 | Gate three, Pod Security. One namespace label rejects privileged pods. | GATE 3: POD SECURITY | Terminal types the label command, then a red error line appears and a privileged pod icon bounces off | terminal: kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted | 5 |
| 11 | Gate four, NetworkPolicy. Deny everything, then allow only backend to database. | GATE 4: NETWORKPOLICY | All links between pods cut, then one line redraws from backend to database | diagram: pods, default-deny, one allowed path | 5 |
| 12 | Gate five, Kyverno. A latest tag never gets through the door. | GATE 5: KYVERNO | Terminal shows kubectl run with nginx:latest, a rejection message slides in | terminal: kubectl run bad --image=nginx:latest | 5 |
| 13 | Before any of it ships, Trivy scans the image and fails the build. | SCAN IN CI | CI pipeline bar with a red cross at the scan stage, then a green check | terminal: trivy image --severity CRITICAL,HIGH --exit-code 1 python:3.12-slim | 6 |
| 14 | CI now uses short-lived tokens, not forever tokens. | SHORT-LIVED TOKENS | Checklist rows tick off one by one, ending with a clock icon beside "15 min token" | checklist | 4 |
| 15 | Falco and audit logs watch for whatever slips past. | DETECT | A line-art eye opens over the cluster, a bell icon pulses teal | diagram: audit log, Falco, alert | 5 |
| 16 | Now the same word means something else. Running. Locked down. Watched. | STILL RUNNING | The three "Running" stamps come back; two of the words are rubbed out and rewritten as "Locked down" and "Watched" | drawing | 5 |
| 17 | Healthy is not secure. Layers are. | LAYERS WIN | The five gates stack into one teal shield, held to a hard cut | big claim card | 3 |

**Held question:** If healthy is not secure, what is?
**What the viewer keeps:**
1. Give every account only the verbs it needs, and test with auth can-i.
2. Base64 is not encryption.
3. Deny network traffic first, then allow what is needed.

**Who shares it:** Send this to someone whose CI is cluster-admin.
**Comment question:** Can your CI read every secret? Check it.

**Payoff line:** HEALTHY IS NOT SECURE / Layer the gates: RBAC, Secrets, Pod Security, NetworkPolicy, Kyverno
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Green dashboards do not mean a safe cluster. Add five Kubernetes security gates, one at a time, and prove each one with a real command.
**On-screen terms:** Kubernetes, RBAC, Role, RoleBinding, ServiceAccount, kubectl auth can-i, Secret, base64, etcd encryption, Pod Security Admission, restricted, NetworkPolicy, default-deny, Kyverno, Trivy, cosign, Falco, audit log
