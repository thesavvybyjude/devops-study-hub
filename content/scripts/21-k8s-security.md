---
module: k8s-security
title: Running is not secure
length: 86
hook_style: repetition (same error x3)
character: Chidi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Running. Running. Running. | STATUS: RUNNING | The word "Running" stamps in three times, each one brighter emerald, with a soft tick sound | world scene: three pod rows on dot grid | 3 |
| 2 | Chidi's cluster looks perfect. Every pod is healthy. | ALL GREEN | Chidi stick figure stands before a wall of green pods and nods | world scene | 4 |
| 3 | But his app prints DB_PASSWORD on its home page, for anyone to read. | PASSWORD LEAK | Browser frame draws on, a demo line DB_PASSWORD=S3cure-demo-only is highlighted in red | browser UI in thin glowing frame | 5 |
| 4 | And his CI token is cluster-admin. One leak, and the whole cluster is open. | CLUSTER-ADMIN | A key line-art draws on and fans out arrows to every pod box | diagram: CI token to all namespaces | 5 |
| 5 | Two holes so far. Which one would you close first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | Healthy is not secure. So he adds gates, one layer at a time. | HEALTHY IS NOT SECURE | Screen splits: left "Running" struck through, right five gate icons slide in | versus split | 5 |
| 7 | Gate one, RBAC. A Role, a binding, and only the verbs CI really needs. | GATE 1: RBAC | Role, RoleBinding and ServiceAccount boxes connect with drawn arrows | diagram: ServiceAccount, RoleBinding, Role | 6 |
| 8 | He proves it with auth can-i. Can CI read secrets? No. | PROVE IT | Terminal punches in, types the command, the word "no" glows emerald | terminal: kubectl auth can-i get secrets --as=system:serviceaccount:shop:ci-deployer -n shop | 6 |
| 9 | Gate two, Secrets. Base64 is not encryption, so he encrypts etcd and limits who can read. | GATE 2: SECRETS | Giant text "base64 ≠ encryption" slams in, then a padlock closes around an etcd cylinder | big claim card | 6 |
| 10 | Gate three, Pod Security. One namespace label rejects privileged pods. | GATE 3: POD SECURITY | Terminal types the label command, then a red error line appears and a privileged pod icon bounces off | terminal: kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted | 5 |
| 11 | Gate four, NetworkPolicy. Deny everything, then allow only backend to database. | GATE 4: NETWORKPOLICY | All links between pods cut, then one line redraws from backend to database | diagram: pods, default-deny, one allowed path | 6 |
| 12 | Gate five, Kyverno. A latest tag never gets through the door. | GATE 5: KYVERNO | Terminal shows kubectl run with nginx:latest, a rejection message slides in | terminal: kubectl run bad --image=nginx:latest | 5 |
| 13 | Before any of it ships, Trivy scans the image and fails the build. | SCAN IN CI | CI pipeline bar with a red cross at the scan stage, then a green check | terminal: trivy image --severity CRITICAL,HIGH --exit-code 1 python:3.12-slim | 5 |
| 14 | CI now uses short-lived tokens, not forever tokens. | SHORT-LIVED TOKENS | Checklist rows tick off one by one, ending with a clock icon beside "15 min token" | checklist | 4 |
| 15 | Falco and audit logs watch for whatever slips past. | DETECT | A line-art eye opens over the cluster, a bell icon pulses emerald | diagram: audit log, Falco, alert | 5 |
| 16 | Now the same word means something else. Running. Locked down. Watched. | STILL RUNNING | The three "Running" stamps return, each word replaced in turn with "Locked down" and "Watched" | world scene: Chidi smiling at the pods | 5 |
| 17 | Healthy is not secure. Layers are. | LAYERS WIN | The five gates stack into one emerald shield, held to a hard cut | big claim card | 4 |

**Held question:** If healthy is not secure, what is?
**What the viewer keeps:**
1. Give every account only the verbs it needs, and test with auth can-i.
2. Base64 is not encryption.
3. Deny network traffic first, then allow what is needed.

**Who shares it:** Send this to someone whose CI is cluster-admin.
**Comment question:** Can your CI read every secret? Check it.

**Payoff line:** HEALTHY IS NOT SECURE / Layer the gates: RBAC, Secrets, Pod Security, NetworkPolicy, Kyverno
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Green dashboards do not mean a safe cluster. Chidi adds five Kubernetes security gates, one at a time, and proves each one with a real command.
**On-screen terms:** Kubernetes, RBAC, Role, RoleBinding, ServiceAccount, kubectl auth can-i, Secret, base64, etcd encryption, Pod Security Admission, restricted, NetworkPolicy, default-deny, Kyverno, Trivy, cosign, Falco, audit log
**Motion notes:**
- Beats 1 and 16 mirror each other: the triple "Running" stamp is the hook, and its changed words in beat 16 are the payoff.
- Beat 6 is the act break. The struck-through "Running" punches in on the word "secure".
- Beat 8 punches in on the single word "no" glowing emerald. Hold for a full beat.
- Beat 9 slams the big claim on "not encryption", then the padlock draws on.
- Beats 7 to 12 are five gates in a row. Give each a numbered pill that slides in from the left so the structure is felt.
