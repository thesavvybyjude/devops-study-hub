---
module: iac-cluster
title: He deleted the whole company network. On purpose.
length: 83
hook_style: shock, then reveal
character: Chidi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Chidi types one command, and every server disappears. | GONE | Server icons blink out one after another | terminal: terraform destroy | 4 |
| 2 | He did it on purpose. And he starts a timer. | ON PURPOSE | A stopwatch starts; it stays in the corner until the end | big number: 00:00 | 5 |
| 3 | A year ago this would have been the end of his job. | A YEAR AGO | A flashback: Chidi sweating between twenty browser tabs | world scene | 5 |
| 4 | Back then, he clicked servers together by hand. Nobody knew the steps. Not even him. | NOBODY KNEW | A wiki page covered in dust and question marks | world scene | 7 |
| 5 | Now there are two files. One describes the machines. The other describes what goes on them. | TWO FILES | Two papers slide in, one with a server, one with a list | diagram: Terraform file and Ansible file | 7 |
| 6 | Terraform reads the first. Three servers. One network. It builds them. | 1. MACHINES | Three servers draw on inside a network frame | terminal: terraform apply | 5 |
| 7 | But they are empty. An empty server is just a warm box. | EMPTY | Three hollow boxes blink | diagram: three empty servers | 5 |
| 8 | So Ansible reads the second file, and sets up all three the same way. | 2. SET UP | The same checklist ticks on all three at once | terminal: ansible-playbook site.yml | 6 |
| 9 | Run it again. Zero changes. It only fixes what is wrong. | 0 CHANGES | changed=0 punches in | terminal: changed=0 | 5 |
| 10 | Someone edited a server by hand? The plan shows it, before it hurts. | DRIFT | One server turns orange; the plan points at it | terminal: terraform plan, 1 to change | 6 |
| 11 | One warning. The state file remembers everything, and may hold secrets. Never put it in Git. | STATE FILE | A notebook is locked in a safe, away from the Git icon | diagram: remote state with a lock | 7 |
| 12 | The app comes last. It is in Git too, so the cluster pulls it by itself. | 3. THE APP | The cluster reaches out and pulls a package from Git | diagram: GitOps pull | 7 |
| 13 | Chidi stops the timer. Eighteen minutes. Everything is back. | 18 MINUTES | The stopwatch stops; all icons glow | big number: 18:00 | 4 |
| 14 | Then he destroys it again, because machines cost money every hour. | THEN DESTROY | A bill falls to zero | world scene | 5 |
| 15 | If you can delete it without fear, you really own it. | NO FEAR | Chidi pours his tea | world scene | 5 |

**Held question:** Can he bring everything back before the kettle boils?
**What the viewer keeps:**
1. Terraform creates machines; Ansible configures them.
2. Running it twice should change nothing the second time.
3. Keep state in a locked remote place, never in Git, and destroy what you do not use.

**Who shares it:** Send this to whoever says "do not touch that server".
**Comment question:** Could you rebuild your setup from nothing? How long would it take?

**Payoff line:** DELETE IT WITHOUT FEAR / If it is in Git, you can have it back.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** He deleted every server on purpose and had it all back in 18 minutes. Terraform makes the machines, Ansible sets them up, Git holds both.
**Lessons that teach the rest:** Providers, resources, plan, State and drift, Variables, outputs, modules, Replace, move, import, Ansible inventory and playbooks, Idempotence and creates, Handlers, check mode, diff, Roles and precedence, VMs to cluster as roles, Argo CD and more
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 10 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
