---
module: container-security
title: uid=0, three times
length: 87
hook_style: repetition (same error x3)
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | uid equals zero. | ROOT | Black dot-grid fills the frame, the text types out in emerald, a soft ping lands on the last character | terminal: `docker run --rm alpine id` printing `uid=0(root)` | 3 |
| 2 | uid equals zero. | AGAIN | The same line types again, one row lower, the first line dims | terminal: `uid=0(root)` second run | 2 |
| 3 | uid equals zero. Halima checks three containers. All three run as root. | THREE OF THREE | Faceless stick figure Halima stands in front of three boxes, each stamped with a red uid=0 pill that pops in one by one | world scene | 6 |
| 4 | Root inside a container shares the host's kernel. One weak setting, and it becomes host root. | SHARED KERNEL | Three container boxes draw on above one wide kernel bar, an emerald arrow breaks through a thin wall into the host | diagram: containers on one host kernel | 7 |
| 5 | You find this in your own cluster. What do you change first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 6 | So she fixes the image first. Multi-stage build. Slim runtime. A numeric user, before CMD. | FIX THE IMAGE | Dockerfile lines type in; the line `USER 10001:10001` glows emerald | terminal: hardened multi-stage Dockerfile | 7 |
| 7 | Then she runs it with least privilege. Read-only. No capabilities. No new privileges. Limits on memory and processes. | LEAST PRIVILEGE | Flags appear one per second on a long docker run command, each lighting a pill: READ-ONLY, CAPS 0, LIMITS | terminal: `docker run -d --read-only --tmpfs /tmp --cap-drop=ALL --security-opt no-new-privileges --pids-limit 100 --memory 256m --cpus 0.5 --user 10001:10001 myorg/api:1.0.0` | 6 |
| 8 | Run id again. uid ten thousand and one. | NOT ROOT | The red uid=0 pill flips to an emerald uid=10001 pill, huge, with a thin glow | big number: `uid=10001` | 3 |
| 9 | Next, the pipeline. Her Trivy step always passed, because it only reported. | REPORT ONLY | Split screen: left a green tick over a list of CVEs, right a smoke detector with a struck-through speaker | versus split: green build vs 20 CVEs | 5 |
| 10 | She adds exit code one, for high and critical. Now a vulnerable image turns the build red. | THE GATE | Terminal types the scan command, the tick flips to a red cross, the gate box glows emerald | terminal: `trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 myorg/api:1.0.0` | 6 |
| 11 | The deploy step is skipped. Nothing risky ships. | DEPLOY SKIPPED | Pipeline row of pills; Build and Scan are done, Deploy greys out and shows a slash | UI: GitHub Actions run with deploy skipped | 4 |
| 12 | No secrets in layers. Deleting a file later only hides it. She uses a build secret mount. | SECRET MOUNT | Left a layer stack with a key still visible under a rm layer, right a clean stack and a lock | versus split: leaked layer vs secret mount | 6 |
| 13 | She signs the image digest with cosign, so the cluster can verify where it came from. | SIGNED DIGEST | A digest string draws on, an emerald seal stamps it | terminal: `cosign sign --key cosign.key "$DIGEST"` | 6 |
| 14 | In Kubernetes, the namespace enforces restricted. A root pod is rejected at the door. | POD REJECTED | Terminal types the label command, a pod icon bounces off a glowing gate and a red pill reads violates PodSecurity | terminal: `kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted` | 5 |
| 15 | Default-deny network policy. Only the frontend may reach the API. | DEFAULT DENY | Pods appear as nodes; every arrow is cut, then one emerald line draws from frontend to API | diagram: frontend, api, database with one allowed path | 5 |
| 16 | Layers of small limits. If one app is hacked, the attacker is stuck in a tiny, powerless box. | TINY BOX | Checklist ticks off one per second: non-root, read-only, no caps, limits, deny, signed; the stick figure attacker stands inside a small dotted box | checklist: six controls | 6 |
| 17 | Same check. New answer. | UID 10001 | Cut back to the first terminal, the same command, a new emerald result | world scene | 3 |

**Held question:** How do you change the answer from zero?
**What the viewer keeps:**
1. Set a numeric user in the image and do not run as root.
2. Read-only, no extra privileges, limits on memory.
3. A scan protects you only when it can fail the build.

**Who shares it:** Send this to someone who has never typed id in a container.
**Comment question:** Type id in yours. What number do you see?

**Payoff line:** ROOT IS A CHOICE / so is every control that stops it
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Same check, three containers, three times uid=0. Here is how Halima locks each layer, from Dockerfile to cluster. Free lessons in the Digital Study Hub.
**On-screen terms:** uid=0, root, kernel, multi-stage build, USER 10001, --read-only, --cap-drop=ALL, no-new-privileges, --pids-limit, Trivy, exit-code 1, HIGH,CRITICAL, BuildKit secret, cosign, digest, Pod Security restricted, NetworkPolicy
**Motion notes:**
- Beats 1 to 3 repeat the same line three times, each a little faster; the third lands with a bass hit and the three red pills.
- Act break at beat 4: the black world goes quiet, then the fix starts at beat 6 with the first emerald glow of the video.
- Beat 8 punches in hard as a full-frame number swap from red to emerald.
- Beats 10 and 11 share one motion: the tick flips to a cross, then the Deploy pill greys out.
- Beat 16 ticks the checklist once per second; the last tick triggers the payoff line.
