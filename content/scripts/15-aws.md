---
module: aws
title: The Key You Never Have to Store
length: 93
hook_style: POV
character: Ngozi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | You are Ngozi. Your pipeline needs to deploy to AWS today. | YOU ARE NGOZI | Faceless white stick figure at a desk on the black dot grid. An emerald cloud draws on above her and a pipeline arrow points at it. | world scene | 5 |
| 2 | So you paste an access key into the repo. It works. | THE QUICK FIX | Her hand drops a glowing key icon into a file. A green tick pops, then the tick flickers. | terminal punch-in: a file with AWS_ACCESS_KEY_ID in a thin glowing device frame | 5 |
| 3 | But that key never expires. Anyone who copies it becomes you. | NEVER EXPIRES | The key duplicates into three copies that fly off to faceless silhouettes. An emerald alarm ring pulses. | diagram: one key fanning out | 5 |
| 4 | Who has copied that key by now? How would you know? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 5 | There is a better door, and it needs no stored key. | A BETTER DOOR | Her figure walks away from the key pile toward an emerald-outlined door that draws on. | world scene | 4 |
| 6 | GitHub shows AWS a signed token, instead of a stored secret. | OIDC TOKEN | A GitHub node sends a thin token pill along a line to an AWS node. Dot trail follows it. | diagram: GitHub Actions to AWS STS | 6 |
| 7 | AWS checks that token against a role's trust policy. | TRUST POLICY | A magnifier slides over the token and a role card flips up beside STS. | diagram: STS and IAM role | 5 |
| 8 | The policy names one repository and one branch, nothing wider. | PIN THE REPO | The line repo:YOU/REPO:ref:refs/heads/main types in and underlines in emerald. Other repo names fade. | terminal punch-in: trust policy JSON, sub condition highlighted | 6 |
| 9 | Match, and STS hands back credentials that last one hour. | 1 HOUR | Huge numeral 1 HOUR fills the frame, with a clock hand sweeping once and the key dissolving at the end. | big number | 5 |
| 10 | In the workflow, you add id-token write, and role-to-assume. | TWO LINES | The two lines glow on a YAML file, one after the other. | terminal punch-in: workflow with permissions id-token: write and role-to-assume | 7 |
| 11 | The job pushes to ECR and deploys. No secret is stored anywhere. | NO SECRET STORED | A checklist draws on: token requested, role assumed, image pushed, nothing stored. Each box ticks emerald. | checklist | 6 |
| 12 | Stored key: valid until someone notices. OIDC: gone in an hour. | KEY VS TOKEN | Screen splits in two. Left shows an ever-lasting key bar that keeps growing, right shows a short bar that ends. | versus split | 5 |
| 13 | Ngozi checks who she is with aws sts get-caller-identity. | WHO AM I | The command types, then the JSON reply shows an ARN with an assumed-role in it. | terminal punch-in: aws sts get-caller-identity output | 6 |
| 14 | Then she sets a budget, so a forgotten gateway cannot surprise her. | BUDGET FIRST | A NAT gateway icon ticks a small coin counter upward. A bell rings at 80 percent. | diagram: budget alert bell | 6 |
| 15 | She types aws budgets create-budget, and an email arrives. | ALERT ARMED | Command line types in, the inbox icon lights emerald. | terminal punch-in: aws budgets create-budget | 5 |
| 16 | And when the lab ends, she runs terraform destroy. | CLEAN UP | The whole drawn infrastructure erases line by line, leaving a bare dot grid. | terminal punch-in: terraform destroy output | 5 |
| 17 | Ngozi leaves with no keys to leak, no surprise bill, and a clean account. | ALL CLEAR | Her figure stands under the emerald cloud as the dots around it pulse once. | world scene | 5 |

**Held question:** What does the better door look like?
**What the viewer keeps:**
1. Never store a long-lived cloud key in CI.
2. OIDC swaps a signed identity for access that ends in about an hour.
3. Set a budget first, and destroy the lab at the end.

**Who shares it:** Send this to someone with an access key in their repository settings.
**Comment question:** How old is your oldest cloud key?

**Payoff line:** NO KEYS TO LEAK / Roles, short-lived tokens and a budget keep AWS safe and cheap.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Stop pasting AWS keys into GitHub. Let your pipeline borrow a one-hour credential with OIDC instead.
**On-screen terms:** AWS, IAM role, STS, OIDC, trust policy, id-token: write, role-to-assume, ECR, aws sts get-caller-identity, aws budgets create-budget, terraform destroy
**Motion notes:**
- Beat 3 is the first impact: the key duplicates and the room feels crowded. Hit a low thump as the copies fly off.
- Beat 5 is the act break from problem to fix. Cut all sound for half a second, then bring the emerald door in.
- Beat 9 punches in with the big 1 HOUR numeral. Scale it up fast with a snap and let the old key dissolve.
- Beats 13 to 16 are the wrap-up walkthrough. Keep the terminal cuts quick, with kinetic word captions landing on the command names.
- Keep one emerald accent on screen at any time, and draw line art on rather than fading it in.
