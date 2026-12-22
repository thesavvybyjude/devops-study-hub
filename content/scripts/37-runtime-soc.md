---
module: runtime-soc
title: Four things a green dashboard never shows
length: 84
hook_style: list ("4 things...")
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Four things Halima's green dashboard never showed her. | 4 BLIND SPOTS | A giant emerald 4 slams in, then splits into four small dots | big number | 4 |
| 2 | Every pod was Running. Nothing was watching what they did. | ALL RUNNING | Halima stick figure faces a wall of green pods, an empty eye icon above them | world scene | 4 |
| 3 | So she installs Falco on her kind cluster, and it starts listening to system calls. | INSTALL FALCO | Terminal punches in and types the command, pods appear one by one | terminal: helm install falco falcosecurity/falco -n falco --create-namespace | 6 |
| 4 | Rules turn those calls into alerts she can read. | RULES | Arrows draw from a pod box to a Falco shield, then to an alert bell | diagram: pod, syscalls, Falco, alert | 4 |
| 5 | Blind spot one. A shell inside a pod. She opens one in her own test pod. | SHELL IN POD | Terminal types the command, cursor blinks inside the pod | terminal: kubectl -n lab exec -it demo -- sh | 6 |
| 6 | Alert. A shell was spawned in a container. | FALCO ALERT | A red-edged alert card drops in, the word Notice glows emerald | alert card in glowing device frame | 4 |
| 7 | Falcosidekick forwards it to Loki, and Grafana charts it in seconds. | TO GRAFANA | A token flows from Falco through Falcosidekick to Loki, then a bar chart grows | diagram: Falco, Falcosidekick, Loki, Grafana | 5 |
| 8 | Blind spot two. A decoy file. Her custom rule watches it, and fires when it is read. | CANARY RULE | Rule YAML draws on line by line, the file path /tmp/canary.txt highlights | terminal: rule with fd.name = /tmp/canary.txt | 6 |
| 9 | Blind spot three. Trivy, Semgrep and ZAP reports sit in separate files. | THREE REPORTS | Three paper stacks pile up on the dot grid beside Halima | world scene | 5 |
| 10 | DefectDojo pulls them into one backlog, with owners and due dates. | ONE BACKLOG | Three files fly into one table, rows get owner pills | DefectDojo UI in thin glowing frame | 5 |
| 11 | Each rule gets a MITRE ATT&CK tag, so the gaps show up. | ATT&CK MAP | Screen splits: left covered tactics in emerald, right empty tactics outlined | versus split | 5 |
| 12 | Blind spot four. Alerts nobody can triage fast enough. | ALERT OVERLOAD | Alert bells multiply and stack above Halima's head | world scene | 4 |
| 13 | Two hundred alerts a day. Who reads them all? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 14 | An AI model drafts a verdict. It has no tools, and it never acts. | AI DRAFTS | Terminal runs the script, a JSON verdict box prints | terminal: python3 triage.py alert.json | 5 |
| 15 | Alert text is untrusted, so the draft is only a draft. | UNTRUSTED INPUT | Checklist ticks: no tools, allowlist, validated output, human sign-off | checklist | 5 |
| 16 | A human reads it, and signs off. Approve, or override. | HUMAN SIGN-OFF | Halima taps Approve, a check icon glows emerald | UI card in thin glowing frame | 5 |
| 17 | Healthy is not the same as safe. Watch behaviour, not just status. | WATCH BEHAVIOUR | Green Running stamps fade, an emerald eye opens over the cluster | big claim card | 5 |

**Held question:** What is the dashboard not showing?
**What the viewer keeps:**
1. Running does not mean behaving well; watch what processes do.
2. Put all findings in one list, with owners and dates.
3. AI may draft a verdict; a person signs it.

**Who shares it:** Send this to someone with a very green dashboard.
**Comment question:** Would you know if someone opened a shell in your pod?

**Payoff line:** HEALTHY IS NOT SAFE / Watch behaviour: Falco, Loki, DefectDojo, human sign-off
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A green dashboard only says pods are Running. Here are four blind spots, and the free tools that close them.
**On-screen terms:** Falco, system calls, Falcosidekick, Loki, Grafana, canary rule, DefectDojo, Trivy, Semgrep, ZAP, MITRE ATT&CK, human sign-off
**Motion notes:**
- Beat 1 punches in with the big 4 and a hard cut to beat 2.
- Act break at beat 5: the three tool beats before it set up, the four blind spots run after it.
- Beat 6 is the impact moment: the alert card drops with a short sound hit.
- Beat 11 uses a hard split, covered emerald against empty outline.
- Beat 17 repeats the green Running stamps from beat 2, now fading under the eye.
