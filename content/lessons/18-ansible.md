---
id: ansible
title: Ansible & Configuration Management
group: Cloud & IaC
order: 18
level: intermediate
time: 9h
summary: Ansible lets you describe how servers should be set up in YAML and then applies it safely over SSH to one machine or a thousand, as many times as you like.
clear: true
---
## Overview
Configuration management (CM) means keeping the inside of your servers (packages, users, config files, services, firewall, app folders) in a known, repeatable state, from one place, instead of logging into each box and typing commands. Ansible is the most widely used CM tool. You write playbooks in YAML, list your machines in an inventory, and Ansible connects over plain SSH and runs small programs called modules. Nothing is installed on the target except Python and an SSH server, which is why it is called agentless.

In the DevOps pipeline Ansible sits right after provisioning. Terraform (or a cloud console, or Vagrant) creates the machine and tells you its IP; Ansible then makes that machine useful: installs Docker, hardens SSH, drops the Caddy or nginx config, copies the app, and starts it. Ansible can also run inside CI/CD as the deploy step. The same playbook that built a server on day one can be re-run every release, and it only changes what is out of line.

After this lesson you will be able to: install Ansible on Ubuntu; write inventories (INI and YAML) and `ansible.cfg`; run ad hoc commands; write idempotent playbooks using variables, facts, loops, conditionals, templates and handlers; organise work into roles; protect secrets with Ansible Vault; lint and dry-run changes; and automate a full server bootstrap and app deploy for your own project.

Note on versions: this lesson targets current Ansible (ansible-core 2.16 or newer) and uses fully qualified collection names such as `ansible.builtin.apt`. Older books and videos use short names (`apt`), `--sudo`, `include:` and `with_items`; these still often work, but `--sudo` and `include:` were removed or deprecated, so use `become` and `include_tasks`/`import_tasks`.

**You will be able to:**
- Explain idempotency, agentless push and the roles of control and managed nodes.
- Write an inventory, ad hoc commands and a playbook with variables, loops, conditions, templates and handlers.
- Organise automation into roles, protect secrets with Vault and roll out safely with check, diff, limit and serial.
- Combine Terraform and Ansible, and test automation with Molecule.

