---
module: terraform
title: Stop clicking and start coding your servers
length: 99
hook_style: sound first
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Click. Click. Click. Click. | CLICK-OPS | Four hard click sounds; with each, a dot lands on a drawing of a console window | drawing | 3 |
| 2 | You build production by hand. Nobody writes it down. | NO RECORD | The dots fade; a blank notebook page draws on with a question mark | drawing | 5 |
| 3 | Staging looks different. Production breaks. You cannot rebuild it. | STAGING VS PROD | Two server stacks side by side. One has a firewall box, the other does not. The mismatched box flashes red, then teal. | versus split | 5 |
| 4 | So write the servers as code. This is Terraform. | INFRA AS CODE | The server stacks collapse into lines of text that draw on inside a thin editor frame. | terminal: main.tf open in an editor | 5 |
| 5 | Run terraform init. It downloads the provider and writes a lock file. | INIT | Words type in, then a plugin block slides into place and a small lock icon snaps shut. | terminal: terraform init output | 6 |
| 6 | A resource describes one real thing. A reference tells Terraform what to build first. | RESOURCE + REFERENCE | Image box connects by a line to a container box. A token travels along it, and the image lights up before the container. | diagram: docker_image to docker_container | 7 |
| 7 | Terraform plan shows a preview. Plus means create. Nothing runs yet. | PLAN FIRST | Green plus signs scroll down the terminal line by line while a stop hand hovers over the cloud. | terminal: terraform plan -out=tfplan | 5 |
| 8 | Two to add, one to destroy. Do you press yes? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 9 | Two to add. Zero to change. Zero to destroy. Read it, then apply. | 2 / 0 / 0 | The three numbers slam in one by one, huge, with the teal two on the left. | big number | 6 |
| 10 | Terraform remembers what it built in the state file. Never commit that file to Git. | STATE FILE | A disk icon holds a ledger of rows. A Git box tries to take it and a gitignore shield lights up and blocks it. | diagram: state file and gitignore | 7 |
| 11 | A teammate deletes a container by hand. Plan notices the drift and offers to fix it. | DRIFT | The container box vanishes with a pop. The terminal prints one to add, and a token flies back to rebuild it. | terminal: docker rm -f then terraform plan | 7 |
| 12 | Plan only checks that code is valid. A scanner like Checkov checks that it is safe. | VALID IS NOT SAFE | A checklist draws on. Format ticks, validate ticks, then the SSH open to everyone line flashes red and FAILED stamps down. | checklist | 7 |
| 13 | Open SSH to the world is valid code. The scanner still blocks it. | SCAN IN CI | Left half shows plan success in green. Right half shows the same code with a red scanner stamp. | versus split | 6 |
| 14 | Modules and for each stamp out dev and stage from one recipe. | ONE RECIPE | One box splits into two matching stacks labelled dev and stage with a pop. | diagram: module called twice | 6 |
| 15 | Now a pull request is the change. The pipeline plans, scans, then applies. | PR TO PROD | A card moves along four stations, and each one lights in turn | drawing | 6 |
| 16 | One command rebuilds the whole stack. You sleep well. | ONE COMMAND | Terminal runs destroy then apply while a counter ticks up to two resources added. | terminal: terraform apply tfplan | 5 |
| 17 | You can lean back now. Every change is in Git. | REVIEWED | The loose dots settle into a neat grid of identical boxes | drawing | 5 |

**Held question:** Can you rebuild it from nothing?
**What the viewer keeps:**
1. Plan shows the change before it happens; always read it.
2. State remembers what exists; keep it remote and out of Git.
3. Valid code can still be unsafe, so scan it.

**Who shares it:** Send this to someone who builds servers by clicking.
**Comment question:** Could you rebuild your production today?

**Payoff line:** CODE YOUR SERVERS / preview every change, rebuild any time
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Stop clicking servers into existence. Write them as code, preview the plan, scan for danger, then apply. Terraform in 80 seconds.
**On-screen terms:** Terraform, HCL, provider, resource, terraform init, terraform plan, terraform apply, state file, .gitignore, drift, Checkov, module, for_each, pull request, CI
