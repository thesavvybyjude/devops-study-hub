---
module: ansible
title: One playbook instead of a 2 a.m. rebuild
length: 86
hook_style: self-interview question
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Why does her second server never match the first? | THE QUESTION | Halima stands between two glowing server boxes; one has a green check, the other a flickering question mark | world scene | 4 |
| 2 | Halima follows a wiki page and types the setup by hand. Step by step. Again. | BY HAND | Her hands type; wiki lines tick off; one line is skipped and fades | terminal: sudo apt install -y nginx typed line by line | 6 |
| 3 | A disk fails at two a.m. The rebuild takes four hours. | 2 A.M. | Clock spins to 02:00; big number counts up | big number: 4 HOURS | 5 |
| 4 | Server one has the firewall rule. Server two does not. Nobody knows why. | SNOWFLAKE SERVERS | Screen splits; left server has a shield icon, right one has an empty slot | versus split: web1 vs web2 | 5 |
| 5 | So she asks one question. Can the setup live in Git? | IN GIT? | Halima points; a Git branch line draws on above her | world scene | 4 |
| 6 | Ansible says yes. Her laptop is the control node. Her servers are managed nodes, reached over SSH. | CONTROL NODE | Laptop draws three SSH lines to three server boxes; tokens travel along them | diagram: control node to web1, web2, db1 | 6 |
| 7 | No agent to install. Just SSH and Python. | AGENTLESS | Three checklist rows tick: SSH, Python, sudo user | checklist | 4 |
| 8 | She lists her servers in an inventory, then runs one playbook. | ONE PLAYBOOK | Terminal frame glows; command types; green lines scroll | terminal: ansible-playbook bootstrap.yml | 7 |
| 9 | Each task says what should be true. Install Docker, state present. | DECLARE STATE | YAML lines draw on; the words state: present pulse emerald | terminal: ansible.builtin.apt with name docker-ce and state present | 5 |
| 10 | Run it again. changed equals zero. Nothing left to fix. | CHANGED = 0 | Recap line zooms in; the zero grows to fill the frame | big number: changed=0 | 4 |
| 11 | You run it a second time. What should change? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 6 |
| 12 | That is idempotency, like a thermostat. It only acts when the room is wrong. | IDEMPOTENT | A thermostat dial at 21; heater glows only when the room dips | diagram: thermostat vs server state | 5 |
| 13 | A handler restarts nginx only when its config really changed. | HANDLERS | A bell icon rings once at the end of the play; a second run leaves it silent | diagram: task, notify, handler | 6 |
| 14 | Before rollout she checks first. A dry run with diff, then one canary host. | CHECK, THEN CANARY | Three steps tick in order; the canary box turns green first | checklist: --check --diff, --limit web1, the rest | 5 |
| 15 | Secrets stay in Ansible Vault. Encrypted, and safe in Git. | VAULT | A padlock snaps shut over a YAML file; the Git icon stays calm | terminal: ansible-vault create group_vars/prod/vault.yml | 5 |
| 16 | Now a rebuild takes minutes. Two commands. The same result every time. | MINUTES | Halima smiles; two server boxes match; both show a green check | world scene | 5 |
| 17 | Write the setup once. Run it anywhere. | WRITE ONCE | Playbook icon splits into a hundred small server dots, all green | big number: 1 PLAYBOOK, MANY SERVERS | 4 |

**Held question:** Why does her second server never match the first?
**What the viewer keeps:**
1. Each task says how things should be, not what to do.
2. The second run should report zero changes.
3. Try it with --check and on one machine first.

**Who shares it:** Send this to someone following a wiki page at 2 a.m.
**Comment question:** How many of your servers are really identical?

**Payoff line:** WRITE IT ONCE / run it on every server, as often as you like
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Her second server never matched the first, until she put the setup in a playbook. Idempotent, agentless, and safe to rerun.
**On-screen terms:** Ansible, control node, managed node, SSH, inventory, playbook, task, ansible.builtin.apt, state: present, idempotency, changed=0, handler, --check --diff, --limit, canary, Ansible Vault
**Motion notes:**
- Beat 1 opens on a hard cut to the two servers; the question mark flickers in time with the first word.
- Beat 3 is the first big-number punch: the 4 slams in on "four hours".
- Beat 6 is the act break: the world goes from messy hand-typing to clean line art, and emerald enters for the first time.
- Beat 10 is the biggest impact: the zero fills the screen on "zero", then holds for a half second of silence.
- Beats 14 and 15 tick in rhythm with the checklist; the lock snap on beat 15 lands on the word "encrypted".
