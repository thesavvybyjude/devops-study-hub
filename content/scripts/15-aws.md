---
module: aws
title: The Key You Never Have to Store
length: 87
hook_style: POV
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your pipeline needs to deploy to AWS today. | DEPLOY TODAY | A cloud draws on, and a pipeline arrow points at it | drawing | 4 |
| 2 | So you paste an access key into the repo. It works. | THE QUICK FIX | A key drops into a file. A tick appears, then flickers | terminal punch-in: a file with AWS_ACCESS_KEY_ID in a thin device frame | 5 |
| 3 | But that key never expires. Anyone who copies it becomes you. | NEVER EXPIRES | The key becomes three copies that fly off the page; an alarm ring draws around the empty spot | diagram: one key fanning out | 5 |
| 4 | Who has copied that key by now? How would you know? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 5 | There is a better door, and it needs no stored key. | A BETTER DOOR | An arrow walks away from the pile of keys toward a new door | drawing | 5 |
| 6 | GitHub shows AWS a signed token, instead of a stored secret. | OIDC TOKEN | A GitHub node sends a thin token pill along a line to an AWS node. Dot trail follows it. | diagram: GitHub Actions to AWS STS | 5 |
| 7 | AWS checks that token against a role's trust policy. | TRUST POLICY | A magnifier slides over the token and a role card flips up beside STS. | diagram: STS and IAM role | 5 |
| 8 | The policy names one repository and one branch, nothing wider. | PIN THE REPO | The line repo:YOU/REPO:ref:refs/heads/main types in and underlines in teal. Other repo names fade. | terminal punch-in: trust policy JSON, sub condition highlighted | 5 |
| 9 | Match, and STS hands back credentials that last one hour. | 1 HOUR | Huge numeral 1 HOUR fills the frame, with a clock hand sweeping once and the key dissolving at the end. | big number | 5 |
| 10 | In the workflow, you add id-token write, and role-to-assume. | TWO LINES | The two lines light up on a YAML file, one after the other. | terminal punch-in: workflow with permissions id-token: write and role-to-assume | 5 |
| 11 | The job pushes to ECR and deploys. No secret is stored anywhere. | NO SECRET STORED | A checklist draws on: token requested, role assumed, image pushed, nothing stored. Each box ticks teal. | checklist | 6 |
| 12 | Stored key: valid until someone notices. OIDC: gone in an hour. | KEY VS TOKEN | Screen splits in two. Left shows an ever-lasting key bar that keeps growing, right shows a short bar that ends. | versus split | 5 |
| 13 | Check who you are with aws sts get-caller-identity. | WHO AM I | The command types, then the JSON reply shows an ARN with an assumed-role in it. | terminal punch-in: aws sts get-caller-identity output | 4 |
| 14 | Then set a budget, so a forgotten gateway cannot surprise you. | BUDGET FIRST | A NAT gateway icon ticks a small coin counter upward. A bell rings at 80 percent. | diagram: budget alert bell | 5 |
| 15 | Type aws budgets create-budget, and an email arrives. | ALERT ARMED | Command line types in, the inbox icon lights teal. | terminal punch-in: aws budgets create-budget | 4 |
| 16 | And when the lab ends, run terraform destroy. | CLEAN UP | The whole drawn infrastructure erases line by line, leaving a bare board. | terminal punch-in: terraform destroy output | 4 |
| 17 | You leave with no keys to leak, no surprise bill, and a clean account. | ALL CLEAR | The cloud, empty and clean, with one tick | drawing | 7 |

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
