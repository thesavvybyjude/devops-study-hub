---
module: container-security
title: uid=0, three times
length: 101
hook_style: repetition (same error x3)
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | uid equals zero. | ROOT | Board fills the frame, the text types out in teal, a soft ping lands on the last character | terminal: `docker run --rm alpine id` printing `uid=0(root)` | 3 |
| 2 | uid equals zero. | AGAIN | The same line types again, one row lower, the first line dims | terminal: `uid=0(root)` second run | 3 |
| 3 | uid equals zero. You check three containers. All three run as root. | THREE OF THREE | Three boxes, each stamped in red with uid=0 | drawing | 6 |
| 4 | Root inside a container shares the host's kernel. One weak setting, and it becomes host root. | SHARED KERNEL | Three container boxes draw on above one wide kernel bar, a teal arrow breaks through a thin wall into the host | diagram: containers on one host kernel | 7 |
| 5 | You find this in your own cluster. What do you change first? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 9 |
| 6 | So fix the image first. Multi-stage build. Slim runtime. A numeric user, before CMD. | FIX THE IMAGE | Dockerfile lines type in; the line `USER 10001:10001` lights up teal | terminal: hardened multi-stage Dockerfile | 7 |
| 7 | Then run it with least privilege. Read-only. No capabilities. No new privileges. Limits on memory and processes. | LEAST PRIVILEGE | Flags appear one per second on a long docker run command, each lighting a pill: READ-ONLY, CAPS 0, LIMITS | terminal: `docker run -d --read-only --tmpfs /tmp --cap-drop=ALL --security-opt no-new-privileges --pids-limit 100 --memory 256m --cpus 0.5 --user 10001:10001 myorg/api:1.0.0` | 8 |
| 8 | Run id again. uid ten thousand and one. | NOT ROOT | The red uid=0 pill flips to a teal uid=10001 pill, huge | big number: `uid=10001` | 4 |
| 9 | Next, the pipeline. Your Trivy step always passed, because it only reported. | REPORT ONLY | Split screen: left a green tick over a list of CVEs, right a smoke detector with a struck-through speaker | versus split: green build vs 20 CVEs | 6 |
| 10 | Add exit code one, for high and critical. Now a vulnerable image turns the build red. | THE GATE | Terminal types the scan command, the tick flips to a red cross, the gate box lights up teal | terminal: `trivy image --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 myorg/api:1.0.0` | 7 |
| 11 | The deploy step is skipped. Nothing risky ships. | DEPLOY SKIPPED | Pipeline row of pills; Build and Scan are done, Deploy greys out and shows a slash | UI: GitHub Actions run with deploy skipped | 4 |
| 12 | No secrets in layers. Deleting a file later only hides it. Use a build secret mount. | SECRET MOUNT | Left a layer stack with a key still visible under a rm layer, right a clean stack and a lock | versus split: leaked layer vs secret mount | 7 |
| 13 | Sign the image digest with cosign, so the cluster can verify where it came from. | SIGNED DIGEST | A digest string draws on, a teal seal stamps it | terminal: `cosign sign --key cosign.key "$DIGEST"` | 7 |
| 14 | In Kubernetes, the namespace enforces restricted. A root pod is rejected at the door. | POD REJECTED | Terminal types the label command, a pod icon bounces off a gate and a red pill reads violates PodSecurity | terminal: `kubectl label namespace shop pod-security.kubernetes.io/enforce=restricted` | 7 |
| 15 | Default-deny network policy. Only the frontend may reach the API. | DEFAULT DENY | Pods appear as nodes; every arrow is cut, then one teal line draws from frontend to API | diagram: frontend, api, database with one allowed path | 5 |
| 16 | Layers of small limits. If one app is hacked, the attacker is stuck in a tiny, powerless box. | TINY BOX | Six boxes tick off, one a second: non-root, read-only, no caps, limits, deny, signed | checklist: six controls | 8 |
| 17 | Same check. New answer. | UID 10001 | Cut back to the first terminal, the same command, a new teal result | drawing | 3 |

**Held question:** How do you change the answer from zero?
**What the viewer keeps:**
1. Set a numeric user in the image and do not run as root.
2. Read-only, no extra privileges, limits on memory.
3. A scan protects you only when it can fail the build.

**Who shares it:** Send this to someone who has never typed id in a container.
**Comment question:** Type id in yours. What number do you see?

**Payoff line:** ROOT IS A CHOICE / so is every control that stops it
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Same check, three containers, three times uid=0. Here is how to lock each layer, from Dockerfile to cluster. Free lessons in the Digital Study Hub.
**On-screen terms:** uid=0, root, kernel, multi-stage build, USER 10001, --read-only, --cap-drop=ALL, no-new-privileges, --pids-limit, Trivy, exit-code 1, HIGH,CRITICAL, BuildKit secret, cosign, digest, Pod Security restricted, NetworkPolicy
