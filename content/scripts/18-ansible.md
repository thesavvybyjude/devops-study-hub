---
module: ansible
title: One playbook instead of a 2 a.m. rebuild
length: 96
hook_style: self-interview question
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Why does your second server never match the first? | THE QUESTION | Two server boxes side by side; one has a tick, the other a flickering question mark | drawing | 5 |
| 2 | You follow a wiki page and type the setup by hand. Step by step. Again. | BY HAND | Lines on a wiki page tick off one by one; one is skipped, and fades | terminal: sudo apt install -y nginx typed line by line | 7 |
| 3 | A disk fails at two a.m. The rebuild takes four hours. | 2 A.M. | Clock spins to 02:00; big number counts up | big number: 4 HOURS | 5 |
| 4 | Server one has the firewall rule. Server two does not. Nobody knows why. | SNOWFLAKE SERVERS | Screen splits; left server has a shield icon, right one has an empty slot | versus split: web1 vs web2 | 6 |
| 5 | So ask one question. Can the setup live in Git? | IN GIT? | A Git branch line draws on above the page | drawing | 5 |
| 6 | Ansible says yes. Your laptop is the control node. Your servers are managed nodes, reached over SSH. | CONTROL NODE | Laptop draws three SSH lines to three server boxes; tokens travel along them | diagram: control node to web1, web2, db1 | 8 |
| 7 | No agent to install. Just SSH and Python. | AGENTLESS | Three checklist rows tick: SSH, Python, sudo user | checklist | 4 |
| 8 | List your servers in an inventory, then run one playbook. | ONE PLAYBOOK | Terminal frame lights up; command types; green lines scroll | terminal: ansible-playbook bootstrap.yml | 5 |
| 9 | Each task says what should be true. Install Docker, state present. | DECLARE STATE | YAML lines draw on; the words state: present pulse teal | terminal: ansible.builtin.apt with name docker-ce and state present | 5 |
| 10 | Run it again. changed equals zero. Nothing left to fix. | CHANGED = 0 | Recap line zooms in; the zero grows to fill the frame | big number: changed=0 | 5 |
| 11 | You run it a second time. What should change? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 12 | That is idempotency, like a thermostat. It only acts when the room is wrong. | IDEMPOTENT | A thermostat dial at 21; heater lights up only when the room dips | diagram: thermostat vs server state | 7 |
| 13 | A handler restarts nginx only when its config really changed. | HANDLERS | A bell icon rings once at the end of the play; a second run leaves it silent | diagram: task, notify, handler | 5 |
| 14 | Before rollout, check first. A dry run with diff, then one canary host. | CHECK, THEN CANARY | Three steps tick in order; the canary box turns green first | checklist: --check --diff, --limit web1, the rest | 6 |
| 15 | Secrets stay in Ansible Vault. Encrypted, and safe in Git. | VAULT | A padlock snaps shut over a YAML file; the Git icon stays calm | terminal: ansible-vault create group_vars/prod/vault.yml | 5 |
| 16 | Now a rebuild takes minutes. Two commands. The same result every time. | MINUTES | The two boxes now match, and both have a tick | drawing | 6 |
| 17 | Write the setup once. Run it anywhere. | WRITE ONCE | Playbook icon splits into a hundred small server dots, all green | big number: 1 PLAYBOOK, MANY SERVERS | 4 |

**Held question:** Why does your second server never match the first?
**What the viewer keeps:**
1. Each task says how things should be, not what to do.
2. The second run should report zero changes.
3. Try it with --check and on one machine first.

**Who shares it:** Send this to someone following a wiki page at 2 a.m.
**Comment question:** How many of your servers are really identical?

**Payoff line:** WRITE IT ONCE / run it on every server, as often as you like
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Your second server never matches the first, until the setup lives in a playbook. Idempotent, agentless, and safe to rerun.
**On-screen terms:** Ansible, control node, managed node, SSH, inventory, playbook, task, ansible.builtin.apt, state: present, idempotency, changed=0, handler, --check --diff, --limit, canary, Ansible Vault
