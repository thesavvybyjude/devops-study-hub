---
module: policy-as-code
title: Port 22, open to the world
length: 82
hook_style: POV
character: Zainab
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You are Zainab. You push a Terraform file. Validate says valid. Plan says fine. | YOU ARE ZAINAB | First-person view: a hand types, two green pills appear in the corner of the frame | terminal: `terraform validate` | 5 |
| 2 | It ships. Minutes later, the whole internet is knocking on your SSH port. | OPEN TO ALL | A world map dot grid; many small dots stream toward one server and bounce off its door | world scene | 5 |
| 3 | The rule was in a wiki. Nobody read it. | RULE IN A WIKI | A page icon gathers dust, a cobweb line draws across it | diagram: wiki page | 4 |
| 4 | Why did nobody follow the rule? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 5 |
| 5 | So write the rule as code, in Git, next to the infrastructure. | POLICY AS CODE | Two folders draw side by side, rules and infra, linked by a line | diagram: repo layout | 5 |
| 6 | First layer. Checkov reads the Terraform before anything exists. | CHECKOV | The command types in and a red FAILED line lands | terminal: `checkov -d .` | 5 |
| 7 | Second layer. Conftest reads the plan, where the real values live. | THE PLAN | A plan file unfolds into JSON, a rule box scans it and one line flashes | terminal: `conftest test plan.json` | 6 |
| 8 | The rule is a few lines of Rego. If port 22 is open to the world, deny. | REGO RULE | Code draws on line by line, the word deny glows emerald | UI: editor with a short Rego rule | 6 |
| 9 | And you test the rule too, with one good case and one bad case. | TEST THE RULE | A green pill and a red pill appear side by side, both marked as expected | terminal: `opa test .` | 5 |
| 10 | Third layer. Kyverno stands at the Kubernetes door and refuses a privileged pod. | AT THE DOOR | A pod token runs at a gate, the gate flashes emerald and stops it | diagram: admission gate | 6 |
| 11 | New policies start in audit mode. They report. They do not block. | AUDIT FIRST | A switch labelled audit glows, a counter ticks up with no blocks | UI: policy report listing violations | 5 |
| 12 | Then you switch to enforce. | ENFORCE | The switch flips with a snap, the label changes to enforce | big number: Enforce | 3 |
| 13 | Fourth layer. A scheduled check finds drift, when real cloud and code disagree. | DRIFT | Two matching boxes pull apart, a red gap pill appears between them | terminal: `terraform plan -detailed-exitcode` | 6 |
| 14 | Exceptions are allowed, but each has an owner, a reason, and an expiry date. | EXPIRES | A card with three fields fills in, a date counts down and the card fades | checklist: owner, reason, expiry | 6 |
| 15 | AI can draft a rule. A test and a person approve it. | AI DRAFTS | A robot hands a rule card across; a test pill and a person icon both stamp it | diagram: robot, test, human | 5 |
| 16 | Now the open port never gets in. | BLOCKED | The first terminal returns; the same push, a red denied line, and a closed door | world scene | 5 |

**Held question:** How do you make a rule nobody can forget?
**What the viewer keeps:**
1. A rule in a wiki is a wish; a rule in the pipeline is a rule.
2. Check the code, the plan, the cluster and the real cloud.
3. Start with warnings, then block; every exception gets an end date.

**Who shares it:** Send this to someone who writes rules in a wiki.
**Comment question:** Which of your rules would break the build today?

**Payoff line:** VALID IS NOT SAFE / a rule that runs is
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Terraform said valid and the SSH port was open to the world. Four layers of policy as code, from Checkov to Kyverno to drift checks, make the rule run on every change.
**On-screen terms:** Terraform, Checkov, Conftest, Rego, OPA, Kyverno, admission control, audit mode, drift, policy exception, plan JSON
**Motion notes:**
- Beat 1 is the hook: the whole opening is first-person, so the frame is a hand and a terminal, no stick figure yet.
- Act break at beat 5: the problem ends and the four layers start; each layer gets its own number badge.
- Beats 11 and 12 are a quick pair: the audit switch flips to enforce on the last beat with a sharp snap.
- Beat 10 punches in hardest: the emerald gate flash stops the pod token.
- Beat 16 rhymes with beat 1: the same first-person push, now with the denied line.
