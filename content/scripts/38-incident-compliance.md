---
module: incident-compliance
title: The token in the artifact
length: 97
hook_style: sound first
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your phone buzzes. You read the alert. A live token sits in a build artifact. | ALERT | Sound ping first, then a phone outline draws on with a pulsing red pill | UI: alert notification | 7 |
| 2 | What do you do in the first minute? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 3 | Five people jump in and change things at once. The logs get overwritten. | CHAOS | Five arrows run at one server; a log file shrinks and vanishes | drawing | 6 |
| 4 | Stop. One person leads. One person writes everything down. | ONE LEAD | The arrows freeze; one turns teal, and a notebook draws on beside it | diagram: roles | 5 |
| 5 | First, scope it. Where is the secret, and who could see it? | CONFIRM | A magnifier sweeps a commit history and lands on one line | terminal: `gitleaks detect --source .` | 6 |
| 6 | Next, stop the damage. Revoke the token, then delete the artifact. | CONTAIN | A key icon snaps in half, the artifact box fades out | diagram: revoke then delete | 5 |
| 7 | Keep the evidence. A hash proves the file never changed. | EVIDENCE | A file drops into a folder and a hash string types in | terminal: `sha256sum evidence/*` | 5 |
| 8 | The timeline is written in UTC, with a source for every line. | TIMELINE | Rows slide into a table, each with a clock icon and a source tag | UI: timeline table | 6 |
| 9 | For a suspect pod, isolate it with a label. Do not delete it. | ISOLATE | A pod gets a red label, arrows to it fade, the pod stays on screen | terminal: `kubectl label pod web quarantine=true` | 6 |
| 10 | Then rebuild from a clean image, rotate the secrets, and watch. | RECOVER | A new pod token fades in, a heartbeat line draws steady | diagram: rebuild and watch | 5 |
| 11 | The postmortem is blameless. It asks what failed in the system, not who. | BLAMELESS | A name tag is struck through and replaced with the word system | versus split: blame a person vs fix the system | 6 |
| 12 | Each action item becomes a gate, so the same leak is caught next time. | NEW GATE | An action card slides into a pipeline and a gate box lights up | diagram: pipeline with new gate | 7 |
| 13 | Then the auditor asks for proof. Not screenshots. Evidence. | PROOF | A stack of screenshots crumples and a clean evidence folder replaces it | drawing | 5 |
| 14 | So the pipeline saves its own evidence, mapped to a control ID. | CONTROL MAP | Pipeline outputs drop into a folder, each tagged with a control label | checklist: scan, review, approve, log | 6 |
| 15 | And a policy check in CI fails the build when a control breaks. | COMPLIANCE AS CODE | A red failed line in a job log, a tick appears after the fix | terminal: `conftest test plan.json` | 6 |
| 16 | Personal data involved? A breach clock starts. Seventy-two hours under GDPR. | 72 HOURS | A big clock face counts down from 72 | big number: 72 | 5 |
| 17 | Calm beats panic, and evidence beats memory. | CALM | The first phone returns, the alert now closed with a tick | drawing | 4 |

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