**Before you start:** You can use SSH and a Linux shell ([Linux for DevOps](#linux)) and have seen Terraform ([Terraform](#terraform)). You can read YAML.

## Why it matters
**Before:** a developer SSHes into a new VPS and follows a wiki page: apt update, install Docker, make a folder, paste a config, restart a service. Step order matters, someone forgets the firewall rule, the second server differs slightly from the first ("snowflake" servers), and when the one person who knew the steps leaves, nobody can rebuild. A 2 a.m. rebuild after a disk failure takes hours and is a guess.

**After:** the setup lives in Git as playbooks. A new server is `ansible-playbook bootstrap.yml`; a release is `ansible-playbook deploy.yml`. Every run reports what was already correct (`ok`) and what it had to fix (`changed`). Reviews happen in pull requests, the history shows who changed what, and rebuilding takes minutes.

**Real-world example:** a small team runs a status-board app on one VPS. Terraform creates the VPS and outputs its IP. A `bootstrap.yml` playbook installs Docker, creates `/opt/statusboard`, and enables the service. A `deploy.yml` playbook copies `compose.yml`, syncs the code, writes the `.env`, and runs `docker compose up -d --build`. When the VPS is replaced, the whole stack is back with two commands.

## Diagram
```mermaid
flowchart LR
    Dev["Engineer or CI"] -->|git push| Repo["Git repo: playbooks, roles, inventory"]
    Repo --> CN["Control node: ansible-playbook"]
    TF["Terraform output: server IP"] --> Inv["Inventory: hosts and groups"]
    Inv --> CN
    Vault["Ansible Vault: secrets"] --> CN
    CN -->|SSH| M1["Managed node: web1"]
    CN -->|SSH| M2["Managed node: web2"]
    CN -->|SSH| M3["Managed node: db1"]
    M1 --> R["Report: ok changed failed"]
    M2 --> R
    M3 --> R
    R --> CN
```

## Core concepts
### Configuration management and idempotency
CM keeps many servers in the same declared state. The key property is **idempotency**: running the same automation once or ten times gives the same end result, and the tool only does the steps still needed. Analogy: a thermostat. You say "21 degrees"; it heats only if the room is colder. A shell script saying "append this line to a file" breaks that rule (the line is added every run); the Ansible `lineinfile` module checks first.

Tiny example: `state: present` on a package means "make sure it is installed". If it already is, the task reports `ok`, not `changed`.

Related ideas: **configuration drift** (servers slowly diverging because of hand edits), **snowflake servers** (unique, unrepeatable machines), and **convergence** (moving a system from wherever it is toward the desired state, as opposed to rebuilding from blank).

<!-- simple: Configuration management is a checklist that fixes only what is wrong. If the right software is already installed, the step does nothing. That safe repeatability is idempotency. -->
<!-- deep: CM keeps many servers in a declared state. Idempotent modules change only when needed, so a second run reports <code>changed=0</code>. Beware raw <code>command</code> and <code>shell</code> tasks, which are not idempotent unless guarded. -->

### Agentless push: control node and managed nodes
The **control node** is where Ansible is installed and your playbooks live (your Ubuntu laptop, or a CI runner). **Managed nodes** are the targets. Ansible pushes work over SSH (WinRM for Windows), runs a module, collects the JSON result and cleans up. Needs on the target: SSH access, Python 3, and a user who can `sudo` if you need admin tasks.

Compare agent-based tools (Puppet, Chef, Salt): an agent on each node pulls from a master. Agents work even when the control side is offline and give finer control, but they must be installed, updated, and listen on ports (bigger attack surface). Agentless is simpler and suits changing fleets. Ansible's weaknesses: Windows support is less mature, errors can be hard to read, and very large fleets (tens of thousands of hosts) need tuning of `forks` or a pull model.

<!-- simple: Ansible works from one control computer, reaching the others over SSH. Nothing needs installing on them except Python. -->
<!-- deep: The control node holds Ansible and your playbooks, the managed nodes are reached over SSH with keys and need Python. No agent runs on them, which keeps them simple. -->

### Inventory
The inventory lists targets and groups them. Group by role (`web`, `db`) and by environment (`prod`, `stage`). Never hard-code IPs inside playbooks.

```ini
[web]
web1 ansible_host=203.0.113.10
web2 ansible_host=203.0.113.11
[db]
db1  ansible_host=203.0.113.20
[prod:children]
web
db
```
The `:children` suffix makes `prod` a group of groups. Range patterns: `web[01:04]` means web01 to web04 (not `web01:04`). Built-in groups: `all` (everything) and `ungrouped`. The same inventory can be YAML. For cloud fleets, **dynamic inventory** plugins (for example `amazon.aws.aws_ec2`) discover hosts from the provider API so you do not edit files when you scale. Default location is `/etc/ansible/hosts`, but keeping an `inventory` file next to your playbooks (and pointing `ansible.cfg` at it) is better.

<!-- simple: The inventory is the address book of your servers, sorted into groups like web and db. -->
<!-- deep: INI or YAML files list hosts and groups (by role and environment). Never hard-code IPs in playbooks. Group variables attach settings to groups. -->

### Modules and ad hoc commands
A **module** is a small, packaged action: `apt`, `copy`, `service`, `user`, `template`, `file`, `git`, `docker_compose_v2`. Ansible ships thousands, organised in **collections** (`ansible.builtin`, `community.general`, `community.docker`). **Ad hoc** commands call one module from the CLI: `ansible web -m ansible.builtin.ping`. Rule of thumb: one or two throwaway tasks go ad hoc (reboot, check disk, restart a service); anything you will repeat belongs in a playbook. If you patch something ad hoc, also update the playbook, or state drifts.

Prefer purpose-built modules over `command`/`shell`: they are idempotent, portable and report change correctly. `ping` here is an SSH plus Python check, not ICMP.

<!-- simple: A module is a ready-made action, like 'install this package' or 'copy this file'. Ad hoc commands run one module on many hosts right now. -->
<!-- deep: Modules such as <code>apt</code>, <code>copy</code>, <code>service</code>, <code>user</code>, <code>template</code> and <code>file</code> declare a state. Ad hoc: <code>ansible all -m ping</code>. Prefer modules to shell commands. -->

### Playbooks, plays and tasks
A **playbook** is a YAML list of **plays**. A play maps hosts to tasks. A **task** is one module call with a name.

```yaml
- name: Web servers
  hosts: web          # which inventory group
  become: true        # sudo for the whole play
  tasks:
    - name: Install nginx
      ansible.builtin.apt:
        name: nginx
        state: present
```
Run order: load inventory, select hosts, gather facts, run tasks top to bottom on each host (in parallel across hosts, 5 at a time by default via `forks`), print a recap. Task colours: green `ok` (already correct), yellow `changed` (modified), red `failed`, cyan `skipped`. `become: true` is privilege escalation (sudo) and defaults to off, which is why `apt` fails with a permissions or dpkg lock error without it.

<!-- simple: A playbook is a script written as a list. Each play picks hosts and runs a list of named tasks on them in order. -->
<!-- deep: A playbook is a YAML list of plays. A play maps hosts to tasks and a task is one module call. Name every task so the output is readable. -->

### Variables, facts and precedence
Variables make playbooks reusable: `{{ app_port }}` is replaced at run time. Put values in `group_vars/<group>.yml` and `host_vars/<host>.yml` (data) and keep playbooks (code) generic, so one playbook serves dev, stage and prod. **Facts** are variables Ansible discovers about each host during the automatic "Gathering Facts" step: `ansible_distribution`, `ansible_os_family`, `ansible_default_ipv4.address`, `ansible_memtotal_mb`. Dump them with `ansible host -m ansible.builtin.setup`.

Precedence (simplified, low to high): role `defaults/` < inventory and group_vars < host_vars < play `vars` < `-e` extra vars on the CLI (always wins). Put sensible defaults in a role's `defaults/main.yml` so users can override them easily; put fixed internals in `vars/main.yml`. An undefined variable fails the task, so define it or give a default: `{{ port | default(8080) }}`.

<!-- simple: Variables are fill-in-the-blanks, and facts are information Ansible collects about each machine. When the same name is set twice, a stronger place wins. -->
<!-- deep: Use <code>{{ app_port }}</code> and put values in <code>group_vars/</code> and <code>host_vars/</code>. Facts such as <code>ansible_distribution</code> are gathered automatically. Precedence runs from role defaults (weakest) to extra vars (strongest). -->

### Conditionals, loops and register
`when` runs a task only if an expression is true; `loop` repeats a task; `register` saves a task result for later.

```yaml
- name: Install web packages
  ansible.builtin.apt:
    name: "{{ item }}"
    state: present
  loop: [nginx, curl, ufw]
  when: ansible_os_family == "Debian"
```
`when` takes raw Jinja without braces. Use `register` plus `when: result.changed` or `result.rc == 0` to react to outcomes, and `failed_when` / `changed_when` to tell Ansible what counts as failure or change for `command` tasks. Old filter syntax like `result|failed` was removed; use `result is failed`.

<!-- simple: When means only if, loop means for each, register means remember the result. -->
<!-- deep: <code>when</code> conditions on expressions, <code>loop</code> repeats a task over a list and <code>register</code> stores a result for later tasks. -->

### Templates (Jinja2)
A template is a config file with placeholders, rendered per host. Use the `template` module with a `.j2` file. It is the standard way to produce nginx, systemd or `.env` files from variables, with one source of truth for values.

```jinja
# templates/app.env.j2
APP_PORT={{ app_port }}
APP_ENV={{ env_name }}
SERVER_NAME={{ inventory_hostname }}
```
Templates support `{% if %}` and `{% for %}` blocks and filters such as `| upper`, `| default`, `| join`. Add `# Managed by Ansible` at the top so humans know not to hand-edit.

<!-- simple: A template is a form letter. Ansible fills in each server's own details and writes the finished file. -->
<!-- deep: Jinja2 <code>.j2</code> files with <code>{{ variable }}</code> are rendered by the <code>template</code> module, per host. They are the standard way to produce config files. -->

### Handlers
A **handler** is a task that runs only when another task reports `changed` and notifies it, and it runs once at the end of the play even if notified several times. Classic use: restart nginx after its config changed, and not otherwise. This is how idempotent automation avoids needless restarts.

```yaml
tasks:
  - name: Write nginx config
    ansible.builtin.template: { src: nginx.conf.j2, dest: /etc/nginx/nginx.conf }
    notify: Restart nginx
handlers:
  - name: Restart nginx
    ansible.builtin.service: { name: nginx, state: restarted }
```
Correction to a common mix-up: handlers are not error handlers. Error handling is `block` / `rescue` / `always`. If a play fails before the end, pending handlers are skipped unless you use `force_handlers: true` or `meta: flush_handlers`.

<!-- simple: A handler is a task that waits and runs only if something told it a change happened, once at the end. That is how you restart a service only when its config changed. -->
<!-- deep: Tasks <code>notify</code> a handler when they report changed, and the handler runs once at the end of the play even if notified many times. Use <code>meta: flush_handlers</code> to run earlier. -->

### Roles, collections and Galaxy
A **role** splits a big playbook (50 tasks becomes unmanageable) into a reusable unit with a fixed layout: `tasks/main.yml`, `handlers/main.yml`, `templates/`, `files/`, `defaults/main.yml`, `vars/main.yml`, `meta/main.yml` (metadata, dependencies, licence), `tests/`, `README.md`. Create a skeleton with `ansible-galaxy role init nginx`. A top-level `site.yml` then only names hosts and roles. Role task files can branch by OS (`apt.yml` for Debian, `dnf.yml` for Red Hat) using `when: ansible_os_family == "Debian"`.

**Ansible Galaxy** is the public hub for sharing roles and collections: `ansible-galaxy collection install community.docker`. Pin versions in a `requirements.yml` and read third-party roles before running them as root.

<!-- simple: A role is a tidy folder for one job, such as nginx. Collections and Galaxy are libraries of ready-made roles and modules. -->
<!-- deep: A role has a fixed layout (<code>tasks/main.yml</code>, <code>handlers</code>, <code>templates</code>, <code>defaults</code>). Install shared content from Galaxy with <code>ansible-galaxy</code> and pin versions. -->

### Ansible Vault and secrets
Vault encrypts variable files or single values with AES256 so secrets can live in Git safely. The file starts with `$ANSIBLE_VAULT;1.1;AES256`. You supply the password at run time (`--ask-vault-pass`) or via `--vault-password-file` (kept outside the repo, in CI as a secret). Name the encrypted file `vault.yml` and reference it from a plain vars file so searching for variable names still works.

Limits: Vault protects secrets at rest in the repo, not on the control node while a play runs. Use `no_log: true` on tasks that handle secrets so they are not printed in output and logs.

<!-- simple: Vault is a locked drawer for secrets, so passwords can sit in Git safely, encrypted. -->
<!-- deep: Ansible Vault encrypts files or single values with AES256. Encrypted files start with a header and are decrypted only at run time with a vault password. Never commit the vault password. -->

### Provisioning versus configuration management (Terraform plus Ansible)
Terraform answers "what should exist?" (VPS, network, DNS, firewall) by calling cloud APIs and keeping state. Ansible answers "how should it be set up inside?" (packages, files, services) over SSH. Terraform's output (the IP) becomes Ansible's input (the inventory). Each can technically do a bit of the other's job, like booking a ticket by phone or app, but use the specialist. Related tooling: Terraform is declarative and agentless; Ansible is agentless and can be written declaratively or imperatively; Puppet is declarative with an agent; Chef is imperative with an agent. Combining Vagrant (create local VMs) with Ansible (configure them) is a classic local-lab pattern.

Mutable versus immutable: Ansible usually manages **mutable**, long-lived servers (update in place). **Immutable** infrastructure replaces servers with fresh images instead (Packer plus Terraform, or containers). Stateless apps suit immutable; a patched database server is often mutable because rebuilding is risky. Ansible also fits inside immutable flows: it can build the image.

<!-- simple: Terraform builds the house, Ansible furnishes it. Terraform decides what exists, and Ansible configures what runs on it. -->
<!-- deep: Terraform provisions infrastructure through cloud APIs and keeps state. Ansible configures operating systems and applications. Hand off with <code>terraform output</code> into an inventory. -->

### Push versus pull, and testing your automation
**Push** (`ansible-playbook`) is instant and explicit but hosts you forget will drift. **Pull** (`ansible-pull`, run from cron on each node, fetching playbooks from Git) keeps a fleet converging by itself; add a `--sleep` so restarts are spread out. Use push for deploys and pull for baseline config on fleets.

Test infrastructure code like code: `--syntax-check`, `--check --diff` (dry run showing file diffs), `ansible-lint`, Molecule (spins up containers or VMs, applies a role, runs it twice and checks idempotence), and a canary run on one host (`--limit web1`) before the rest. Dry run cannot simulate everything: a task that needs a package not yet installed may fail in `--check` mode, which is expected.

<!-- simple: Push means you send changes now. Pull means each server checks in on a schedule. Test automation like code, before it touches real servers. -->
<!-- deep: <code>ansible-playbook</code> is push, <code>ansible-pull</code> fetches from Git on a timer and self-heals. Molecule tests roles in throwaway containers and checks idempotence by running twice. -->

## Commands and examples
### Install Ansible on Ubuntu
The distro package is fine for learning; use pipx for the newest version.
```bash
sudo apt update && sudo apt install -y ansible     # distro package, simplest
# newest ansible-core in an isolated environment instead:
sudo apt install -y pipx && pipx ensurepath
pipx install --include-deps ansible                # full ansible package
ansible --version                                  # shows version, config file, python
pip install ansible-lint 2>/dev/null || pipx install ansible-lint   # linter used later
```

**Predict first.** When would you use pipx instead of apt? <details><summary>Check your prediction</summary>When you want the newest version, since the distro package can lag. Not run here: it needs root and network access.</details>

**Trace it.**
1. Update apt.
2. Install the package.
3. Check the version.
4. Or use pipx.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible ___
```
<details><summary>Check the blanks</summary><code>--version</code></details>

### Set up passwordless SSH to a target
Ansible needs key-based SSH. Use a dedicated key and never share the private half.
```bash
ssh-keygen -t ed25519 -f ~/.ssh/ansible_lab -C "ansible-lab"   # creates private and .pub key
ssh-copy-id -i ~/.ssh/ansible_lab.pub ubuntu@203.0.113.10       # installs public key in authorized_keys
ssh -i ~/.ssh/ansible_lab ubuntu@203.0.113.10 'echo ok'         # test plain SSH before Ansible
# if ssh-copy-id fails, paste the .pub line into ~/.ssh/authorized_keys on the target (chmod 600)
```

**Predict first.** Why use a dedicated key for Ansible? <details><summary>Check your prediction</summary>If it is compromised, only Ansible access is affected, and the private half is never shared. Not run here: needs a target host.</details>

**Trace it.**
1. Generate an ed25519 key.
2. Copy the public key.
3. Test SSH.
4. Never share the private key.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ssh-copy-___ -i ~/.ssh/ansible_key.pub user@host
```
<details><summary>Check the blanks</summary><code>id</code></details>

### Project layout and ansible.cfg
Commit `ansible.cfg` with the project so everyone runs with the same defaults.
```ini
# ansible.cfg  (inventory = no -i needed; stdout_callback yaml = readable output; interpreter_python finds Python on the target)
[defaults]
inventory = inventory.ini
remote_user = ubuntu
private_key_file = ~/.ssh/ansible_lab
retry_files_enabled = False
stdout_callback = yaml
interpreter_python = auto_silent
# host_key_checking = False          ; course shortcut only, see Security notes
[privilege_escalation]
become = False
```
Config precedence: `ANSIBLE_CONFIG` env var, then `./ansible.cfg`, then `~/.ansible.cfg`, then `/etc/ansible/ansible.cfg`. Ansible ignores a `./ansible.cfg` in a world-writable directory (for example WSL `/mnt` paths) for safety: set `export ANSIBLE_CONFIG=$PWD/ansible.cfg`.

**Predict first.** Why commit ansible.cfg with the project? <details><summary>Check your prediction</summary>So everyone runs with the same defaults, such as the inventory path. Not run here: just configuration.</details>

**Trace it.**
1. Set the inventory path.
2. Set the remote user.
3. Set host key checking deliberately.
4. Commit it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
[defaults]
inventory = ___
```
<details><summary>Check the blanks</summary><code>inventory.ini</code></details>

### INI and YAML inventory
Same hosts in both formats; groups of groups; per-group variables.
```ini
# inventory.ini
[web]
web1 ansible_host=203.0.113.10
web2 ansible_host=203.0.113.11
[db]
db1 ansible_host=203.0.113.20
[prod:children]
web
db
[prod:vars]
ansible_user=ubuntu
env_name=prod
```
```yaml
# inventory.yml  (equivalent)
all:
  children:
    prod:
      children:
        web:
          hosts:
            web1: { ansible_host: 203.0.113.10 }
            web2: { ansible_host: 203.0.113.11 }
        db:
          hosts:
            db1: { ansible_host: 203.0.113.20 }
      vars:
        ansible_user: ubuntu
        env_name: prod
```
```bash
ansible-inventory -i inventory.ini --graph      # tree of groups and hosts
ansible-inventory -i inventory.ini --host web1  # all variables for one host
```

**Predict first.** What does a group of groups let you do? <details><summary>Check your prediction</summary>Target several groups at once, for example all production servers. Not run here: just inventory text.</details>

**Trace it.**
1. List hosts in groups.
2. Create a parent group.
3. Set group variables.
4. Verify with ansible-inventory.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
[prod:children]
___
db
```
<details><summary>Check the blanks</summary><code>web</code></details>

### Ad hoc commands
Quick one-off checks and fixes across hosts. `-m` module, `-a` arguments, `-b` become, `-i` inventory.
```bash
ansible all -m ansible.builtin.ping                              # SSH plus Python check, expect "pong"
ansible web -a "uptime"                                          # default module is command
ansible web -m ansible.builtin.shell -a "df -h / | tail -1"      # shell needed for pipes
ansible web -b -m ansible.builtin.apt -a "name=htop state=present update_cache=yes"
ansible db  -b -m ansible.builtin.service -a "name=cron state=restarted"
ansible web -m ansible.builtin.copy -a "src=./motd dest=/etc/motd owner=root mode=0644" -b
ansible all -m ansible.builtin.setup -a "filter=ansible_distribution*"   # show some facts
ansible-doc ansible.builtin.apt                                  # offline module docs
ansible web -b -a "reboot" -f 1                                  # -f 1 = one host at a time
```

**Predict first.** What do <code>-m</code>, <code>-a</code> and <code>-b</code> mean? <details><summary>Check your prediction</summary>Module, module arguments and become (sudo). Not run here: needs hosts.</details>

**Trace it.**
1. Ping all.
2. Run a command.
3. Install with become.
4. Check results.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible all -m ping
ansible web -b -m apt -a "name=nginx state=___"
```
<details><summary>Check the blanks</summary><code>present</code></details>

### A first playbook: install and start nginx
The smallest useful playbook. Run it twice: the second run should show `changed=0`.
```yaml
# first.yml
- name: Install and start nginx
  hosts: web
  become: true                                   # apt needs root
  tasks:
    - name: Install nginx
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: true
        cache_valid_time: 3600                   # skip apt update if run within the hour
    - name: Ensure nginx is running and enabled at boot
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: true
```
```bash
ansible-playbook first.yml            # real run
ansible-playbook first.yml            # second run: ok everywhere, changed=0 means idempotent
curl -I http://203.0.113.10           # expect HTTP/1.1 200 OK
```

**Predict first.** What should the second run report? <details><summary>Check your prediction</summary><code>changed=0</code>, because nothing needs changing. Not run here: needs a target host.</details>

**Trace it.**
1. Install nginx.
2. Start and enable it.
3. Run again.
4. Expect changed=0.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: Install nginx
  ansible.builtin.apt:
    name: nginx
    state: ___
```
<details><summary>Check the blanks</summary><code>present</code></details>

### Variables, group_vars and facts
Keep data out of tasks. One playbook, different values per group.
```yaml
# group_vars/web.yml
app_port: 8080
packages: [nginx, curl, ufw]
# host_vars/web2.yml
app_port: 9090                         # overrides the group value for web2 only
```
```yaml
# vars-demo.yml
- hosts: web
  tasks:
    - name: Show a fact and a variable
      ansible.builtin.debug:
        msg: "{{ inventory_hostname }} runs {{ ansible_distribution }} {{ ansible_distribution_version }}, port {{ app_port }}"
```
```bash
ansible-playbook vars-demo.yml -e app_port=7777   # -e beats every other source
```

**Predict first.** Where do per-group settings live? <details><summary>Check your prediction</summary>In <code>group_vars/&lt;group&gt;.yml</code>, so one playbook gives different values per group. Not run here: just files.</details>

**Trace it.**
1. Write group_vars.
2. Reference variables.
3. Use facts.
4. Override with extra vars.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
app_port: ___
```
<details><summary>Check the blanks</summary><code>8080</code></details>

### Loops, conditions and register
Common patterns for packages, users and reacting to command output.
```yaml
- hosts: all
  become: true
  tasks:
    - name: Create deploy users
      ansible.builtin.user:
        name: "{{ item.name }}"
        groups: "{{ item.groups }}"
        shell: /bin/bash
      loop:
        - { name: deploy, groups: sudo }
        - { name: backup, groups: "" }
    - name: Check if app is installed
      ansible.builtin.stat:
        path: /opt/statusboard/compose.yml
      register: app_file                          # save result
    - name: Only first-time setup
      ansible.builtin.debug:
        msg: "fresh server"
      when: not app_file.stat.exists              # note .stat.exists
    - name: Check disk with a command
      ansible.builtin.command: df --output=pcent /
      register: disk
      changed_when: false                         # read-only command is never a change
```

**Predict first.** What does <code>register</code> store? <details><summary>Check your prediction</summary>The result of a task, which a later task can test with <code>when</code>. Not run here: needs hosts.</details>

**Trace it.**
1. Run a command.
2. Register the result.
3. Check the result.
4. Act conditionally.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
register: ___
when: result.rc != 0
```
<details><summary>Check the blanks</summary><code>result</code></details>

### Templates and handlers together
Render a config from variables and restart the service only when the file really changed.
```yaml
# playbooks/web.yml
- hosts: web
  become: true
  vars: { server_name: example.test, app_port: 8080 }
  tasks:
    - name: Install nginx
      ansible.builtin.apt: { name: nginx, state: present }
    - name: Render site config
      ansible.builtin.template:
        src: site.conf.j2
        dest: /etc/nginx/sites-available/app.conf
        owner: root
        mode: "0644"
        validate: "nginx -t -c /etc/nginx/nginx.conf"   # optional safety; see note
      notify: Reload nginx
    - name: Enable the site
      ansible.builtin.file:
        src: /etc/nginx/sites-available/app.conf
        dest: /etc/nginx/sites-enabled/app.conf
        state: link
      notify: Reload nginx
  handlers:
    - name: Reload nginx
      ansible.builtin.service: { name: nginx, state: reloaded }
```
```jinja
# templates/site.conf.j2
# Managed by Ansible - do not edit by hand
server {
    listen 80;
    server_name {{ server_name }};
    location / { proxy_pass http://127.0.0.1:{{ app_port }}; }
}
```
Note: `validate` runs the command on a temp copy and the `%s` placeholder is required for tools that take a file path; for nginx it is often simpler to add a separate `command: nginx -t` task with `changed_when: false`.

**Predict first.** When does the restart handler run? <details><summary>Check your prediction</summary>Only if the template task reports changed, once at the end of the play. Not run here: needs hosts.</details>

**Trace it.**
1. Render the template.
2. Notify the handler.
3. Handler runs if changed.
4. No change means no restart.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
notify: ___
```
<details><summary>Check the blanks</summary><code>Restart nginx</code> (the handler name)</details>

### Create and use a role
Roles make logic reusable. Scaffold, fill in, call from a site playbook.
```bash
mkdir -p roles && ansible-galaxy role init roles/webserver   # creates tasks, handlers, templates, defaults, meta...
tree roles/webserver -L 2                                    # inspect the layout
```
```yaml
# roles/webserver/defaults/main.yml
web_port: 80
# roles/webserver/tasks/main.yml
- name: Install nginx
  ansible.builtin.apt: { name: nginx, state: present, update_cache: true }
- name: Deploy index page
  ansible.builtin.template: { src: index.html.j2, dest: /var/www/html/index.html, mode: "0644" }
# roles/webserver/handlers/main.yml  (only needed if you notify)
- name: Restart nginx
  ansible.builtin.service: { name: nginx, state: restarted }
```
```yaml
# site.yml
- hosts: web
  become: true
  roles:
    - role: webserver
      vars: { web_port: 8080 }      # override a default
```

**Predict first.** What does <code>ansible-galaxy role init</code> create? <details><summary>Check your prediction</summary>The standard role folder layout with tasks, handlers, templates and defaults. Not run here: shows commands only.</details>

**Trace it.**
1. Scaffold.
2. Fill tasks.
3. Call from site.yml.
4. Run.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible-galaxy role ___ roles/nginx
```
<details><summary>Check the blanks</summary><code>init</code></details>

### Secrets with Ansible Vault
Encrypt secret variables and decrypt them only at run time.
```bash
ansible-vault create group_vars/prod/vault.yml     # opens editor; writes encrypted file
# inside, plain YAML such as:  vault_db_password: "s3cr3t"
ansible-vault view group_vars/prod/vault.yml --ask-vault-pass
ansible-vault encrypt_string 's3cr3t' --name 'vault_db_password'   # single inline value
ansible-vault rekey group_vars/prod/vault.yml      # change the password
echo "$VAULT_PASS" > ~/.vault_pass && chmod 600 ~/.vault_pass       # kept OUTSIDE the repo
ansible-playbook site.yml --vault-password-file ~/.vault_pass
echo ".vault_pass" >> .gitignore
```
```yaml
# group_vars/prod/vars.yml  (plain, searchable)
db_password: "{{ vault_db_password }}"
# use it with no_log so it never prints:
# - ansible.builtin.template: { src: app.env.j2, dest: /opt/app/.env, mode: "0600" }
#   no_log: true
```

**Predict first.** Where does the vault password come from at run time? <details><summary>Check your prediction</summary>A prompt or a password file kept out of Git. Not run here: needs a vault file.</details>

**Trace it.**
1. Create the encrypted file.
2. Reference its variables.
3. Run with the password.
4. Never commit the password.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible-playbook site.yml --ask-vault-___
```
<details><summary>Check the blanks</summary><code>pass</code></details>

### Dry run, diff, limit and tags
Safe-change workflow: check first, canary on one host, then roll out.
```bash
ansible-playbook site.yml --syntax-check          # YAML and playbook structure only
ansible-lint site.yml                             # style and bad-practice check
ansible-playbook site.yml --check --diff          # predict changes and show file diffs
ansible-playbook site.yml --list-hosts            # which hosts would be hit
ansible-playbook site.yml --limit web1            # canary: one host first
ansible-playbook site.yml --limit web1 --tags nginx   # only tasks tagged nginx
ansible-playbook site.yml --start-at-task "Render site config"
ansible-playbook site.yml -K                      # -K asks the sudo password; -k asks the SSH password
ansible-playbook site.yml -vvv                    # verbose: SSH details, Python discovery, module JSON
```

**Predict first.** Which options make a run safe before real changes? <details><summary>Check your prediction</summary><code>--check --diff</code>, then <code>--limit</code> to one canary host. Not run here: needs hosts.</details>

**Trace it.**
1. Syntax check.
2. Dry run with diff.
3. Limit to one host.
4. Roll out to all.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible-playbook site.yml --___ --diff
```
<details><summary>Check the blanks</summary><code>check</code></details>

### Rolling updates with serial and error handling
Update a few hosts at a time and stop if too many fail. Use `block/rescue` for real error handling.
```yaml
- hosts: web
  become: true
  serial: 1                    # one host at a time (or "25%")
  max_fail_percentage: 0       # stop the rollout on first failure
  tasks:
    - name: Deploy with rollback on failure
      block:
        - name: Pull new image
          ansible.builtin.command: docker compose -f /opt/app/compose.yml pull
          changed_when: true
        - name: Restart
          ansible.builtin.command: docker compose -f /opt/app/compose.yml up -d
          changed_when: true
        - name: Health check
          ansible.builtin.uri:
            url: http://127.0.0.1:8080/health
            status_code: 200
          retries: 5
          delay: 3
          register: health
          until: health.status == 200
      rescue:
        - name: Report failure
          ansible.builtin.debug: { msg: "Deploy failed on {{ inventory_hostname }}" }
        - name: Fail the host so serial stops the rollout
          ansible.builtin.fail: { msg: "rolled back" }
```

**Predict first.** What does <code>serial</code> control? <details><summary>Check your prediction</summary>How many hosts are updated at a time, so a bad change affects a few first. Not run here: needs hosts.</details>

**Trace it.**
1. Set serial.
2. Set max_fail_percentage.
3. Use block and rescue.
4. Roll back on failure.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
serial: ___
```
<details><summary>Check the blanks</summary><code>2</code> (hosts per batch)</details>

### Harden SSH safely
A standard baseline. Validate the file before reloading so a typo cannot lock you out. Keep a second SSH session open while testing.
```yaml
- hosts: all
  become: true
  tasks:
    - name: Harden sshd
      ansible.builtin.lineinfile:
        path: /etc/ssh/sshd_config
        regexp: "{{ item.re }}"
        line: "{{ item.line }}"
        validate: "/usr/sbin/sshd -t -f %s"       # reject a broken config
      loop:
        - { re: '^#?PasswordAuthentication', line: 'PasswordAuthentication no' }
        - { re: '^#?PermitRootLogin',        line: 'PermitRootLogin no' }
      notify: Reload ssh
    - name: Firewall - allow SSH then enable
      community.general.ufw: { rule: allow, port: "22", proto: tcp }
    - name: Firewall - enable default deny
      community.general.ufw: { state: enabled, policy: deny }
  handlers:
    - name: Reload ssh
      ansible.builtin.service: { name: ssh, state: reloaded }    # service is "ssh" on Ubuntu
```

**Predict first.** Why validate sshd config before reloading? <details><summary>Check your prediction</summary>A typo could lock you out, so check it with <code>sshd -t</code> first and keep a second session open. Not run here: it changes a real server.</details>

**Trace it.**
1. Edit the config.
2. Validate.
3. Reload only if valid.
4. Test from a second session.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
validate: /usr/sbin/sshd -t -f ___
```
<details><summary>Check the blanks</summary><code>%s</code></details>

### Bootstrap a server with Docker
Run once on a fresh Ubuntu server: base packages, Docker repo and engine, service enabled, app directory.
```yaml
# bootstrap.yml
- name: Prepare server
  hosts: prod
  become: true
  tasks:
    - name: Base packages
      ansible.builtin.apt:
        name: [ca-certificates, curl, gnupg, rsync]
        state: present
        update_cache: true
    - name: Docker apt key
      ansible.builtin.get_url:
        url: https://download.docker.com/linux/ubuntu/gpg
        dest: /etc/apt/keyrings/docker.asc
        mode: "0644"
    - name: Docker apt repository
      ansible.builtin.apt_repository:
        repo: >-
          deb [arch={{ 'arm64' if ansible_architecture == 'aarch64' else 'amd64' }}
          signed-by=/etc/apt/keyrings/docker.asc]
          https://download.docker.com/linux/ubuntu {{ ansible_distribution_release }} stable
        state: present
    - name: Install Docker engine and compose plugin
      ansible.builtin.apt:
        name: [docker-ce, docker-ce-cli, containerd.io, docker-buildx-plugin, docker-compose-plugin]
        state: present
        update_cache: true
    - name: Docker running at boot
      ansible.builtin.service: { name: docker, state: started, enabled: true }
    - name: App directory
      ansible.builtin.file: { path: /opt/statusboard, state: directory, mode: "0755" }
```
(If the keyrings folder is missing on an old image, add a `file` task for `/etc/apt/keyrings` with `state: directory`.)

**Predict first.** What does the bootstrap play do once? <details><summary>Check your prediction</summary>Installs base packages, the Docker repository and engine, enables the service and creates the app directory. Not run here: needs a fresh server.</details>

**Trace it.**
1. Update packages.
2. Add the Docker repo.
3. Install Docker.
4. Enable the service.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: Enable Docker
  ansible.builtin.service:
    name: docker
    state: ___
```
<details><summary>Check the blanks</summary><code>started</code></details>

### Deploy an app with Compose
Run on every release: copy files, write the env file from vault values, bring the stack up.
```yaml
# deploy.yml
- name: Deploy statusboard
  hosts: prod
  become: true
  tasks:
    - name: Copy compose file
      ansible.builtin.copy: { src: files/compose.yml, dest: /opt/statusboard/compose.yml, mode: "0644" }
    - name: Sync app source
      ansible.posix.synchronize:                # needs rsync on both sides
        src: ../app/
        dest: /opt/statusboard/app/
        delete: true
        rsync_opts: ["--exclude=node_modules", "--exclude=dist", "--exclude=.git"]
    - name: Write env file
      ansible.builtin.template: { src: app.env.j2, dest: /opt/statusboard/.env, mode: "0600" }
      no_log: true
    - name: Start or update the stack
      community.docker.docker_compose_v2:
        project_src: /opt/statusboard
        build: always
        state: present
    - name: Show running containers
      ansible.builtin.command: docker compose -f /opt/statusboard/compose.yml ps
      register: ps
      changed_when: false
    - ansible.builtin.debug: { var: ps.stdout_lines }
```
```bash
ansible-galaxy collection install community.docker ansible.posix community.general
# fallback without the collection: command: docker compose up -d --build   (always reports changed)
```
Gotcha: file names must match exactly. A playbook that references `compose.yaml` fails if the file is `compose.yml`.

**Predict first.** Where do the secret values in the env file come from? <details><summary>Check your prediction</summary>From Vault variables, written by a template at deploy time. Not run here: needs a server.</details>

**Trace it.**
1. Copy the compose file.
2. Write the env file from vault values.
3. Bring the stack up.
4. Check health.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
community.docker.docker_compose_v2:
  project_src: /opt/app
  state: ___
```
<details><summary>Check the blanks</summary><code>present</code></details>

### Terraform output to Ansible inventory
Hand off the IP Terraform created without copy-pasting.
```bash
IP=$(terraform -chdir=infra output -raw vps_ip)            # read the Terraform output
cat > inventory.ini <<INV
[prod]
statusboard ansible_host=$IP ansible_user=ubuntu
INV
ansible prod -m ansible.builtin.ping                        # confirm reachable
ansible-playbook bootstrap.yml deploy.yml                   # run both in order
```

**Predict first.** Why read the IP from Terraform instead of typing it? <details><summary>Check your prediction</summary>No copy-paste mistakes, and the inventory always matches what was created. Not run here: needs applied Terraform.</details>

**Trace it.**
1. Read the output.
2. Write an inventory.
3. Run the playbook.
4. Check the host.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
IP=$(terraform -chdir=infra output -___ vps_ip)
```
<details><summary>Check the blanks</summary><code>raw</code></details>

### Pull mode with ansible-pull
Each node fetches playbooks from Git and applies them on a schedule. Good for a self-healing baseline.
```bash
# on the managed node (as root)
apt install -y git ansible
ansible-pull -U https://github.com/YOUR-USER/ansible-baseline.git local.yml -i localhost, --only-if-changed
# cron: every 15 minutes, with a random sleep so a fleet does not restart at once
echo '*/15 * * * * root ansible-pull -U https://github.com/YOUR-USER/ansible-baseline.git local.yml -i localhost, --sleep 60 >> /var/log/ansible-pull.log 2>&1' > /etc/cron.d/ansible-pull
```
`local.yml` should start with `hosts: localhost` and `connection: local`.

**Predict first.** Who runs the playbook in pull mode? <details><summary>Check your prediction</summary>Each node, on a schedule, fetching from Git. Good for a self-healing baseline. Not run here: needs a node.</details>

**Trace it.**
1. Install ansible on the node.
2. Add a cron entry.
3. Pull from Git.
4. Apply locally.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible-___ -U https://github.com/org/repo.git local.yml
```
<details><summary>Check the blanks</summary><code>pull</code></details>

### Test a role with Molecule
Molecule applies a role in a throwaway container, runs it twice and checks nothing changes the second time.
```bash
pipx install molecule --include-deps
pipx inject molecule molecule-plugins[docker] ansible-lint   # docker driver; ansible-lint to lint
cd roles/webserver
molecule init scenario default --driver-name docker          # scaffolds molecule/default
molecule test                                                # create, converge, idempotence, verify, destroy
```

**Predict first.** What does Molecule check on the second run? <details><summary>Check your prediction</summary>That nothing changes, proving idempotence. Not run here: needs Docker and Molecule.</details>

**Trace it.**
1. Create a container.
2. Converge the role.
3. Run again.
4. Verify.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
molecule ___
```
<details><summary>Check the blanks</summary><code>test</code></details>

## Try it
### Lab 1: Your first playbook on localhost
Goal: run a real idempotent playbook against your own machine with zero setup risk.
1. Make a folder: `mkdir -p ~/ansible-lab && cd ~/ansible-lab`.
2. Install Ansible (`sudo apt install -y ansible`) and check `ansible --version`.
3. Create `inventory.ini` containing `localhost ansible_connection=local`.
4. Create `local.yml`: one play with `hosts: localhost`, `become: true`, tasks that install `tree` and `htop` with `ansible.builtin.apt` (`state: present`) and create a folder `/opt/lab` with `ansible.builtin.file`.
5. Run `ansible-playbook -i inventory.ini local.yml -K` and enter your sudo password.
6. Run the exact same command again and compare the recap.

**Verify:** `ansible-playbook -i inventory.ini local.yml -K` second run ends with a recap like `localhost : ok=4 changed=0 unreachable=0 failed=0`, and `ls -ld /opt/lab` shows the directory exists. `changed=0` proves idempotency.

### Lab 2: Inventory, ad hoc, and a managed node over real SSH
Goal: manage a separate "server" (a Docker container with SSH) from the control node using keys, groups and ad hoc commands.
1. Create the key: `ssh-keygen -t ed25519 -f ~/.ssh/ansible_lab -N ""`.
2. Create a `Dockerfile`: `FROM ubuntu:24.04`, then `RUN apt-get update && apt-get install -y openssh-server python3 sudo && mkdir -p /run/sshd && useradd -m -s /bin/bash ubuntu && echo "ubuntu ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/ubuntu && mkdir -m 700 /home/ubuntu/.ssh`, then `COPY ansible_lab.pub /home/ubuntu/.ssh/authorized_keys`, then `RUN chown -R ubuntu:ubuntu /home/ubuntu/.ssh && chmod 600 /home/ubuntu/.ssh/authorized_keys`, and `CMD ["/usr/sbin/sshd","-D"]`. Copy `~/.ssh/ansible_lab.pub` next to it first.
3. Build and run two nodes: `docker build -t ansible-node .` then `docker run -d --name node1 -p 2201:22 ansible-node` and `docker run -d --name node2 -p 2202:22 ansible-node`.
4. Write `inventory.ini` with a `[web]` group: `node1 ansible_host=127.0.0.1 ansible_port=2201` and `node2 ansible_host=127.0.0.1 ansible_port=2202`, and a `[web:vars]` section with `ansible_user=ubuntu`, `ansible_ssh_private_key_file=~/.ssh/ansible_lab`, and `ansible_ssh_common_args='-o StrictHostKeyChecking=accept-new'`.
5. Run `ansible web -i inventory.ini -m ansible.builtin.ping`.
6. Run ad hoc: `ansible web -i inventory.ini -a "uname -a"` and `ansible web -i inventory.ini -b -m ansible.builtin.apt -a "name=nginx state=present update_cache=yes"`.
7. Run `ansible-inventory -i inventory.ini --graph` to see the group tree, then repeat the apt ad hoc command and note it reports `SUCCESS` without `CHANGED` the second time.

**Verify:** `ansible web -i inventory.ini -m ansible.builtin.ping` prints `"ping": "pong"` for both `node1` and `node2` with `SUCCESS`; `ansible web -i inventory.ini -a "nginx -v"` prints `nginx version:` from both after step 6. (Containers have no systemd, so do not expect `service` tasks to start daemons; this lab practises connectivity and package modules. Remove with `docker rm -f node1 node2`.)

### Lab 3: A role with template, handler and vault
Goal: build a reusable `webserver` role that renders a page from variables, restarts only on change, and keeps a secret encrypted.
1. In the Lab 2 folder run `mkdir -p roles && ansible-galaxy role init roles/webserver`.
2. In `roles/webserver/defaults/main.yml` set `site_title: "Hello from Ansible"`.
3. In `roles/webserver/templates/index.html.j2` write `<h1>{{ site_title }}</h1><p>host: {{ inventory_hostname }}</p><p>env: {{ env_name }}</p>`.
4. In `tasks/main.yml` install nginx, template the page to `/var/www/html/index.html` with `notify: Reload nginx`; in `handlers/main.yml` define `Reload nginx` that runs `ansible.builtin.command: nginx -s reload` (container-friendly; on real VMs use the `service` module with `state: reloaded`).
5. Create `group_vars/web/vars.yml` with `env_name: dev` and `api_key: "{{ vault_api_key }}"`, then `ansible-vault create group_vars/web/vault.yml` containing `vault_api_key: "demo-123"`.
6. Create `site.yml` using the role, and a task that writes `/etc/app.key` from `api_key` with `mode: "0600"` and `no_log: true`.
7. Run `ansible-playbook -i inventory.ini site.yml --ask-vault-pass --check --diff`, then without `--check`, then once more.
8. Change `site_title` with `-e site_title="Version 2"` and run again.

**Verify:** `head -1 group_vars/web/vault.yml` prints `$ANSIBLE_VAULT;1.1;AES256`. The second real run shows `changed=0`. After step 8 only the template task changes (`changed=1` per host), and `ansible web -i inventory.ini -a "curl -s localhost"` (run after starting nginx with `ansible web -b -a nginx`) prints `<h1>Version 2</h1>`. Also run `ansible-lint site.yml` and fix what it reports.

### Lab 4: Project capstone - the status-board app, bootstrap to deploy
Goal: take one app through the pipeline: Terraform or a VM creates the server, Ansible bootstraps and deploys it, a check proves it is live. Connects to your running project idea (the web app plus API you have been building through the course).
1. Get a target Ubuntu 24.04 server. Free and local: a VirtualBox or Multipass VM on your 16 GB laptop (`multipass launch 24.04 --name sb --memory 2G`, then add your public key to `~ubuntu/.ssh/authorized_keys`). Cloud VPS is optional and costs money: delete it when done.
2. Lay out the repo: `ops/ansible/{ansible.cfg,inventory.ini,bootstrap.yml,deploy.yml,files/compose.yml,templates/app.env.j2,group_vars/prod/{vars.yml,vault.yml}}` and your app under `app/`.
3. Put the VM IP in `inventory.ini` under `[prod]` (use `terraform output -raw` if you used Terraform).
4. Write `bootstrap.yml` (Docker install, service enabled, `/opt/statusboard`) and `deploy.yml` (copy compose file, sync app excluding `node_modules` and `dist`, template `.env` with `no_log`, `docker_compose_v2` up with build) using the examples above. Put DB password and any API token in `vault.yml`.
5. Add a final `ansible.builtin.uri` task in `deploy.yml` that requests `http://{{ ansible_host }}:<port>/health` with `retries: 10`, `delay: 3`, `until`.
6. Run `ansible-lint`, then `ansible-playbook bootstrap.yml deploy.yml --ask-vault-pass --check --diff` (expect some check-mode failures on Docker tasks, that is normal on a blank host), then the real run, then the real run again.
7. Add a `.github/workflows/deploy.yml` job later that stores the vault password and SSH key as GitHub secrets and runs `ansible-playbook deploy.yml --vault-password-file` (hint: write the secret to a temp file with mode 600 and delete it at the end).

**Verify:** `curl -s http://<VM-IP>:<port>/health` returns your app's health response (for example `{"status":"ok"}`), `ansible prod -b -a "docker compose -f /opt/statusboard/compose.yml ps"` shows the containers `running`, and a second `ansible-playbook deploy.yml` finishes with `failed=0` and only the build/up task possibly `changed`.

## Common mistakes
- **`UNREACHABLE ... Permission denied (publickey)`** — the target has no authorized key for the user or the wrong `ansible_user`/key path → test plain `ssh -i key user@ip` first, fix `authorized_keys` (mode 600, `.ssh` mode 700), set `ansible_user` and `ansible_ssh_private_key_file`.
- **`apt` fails with a permission error or "unable to acquire dpkg lock"** — task is not running as root, or `unattended-upgrades` holds the lock → add `become: true`; on fresh cloud images wait or retry with `retries`/`until`.
- **Playbook reports `changed` on every run** — using `command`/`shell` (always changed) or a template with a timestamp → use a real module, add `creates:`, or set `changed_when: false` for read-only commands; remove volatile content from templates.
- **Service restarts on every run** — restart done as a normal task instead of a handler → use `notify` plus a handler (or `state: reloaded` in a handler) so it only fires on a real config change.
- **`'xyz' is undefined`** — variable not defined for that host or group, or a typo → set it in `group_vars`, `defaults/main.yml` or `-e`; use `| default(...)`; inspect with `ansible-inventory --host name` and the `debug` module.
- **YAML parse error such as "mapping values are not allowed here"** — a colon inside an unquoted string, tabs instead of spaces, or a value starting with `{{` unquoted → use spaces only, quote strings (`"{{ var }}"` must start with a quote), run `--syntax-check`.
- **Wrong file name, "Could not find or access ... compose.yaml"** — playbook and file names differ by one letter (yml versus yaml) → match exactly; use paths relative to the playbook or role `files/`.
- **`synchronize` hangs or copies gigabytes** — syncing `node_modules` or build output, or rsync missing on one side → use `rsync_opts` excludes, install `rsync` in bootstrap, use `ansible.posix.synchronize`.
- **Lost SSH access after a hardening play** — disabled password login before a key worked, or an invalid `sshd_config` → keep a second session open, use `validate: "/usr/sbin/sshd -t -f %s"`, test the key login first, and do the change in a canary host.
- **Check mode fails at a service or Docker task** — dry run cannot predict tasks that depend on a package a previous task would install → expected on blank hosts; verify with a real run on a test machine or use `check_mode: false` on read-only probes.
- **`when: result|failed` or `include:` not working** — old syntax from 2015 to 2017 books is removed → use `result is failed`, `ansible.builtin.include_tasks` / `import_tasks`, `become` instead of `sudo`.
- **Secrets visible in output or Git** — plaintext passwords in `defaults/main.yml`, `vars` or `-e` on a shared CI log → move to Vault, add `no_log: true`, never commit `.vault_pass`, rotate any secret that was committed.
- **Ansible ignores `ansible.cfg`** — the folder is world-writable (WSL `/mnt/c`) or you ran from another directory → keep the project in your Linux home directory or set `ANSIBLE_CONFIG`; check the "config file" line of `ansible --version`.
- **A shell task works by hand but fails in Ansible** — different environment, PATH or quoting, or pipes with `command` (no shell) → use `ansible.builtin.shell` when you need pipes, quote carefully, or better, use a module.
- **Third-party role breaks the server** — an unpinned Galaxy role changed upstream → pin versions in `requirements.yml`, read the role before running it with `become`, test in a VM first.
- **Version drift between laptop and CI** — different ansible-core or collection versions behave differently → pin with `pipx install ansible==X.Y` or a `requirements.txt`, and `collections/requirements.yml`.

## Security notes
- **Least privilege:** connect as a normal user and use `become` only for tasks that need root (set `become: true` per play or task, not globally). Give the automation user passwordless sudo only if required, and scope it. Avoid logging in as root.
- **SSH keys, not passwords:** use a dedicated ed25519 key per environment, protect it with a passphrase or an agent (`ssh-add`), never share or commit the private key. After bootstrap, disable password authentication and root login.
- **Host key checking:** do not set `host_key_checking = False` outside a throwaway lab. It exists in some course configs as a shortcut; it removes protection against man-in-the-middle attacks. Prefer `StrictHostKeyChecking=accept-new` or pre-populate `known_hosts`.
- **Secrets:** keep them in Ansible Vault or an external manager (HashiCorp Vault, cloud secrets manager), not in `defaults/main.yml`, inventory or the Vagrantfile. Use `no_log: true` on tasks that touch secrets, and write secret files with `mode: "0600"`. Vault protects data at rest only; the control node still sees the plaintext while running.
- **Protect the control node:** it holds keys that reach every server. Run it from a dedicated, access-controlled machine or CI runner (or AWX/Semaphore with RBAC) once more than one person uses it, and avoid running from a shared laptop.
- **Pipelines are remote code execution by design:** anyone who can change a playbook on the main branch can run commands as root on your fleet. Require code review, protected branches, signed commits where possible, and minimal CI credentials.
- **Supply chain:** pin collection and role versions, review Galaxy content before use, pin and scan base images and package sources, avoid `curl | bash` installs in tasks (download, verify checksum or GPG key, then install).
- **Harden defaults:** change default credentials, remove temporary users and services (provisioning SSH, shared folders), apply a baseline (ufw default deny, unattended security upgrades, auditd or fail2ban) with a role, and run it on every server.
- **Compliance and drift:** run the playbooks on a schedule (cron, CI, `ansible-pull`) in `--check --diff` mode to detect hand edits. Patch rollouts across many servers are a core CM use: use `serial` to limit blast radius.
- **Guardrails against bill shock and sprawl:** if Ansible also provisions cloud resources, set instance limits, tags and budgets, and review changes in pull requests.
- **Dangerous scripts:** do not re-run SQL with `DROP DATABASE` on live data; guard such tasks with a condition or use a migration tool.

## Interview questions
**Q:** What is Ansible and how does it work?
**A:** An open-source automation tool written in Python that uses YAML playbooks. A control node connects to managed nodes over SSH (WinRM for Windows), copies and runs modules, collects JSON results, and removes the temporary files. No agent is needed on the targets.

**Q:** What does agentless mean and what are the trade-offs?
**A:** Nothing is permanently installed on the targets beyond Python and SSH. It is simple and has a smaller attack surface, but there is no node-side daemon, so changes are pushed rather than self-enforced, and huge fleets need tuning (forks) or pull mode.

**Q:** What is idempotency and why does it matter?
**A:** Running the automation repeatedly yields the same end state, with changes only where needed. It makes runs safe to repeat, supports drift correction, and keeps pipelines predictable. Using real modules instead of `shell` is how you keep it.

**Q:** Explain inventory, playbook, play, task, module, role.
**A:** Inventory lists hosts and groups. A playbook is a YAML file of plays; a play maps hosts to tasks; a task calls one module (a packaged action); a role is a reusable bundle of tasks, handlers, templates and defaults.

**Q:** Ad hoc commands versus playbooks?
**A:** Ad hoc is for quick one-off actions on one or two modules (reboot, check disk). Playbooks are for ordered, repeatable, version-controlled automation. If you do something ad hoc that should persist, add it to the playbook to avoid drift.

**Q:** Ansible versus Puppet or Chef?
**A:** Ansible is agentless, push-based, YAML, and easy to start. Puppet is declarative with its own DSL and an agent that pulls from a primary server; Chef is Ruby-based, agent-based and imperative. Ansible is lighter to set up; the agent tools enforce state continuously and can work offline.

**Q:** Terraform versus Ansible?
**A:** Terraform provisions and manages infrastructure lifecycle through provider APIs and keeps state; Ansible configures what already exists, inside the servers, over SSH. They combine: Terraform outputs the IP, Ansible's inventory consumes it.

**Q:** What is `become`?
**A:** Privilege escalation, normally sudo, so a task or play runs as root or another user. It defaults to false, so package installs fail without it.

**Q:** What are handlers and when do they run?
**A:** Tasks triggered by `notify` only when the notifying task changed something, run once at the end of the play. Typical use is restarting or reloading a service after a config change. They are not error handlers; that is `block/rescue`.

**Q:** What are facts and how do you disable gathering?
**A:** Variables auto-discovered from each host (OS, IPs, memory) by the `setup` module at the start of a play. Disable with `gather_facts: false` to save time when you do not use them.

**Q:** How do you handle secrets in Ansible?
**A:** Ansible Vault (encrypted vars files or strings, password supplied at run time or from a protected file) plus `no_log: true`, or an external secrets manager. Never commit plaintext or the vault password.

**Q:** How do you test and safely roll out a playbook change?
**A:** `--syntax-check`, `ansible-lint`, `--check --diff`, Molecule for roles, then a canary with `--limit` on one host, and `serial` with `max_fail_percentage` for the rollout.

**Q:** Variable precedence: where do you put a default, and what beats everything?
**A:** Defaults go in a role's `defaults/main.yml` (lowest precedence) so they are easy to override. Extra vars passed with `-e` on the command line beat every other source.

**Q:** Push versus pull?
**A:** Push (`ansible-playbook`) is immediate and controlled but unreached hosts drift. Pull (`ansible-pull` from cron fetching Git) lets each node converge itself; good for fleets and autoscaled instances. Add a random sleep so restarts are staggered.

**Q:** Scenario: a play shows `changed` on every run. How do you debug?
**A:** Find the tasks that report change using the recap and `-v`; they are usually `command`/`shell` tasks. Replace with a module, add `creates:` or `changed_when`, and check templates for volatile content such as timestamps.

**Q:** Scenario: you must patch 200 servers without downtime.
**A:** Use a group per tier, `serial` with a percentage (for example 10%), drain nodes from the load balancer with `delegate_to`, apply updates, health check with `uri` and `until`, then re-enable, with `max_fail_percentage: 0` to halt on trouble.

**Q:** How do you manage a dynamic cloud fleet?
**A:** Use dynamic inventory plugins (for example `amazon.aws.aws_ec2`) or `ansible-pull` baked into instance user-data, and group hosts by tags so new servers join the right group automatically.

**Q:** What are collections and Galaxy?
**A:** Collections are the packaging unit for modules, plugins and roles (for example `community.docker`). Galaxy is the public hub; pin versions in `requirements.yml` and review code before running it with elevated rights.

**Q:** What is the difference between mutable and immutable infrastructure, and where does Ansible fit?
**A:** Mutable servers are updated in place; immutable ones are replaced from a fresh image. Ansible mainly manages mutable hosts, but it can also build golden images (with Packer) or configure the nodes created by Terraform.

## Quiz
### What does it mean that Ansible is agentless?
- [ ] It cannot run commands on remote servers
- [x] It connects over SSH and needs no permanent software on managed nodes
- [ ] It only works on the same machine
- [ ] It installs a background daemon that polls a master

> Ansible pushes modules over SSH (needing only Python on the target), so no agent has to be installed.

### Which result in the play recap proves a task was already in the desired state?
- [ ] changed
- [ ] failed
- [x] ok
- [ ] unreachable

> `ok` means no modification was needed; a fully idempotent second run shows `changed=0`.

### Which is the best way to install a package idempotently?
- [ ] `ansible.builtin.shell: apt install -y nginx`
- [x] `ansible.builtin.apt` with `name: nginx` and `state: present`
- [ ] `ansible.builtin.raw: apt-get install nginx`
- [ ] `ansible.builtin.command: apt install nginx`

> Purpose-built modules check current state first and report `changed` only when they act, unlike shell or command.

### When does a handler run?
- [ ] On every play, before the first task
- [ ] Only when a task fails
- [x] Once at the end of the play, if a task that notified it reported changed
- [ ] Each time its name appears in the playbook

> Handlers are change-triggered and deduplicated; error handling uses `block`/`rescue`, not handlers.

### Which variable source wins over all others?
- [ ] Role `defaults/main.yml`
- [ ] `group_vars/all.yml`
- [x] Extra vars passed with `-e` on the command line
- [ ] `host_vars/web1.yml`

> Command-line extra vars sit at the top of the precedence order, which is why defaults are kept in role defaults.

### What is the correct division of labour between Terraform and Ansible?
- [ ] Ansible creates cloud networks; Terraform edits config files over SSH
- [ ] They are interchangeable and should never be combined
- [x] Terraform provisions the infrastructure and outputs values; Ansible configures the servers using them
- [ ] Terraform runs playbooks; Ansible stores state

> Terraform manages resource lifecycle through provider APIs and keeps state; Ansible configures the machines, taking the IP from Terraform's output.

### Which command shows what a playbook would change, including file differences, without applying it?
- [ ] `ansible-playbook site.yml --syntax-check`
- [ ] `ansible-playbook site.yml --list-hosts`
- [x] `ansible-playbook site.yml --check --diff`
- [ ] `ansible-playbook site.yml -vvv`

> `--check` performs a dry run and `--diff` shows the file changes it would make; syntax-check only parses and `-vvv` only adds verbosity.

### How should you store a database password used by a playbook in Git?
- [ ] In `defaults/main.yml` in plain text
- [x] In an Ansible Vault encrypted file, with `no_log: true` on tasks that use it
- [ ] In the inventory as an `ansible_password` plain variable
- [ ] In a comment next to the task

> Vault encrypts the value at rest and `no_log` keeps it out of console and CI logs; plain text in Git is a leak.

### In an INI inventory, what does a section named `[prod:children]` define?
- [ ] Variables shared by prod hosts
- [ ] A host called children
- [x] A group made up of other groups
- [ ] A list of playbooks

> The `:children` suffix lists member groups, while `:vars` would define group variables.

### Which is the main advantage of `ansible-pull` over `ansible-playbook`?
- [ ] It does not need Git or Python
- [x] Each node converges itself on a schedule from Git, so the fleet does not drift
- [ ] It runs faster because it skips idempotency checks
- [ ] It needs no inventory or playbooks

> Pull mode runs on the node (usually from cron), so hosts the push run missed still converge; push is better for controlled deploys.

### Why is `host_key_checking = False` risky?
- [ ] It makes Ansible slower
- [ ] It disables Python discovery
- [x] It disables SSH host verification, enabling man-in-the-middle attacks
- [ ] It deletes known_hosts

> Skipping host key verification means a spoofed server would be trusted; use `accept-new` or a prepared `known_hosts` instead.

### Recall (Terraform): what does Terraform manage that Ansible usually does not?
- [ ] Package installs
- [ ] Config files
- [x] Infrastructure lifecycle and state
- [ ] Users
> Terraform provisions infrastructure and tracks it in state.

### Recall (Shell Scripting): why are raw shell commands less safe than modules?
- [ ] They are faster
- [x] They are not idempotent by default
- [ ] They need no SSH
- [ ] They hide errors
> Modules declare a state, so they only change what is needed.

### Recall (Linux for DevOps): what protocol does Ansible use to reach hosts?
- [ ] FTP
- [ ] Telnet
- [x] SSH
- [ ] SNMP
> Ansible is agentless over SSH.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `ansible --version` | Show version, config file in use, Python path |
| `ansible all -m ansible.builtin.ping` | SSH plus Python connectivity test, expect `pong` |
| `ansible <group> -a "cmd"` | Ad hoc command module on a group |
| `ansible <group> -b -m <module> -a "args"` | Ad hoc module with sudo (`-b`) |
| `ansible-doc <module>` | Offline documentation for a module |
| `ansible-inventory --graph` | Show groups and hosts as a tree |
| `ansible-playbook play.yml` | Run a playbook |
| `--check --diff` | Dry run and show file differences |
| `--syntax-check` | Validate playbook structure only |
| `--limit host_or_group` | Run only on matching hosts (canary) |
| `--tags` / `--skip-tags` | Run or skip tagged tasks |
| `-e key=value` | Extra variable; highest precedence |
| `-K` / `-k` | Ask sudo password / ask SSH password |
| `-v` to `-vvvv` | Increasing verbosity for debugging |
| `ansible-galaxy role init <name>` | Create a role skeleton |
| `ansible-galaxy collection install <ns.name>` | Install a collection |
| `ansible-vault create/edit/view/encrypt` | Manage encrypted files |
| `ansible-vault encrypt_string` | Encrypt one value for inline use |
| `ansible-lint` | Check playbooks for bad practice |
| `ansible-pull -U <repo>` | Pull playbooks from Git and run locally |
| `become: true` | Privilege escalation (sudo) |
| `notify` / handlers | Run a task only when something changed |
| `register` / `when` | Save a result and use it in a condition |
| `loop` | Repeat a task over a list |
| `template` and Jinja2 `{{ }}` | Render config files from variables |
| `group_vars/`, `host_vars/` | Data files per group or host |
| `defaults/` versus `vars/` | Overridable role values versus fixed ones |
| `no_log: true` | Hide a task's data from output and logs |
| `serial` / `max_fail_percentage` | Roll out in batches and stop on failures |
| `block` / `rescue` / `always` | Error handling for tasks |
| Idempotent | Same result on repeat; only needed changes happen |
| Agentless | No daemon on targets; SSH and Python only |

## Go deeper
- Effective DevOps with AWS (Nathaniel Felsen) — roles, handlers, `--check`, canary change, `ansible-pull` on cron, and Ansible beside CloudFormation.
- DevOps Automation Cookbook (Michael Duffy) — multi-tier Ansible lab: roles, group_vars per environment, vault, and testing infrastructure code. Syntax is 2015-era; translate it.
- Implementing Modern DevOps (David Gonzalez) — ansible.cfg precedence, facts and custom facts, templates, and the Tower/AWX and bastion model for secrets.
- Practical DevOps (Joakim Verona) — config-management execution models and a Puppet, Ansible, Chef, Salt comparison.
- The State of DevOps Tools — toolchain map: where infrastructure automation sits among the other boxes.
- Video: Day 14 Configuration Management with Ansible, Puppet vs Ansible — why config management exists and the interview questions.
- Video: Day 15 Ansible Zero to Hero — install, inventory, ad hoc, first playbook, roles layout.
- Videos: TryHackMe Intro to IaC and On-premises IaC walkthroughs — declarative versus imperative, agent versus agentless, Vagrant plus Ansible, and IaC security pitfalls.
- Ansible documentation — https://docs.ansible.com/
- Ansible Galaxy — https://galaxy.ansible.com/
- Jinja2 template designer — https://jinja.palletsprojects.com/
- Ansible Lint — https://ansible.readthedocs.io/projects/lint/
- Molecule — https://ansible.readthedocs.io/projects/molecule/
