---
module: terraform
title: Chidi stops clicking and starts coding his servers
length: 88
hook_style: sound first
character: Chidi
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Click. Click. Click. Click. | CLICK-OPS | Four mouse-click sounds hit on the beat. A white stick figure, Chidi, jabs at a floating console window, and each click drops an emerald dot onto the grid. | world scene | 3 |
| 2 | Chidi builds production by hand. Nobody writes it down. | NO RECORD | Chidi walks away and the dots fade. A blank notebook page draws on with a question mark. | world scene | 4 |
| 3 | Staging looks different. Production breaks. He cannot rebuild it. | STAGING VS PROD | Two server stacks side by side. One has a firewall box, the other does not. The mismatched box flashes red, then emerald. | versus split | 5 |
| 4 | So he writes the servers as code. This is Terraform. | INFRA AS CODE | The server stacks collapse into lines of text that draw on inside a thin glowing editor frame. | terminal: main.tf open in an editor | 5 |
| 5 | He runs terraform init. It downloads the provider and writes a lock file. | INIT | Words type in, then a plugin block slides into place and a small lock icon snaps shut. | terminal: terraform init output | 5 |
| 6 | A resource describes one real thing. A reference tells Terraform what to build first. | RESOURCE + REFERENCE | Image box connects by a line to a container box. A token travels along it, and the image lights up before the container. | diagram: docker_image to docker_container | 6 |
| 7 | Terraform plan shows a preview. Plus means create. Nothing runs yet. | PLAN FIRST | Green plus signs scroll down the terminal line by line while a stop hand hovers over the cloud. | terminal: terraform plan -out=tfplan | 5 |
| 8 | Two to add, one to destroy. Do you press yes? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 9 | Two to add. Zero to change. Zero to destroy. He reads it, then applies. | 2 / 0 / 0 | The three numbers slam in one by one, huge, with the emerald two on the left. | big number | 5 |
| 10 | Terraform remembers what it built in the state file. Never commit that file to Git. | STATE FILE | A disk icon holds a ledger of rows. A Git box tries to take it and a gitignore shield glows and blocks it. | diagram: state file and gitignore | 6 |
| 11 | A teammate deletes a container by hand. Plan notices the drift and offers to fix it. | DRIFT | The container box vanishes with a pop. The terminal prints one to add, and a token flies back to rebuild it. | terminal: docker rm -f then terraform plan | 6 |
| 12 | Plan only checks that code is valid. A scanner like Checkov checks that it is safe. | VALID IS NOT SAFE | A checklist draws on. Format ticks, validate ticks, then the SSH open to everyone line flashes red and FAILED stamps down. | checklist | 6 |
| 13 | Open SSH to the world is valid code. The scanner still blocks it. | SCAN IN CI | Left half shows plan success in green. Right half shows the same code with a red scanner stamp. | versus split | 5 |
| 14 | Modules and for each stamp out dev and stage from one recipe. | ONE RECIPE | One box splits into two matching stacks labelled dev and stage with a pop. | diagram: module called twice | 5 |
| 15 | Now a pull request is the change. The pipeline plans, scans, then applies. | PR TO PROD | Chidi pushes a glowing card along a pipeline of four stations on the dot grid, each station lighting in turn. | world scene | 5 |
| 16 | One command rebuilds the whole stack. Chidi sleeps well. | ONE COMMAND | Terminal runs destroy then apply while a counter ticks up to two resources added. | terminal: terraform apply tfplan | 5 |
| 17 | Chidi leans back. Every change is in Git. | REVIEWED | Chidi sits back, hands behind his head. The emerald dots resolve into a neat grid of identical boxes. | world scene | 5 |

**Held question:** Can he rebuild it from nothing?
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
**Motion notes:**
- Beat 1 opens on sound only: four hard clicks land before any voice, then silence for half a second before Chidi speaks.
- Act break at beat 4: the clutter of clicked servers collapses into clean lines of code, and the emerald accent first appears in the editor cursor.
- Beat 9 is the biggest punch: the three numbers slam in with a low thud, and the emerald 2 stays on screen into the next beat.
- Beat 12 and 13 share the same stamp sound as the FAILED stamp, so the viewer connects valid versus safe.
- Beat 17 repeats the click sound once, softly, but now it triggers a neat grid forming instead of a random dot.
