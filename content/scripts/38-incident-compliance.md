---
module: incident-compliance
title: The token in the artifact
length: 88
hook_style: sound first
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | A phone buzzes. Halima reads the alert. A live token sits in a build artifact. | ALERT | Sound ping first, then a phone outline draws on with a pulsing red pill | UI: alert notification | 5 |
| 2 | What do you do in the first minute? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 3 | Five people jump in and change things at once. The logs get overwritten. | CHAOS | Five stick figures run at one server, a log file shrinks and vanishes | world scene | 5 |
| 4 | Halima stops. One person leads. One person writes everything down. | ONE LEAD | The crowd freezes; one figure glows emerald and a notebook draws on | diagram: roles | 5 |
| 5 | First, scope it. Where is the secret, and who could see it? | CONFIRM | A magnifier sweeps a commit history and lands on one line | terminal: `gitleaks detect --source .` | 6 |
| 6 | Next, stop the damage. Revoke the token, then delete the artifact. | CONTAIN | A key icon snaps in half, the artifact box fades out | diagram: revoke then delete | 5 |
| 7 | Keep the evidence. A hash proves the file never changed. | EVIDENCE | A file drops into a folder and a hash string types in | terminal: `sha256sum evidence/*` | 5 |
| 8 | The timeline is written in UTC, with a source for every line. | TIMELINE | Rows slide into a table, each with a clock icon and a source tag | UI: timeline table | 5 |
| 9 | For a suspect pod, isolate it with a label. Do not delete it. | ISOLATE | A pod gets a red label, arrows to it fade, the pod stays on screen | terminal: `kubectl label pod web quarantine=true` | 6 |
| 10 | Then rebuild from a clean image, rotate the secrets, and watch. | RECOVER | A new pod token fades in, a heartbeat line draws steady | diagram: rebuild and watch | 5 |
| 11 | The postmortem is blameless. It asks what failed in the system, not who. | BLAMELESS | A name tag is struck through and replaced with the word system | versus split: blame a person vs fix the system | 5 |
| 12 | Each action item becomes a gate, so the same leak is caught next time. | NEW GATE | An action card slides into a pipeline and a gate box lights up | diagram: pipeline with new gate | 5 |
| 13 | Then the auditor asks for proof. Not screenshots. Evidence. | PROOF | A stack of screenshots crumples and a clean evidence folder replaces it | world scene | 4 |
| 14 | So the pipeline saves its own evidence, mapped to a control ID. | CONTROL MAP | Pipeline outputs drop into a folder, each tagged with a control label | checklist: scan, review, approve, log | 6 |
| 15 | And a policy check in CI fails the build when a control breaks. | COMPLIANCE AS CODE | A red failed line in a job log, a tick appears after the fix | terminal: `conftest test plan.json` | 6 |
| 16 | Personal data involved? A breach clock starts. Seventy-two hours under GDPR. | 72 HOURS | A big clock face counts down from 72 | big number: 72 | 5 |
| 17 | Calm beats panic, and evidence beats memory. | CALM | The first phone returns, the alert now closed with a tick | world scene | 4 |

**Held question:** What comes first when a secret leaks?
**What the viewer keeps:**
1. One person leads, one person writes.
2. Kill the token first, and keep the evidence.
3. Every lesson becomes a check that runs by itself.

**Who shares it:** Send this to someone before their first incident.
**Comment question:** Who leads in your team when something leaks?

**Payoff line:** CALM BEATS PANIC / evidence beats memory
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** A leaked token, a calm response, and a pipeline that keeps its own proof. Incident response and compliance as code, in under ninety seconds.
**On-screen terms:** incident response, NIST lifecycle, containment, evidence, SHA-256, timeline, blameless postmortem, quarantine label, SOC 2, ISO 27001, NDPA, GDPR, Gitleaks, Conftest
**Motion notes:**
- Beat 1 is the hook: the phone ping lands before any picture, then the phone outline draws on.
- Act break at beat 12: the incident act ends with the new gate, and beat 13 starts the compliance act.
- Beat 3 and beat 4 are a contrast pair: five moving figures, then one still emerald figure.
- Beat 16 punches in hardest: the number 72 fills the frame and the clock ticks once.
- Beat 17 rhymes with beat 1: the same phone, now with the alert closed.
