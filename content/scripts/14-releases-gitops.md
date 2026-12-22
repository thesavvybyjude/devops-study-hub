---
module: releases-gitops
title: Releases Without Fear
length: 99
hook_style: myth vs fact
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Myth: a release is a scary night you survive. Fact: it can be boring. | MYTH VS FACT | The word MYTH is drawn, then struck through in teal; FACT draws in beside it | drawing | 7 |
| 2 | Your new version goes live, and the old one stops. | STOP, THEN START | An old box fades out; a new one arrives a beat too late | drawing | 5 |
| 3 | One bug, and every user sees it at once. | ALL AT ONCE | A huge counter climbs to 100% in red-tinted white, then flashes teal outline | big number | 5 |
| 4 | Deploy puts code live. Release lets users see it. | DEPLOY, THEN RELEASE | Split screen: left a box labelled v2 lights up with a dim lock; right a switch flips on | versus split | 5 |
| 5 | A rolling update swaps pods a few at a time. | ROLLING UPDATE | Four pod squares turn from white outline to teal one by one | diagram | 5 |
| 6 | Set maxUnavailable to zero, and capacity never drops. | FULL CAPACITY | Camera punches into YAML, the line maxUnavailable: 0 highlights in teal | terminal: Deployment strategy block (maxSurge: 1, maxUnavailable: 0) | 4 |
| 7 | You ship a bad tag. The new pod stalls. The old pods keep serving. | BAD TAG | Terminal lines print; the ImagePullBackOff word pulses while old pods stay steady | terminal: kubectl get pods showing Running pods and one ImagePullBackOff | 7 |
| 8 | The new version is broken. Do users notice? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 9 | One command brings the old version back. | ROLLBACK | Command types out letter by letter, the stuck pod line vanishes | terminal: kubectl rollout undo deployment/web | 4 |
| 10 | For big changes, use blue-green. Two copies, one Service selector. | BLUE-GREEN | Two server boxes draw on, a single arrow from the Service points at the left one | diagram | 5 |
| 11 | Flip the selector to green. Flip it back to roll back. | INSTANT SWITCH | The arrow swings to the green box; patch command appears in a frame | terminal: kubectl patch service web -p with version green | 5 |
| 12 | A canary sends ten percent first. Nine stable pods, one canary. | CANARY 10% | A giant 10% counts up; nine white dots and one teal dot appear beneath | big number | 5 |
| 13 | GitOps goes further. Git holds what should run. | GITOPS | A Git icon draws on at centre, a cluster icon outlines to its right | diagram | 4 |
| 14 | CI pushes an image and commits the new tag. | CI BUMPS TAG | New log line slides in and lights up teal | terminal: git log --oneline showing a commit "hello: deploy" followed by a SHA | 5 |
| 15 | Argo CD, inside the cluster, pulls Git and makes reality match. | ARGO CD SYNCS | Arrow draws from Argo CD to the repo, a token flows back, status pill flips from OutOfSync to Synced | UI: Argo CD application tile in a thin device frame | 5 |
| 16 | Someone edits the cluster by hand? Self-heal undoes it. | SELF-HEAL | Split: left count jumps 2 to 5, right count snaps back to 2 with a teal pulse | versus split | 5 |
| 17 | Bad release? Run git revert. Argo CD syncs the old version, and history keeps the record. | GIT REVERT | Command types, a new commit line appears under the bad one | terminal: git revert --no-edit HEAD then git push | 7 |
| 18 | Tag. Build once. Roll out gradually. Revert in Git. | THE CHECKLIST | Four items tick off one by one with teal checks | checklist | 5 |
| 19 | Friday, five p.m. You ship, and go home. | BORING RELEASE | A clock at five, a door closing, and a calm green label left behind | drawing | 4 |

**Held question:** Can a Friday release be boring?
**What the viewer keeps:**
1. Deploying puts code live; releasing lets users see it.
2. Rolling, blue-green and canary all limit how many people meet a bug.
3. With GitOps, Git holds the truth and a revert is the undo.

**Who shares it:** Send this to someone who is afraid of Friday.
**Comment question:** When did you last deploy on a Friday?

**Payoff line:** RELEASES CAN BE BORING / Git is the undo button.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Deploying is not releasing. Roll out gradually, let Git be the source of truth, and undo a bad release with one git revert.
**On-screen terms:** deploy, release, rolling update, maxSurge, maxUnavailable, readiness probe, kubectl rollout undo, blue-green, Service selector, canary, GitOps, Argo CD, self-heal, git revert
