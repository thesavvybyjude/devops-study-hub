---
id: iac-cluster
title: "Project: A Cluster with Terraform and Ansible"
group: Cloud & IaC
order: 19
level: advanced
time: 14h
summary: Order three labelled machines with Terraform, prepare them with Ansible roles, build the cluster with one command sequence, ship an app from Git with Argo CD, and learn the deeper Terraform and Ansible features this needs.
clear: true
---
## Overview
In Kubernetes by Hand you built a cluster by typing commands on three machines. In this project you build the same cluster from code, so it can be destroyed and rebuilt in minutes. Terraform creates the three labelled machines. Ansible roles prepare them, run `kubeadm`, join the workers and install the network. Argo CD then deploys an application from a Git repository. At the end you rebuild everything from scratch with one sequence of commands and clean up so you are not charged for idle machines.

Along the way you learn the parts of Terraform and Ansible that real projects need beyond the basics: variables, outputs and modules, `moved` and `import` blocks, refresh-only plans and drift, handlers, check mode, roles, the order of variable precedence, and the `creates` guard that makes a command safe to run twice.

You need an account with a cloud provider (the examples use Hetzner Cloud because it is cheap and simple, and everything transfers to AWS, Azure or DigitalOcean), or free local machines made with Multipass. You also need Terraform or OpenTofu, Ansible, `git`, an SSH key pair and a Git repository you can push to. Machines cost money while they exist, so delete them when you stop for the day.

**You will be able to:**
- Provision three labelled machines with Terraform and read plans, state and drift.
- Turn manual node setup into idempotent Ansible roles with handlers and creates guards.
- Build a Kubernetes cluster from code, and release an app from Git with Argo CD.
- Rebuild and clean up everything, watching cost.

**Before you start:** You have seen [Terraform](#terraform), [Ansible](#ansible) and the idea of building a cluster by hand (the companion module is [Kubernetes by Hand](#k8s-by-hand)).

## Why it matters
**Before:** a cluster built by hand is a pet. It works until it breaks, nobody remembers every step, and rebuilding takes a weekend.

**After:** the whole cluster is a Git repository. `terraform apply` and `ansible-playbook` rebuild it in twenty minutes, a pull request shows exactly what will change before it changes, and a new teammate runs the same two commands you do.

**Real-world example:** the usual cause of "it works on my cluster" is drift: someone changed a machine by hand and the code no longer describes it. Terraform plans and Ansible check mode are how you see drift before it hurts.

## Diagram
```mermaid
flowchart LR
    GIT[Git repository] --> TF[terraform apply]
    TF --> VMS[3 labelled machines]
    TF --> INV[Inventory output]
    INV --> ANS[ansible-playbook]
    ANS --> PREP[Roles: common, containerd, kubeadm]
    PREP --> CP[init control plane]
    CP --> JOIN[join workers]
    JOIN --> CNI[Cilium]
    CNI --> ARGO[Argo CD]
    GIT --> ARGO
    ARGO --> APP[Your app]
```
Terraform answers "which machines exist". Ansible answers "what is on them". Argo CD answers "what runs in the cluster". Each tool owns one question.

## Core concepts
### Terraform providers, resources and the plan
A **provider** is a plugin that talks to one API, such as `hcloud` for Hetzner or `aws` for Amazon. A **resource** block declares one thing you want to exist, such as a server. `terraform init` downloads providers. `terraform plan` compares your code with the state and prints what it would create, change or destroy. `terraform apply` does it. Always read the plan: it is your last chance to see a surprise.

<!-- simple: A provider translates Terraform into one cloud's language. A resource block says 'I want this machine'. The plan shows the change before you commit to it. -->
<!-- deep: A provider plugin (hcloud, aws) talks to one API. Resources declare objects, and <code>terraform plan</code> compares code, state and reality. Read the plan before every apply. -->

### State, drift and refresh-only plans
Terraform keeps a **state** file that maps your code to real objects. If someone changes a machine in the cloud console, reality has **drifted** from the state. `terraform plan` shows the difference. A **refresh-only** plan (`terraform plan -refresh-only`) updates the state to match reality without changing anything real, which is how you accept a change you decided to keep. Store state in a remote backend with locking when more than one person works, and never commit it to Git because it can contain secrets.

<!-- simple: State is Terraform's notebook. If someone changes a machine in the web console, the notebook is out of date. A refresh-only plan updates the notebook without touching anything. -->
<!-- deep: Drift means reality differs from state. <code>terraform plan -refresh-only</code> shows and can accept real-world changes into state without changing infrastructure. -->

### Variables, outputs and modules
**Variables** make code reusable: they have types, defaults and a `sensitive` flag for tokens. **Outputs** print or export values, such as the machines' IP addresses, so other tools can use them. A **module** is a folder of Terraform code that you call with arguments, so "three machines with these labels" becomes one block you can reuse. Keep modules small and give them clear inputs.

<!-- simple: Variables are knobs, outputs are the results you pass on, and modules are reusable bundles. -->
<!-- deep: Typed variables with <code>sensitive</code> for tokens, outputs such as machine IPs, and modules to avoid copy-paste. Outputs feed Ansible as JSON. -->

### Replacing, moving and importing resources
Changing some arguments, such as the image, forces a **replacement**: destroy then create. Use `terraform apply -replace=ADDRESS` to force a rebuild of one resource on purpose. When you rename a resource in code, Terraform sees a delete and a create unless you add a **`moved` block** that says the old address is the new one. When a resource already exists outside Terraform, an **`import` block** brings it under management with no manual state editing. Both are code you can review in a pull request.

<!-- simple: Some changes cannot be done in place, so the machine must be rebuilt. You can force that, rename things without rebuilding, or adopt something that already exists. -->
<!-- deep: Some argument changes force replacement. <code>apply -replace=ADDRESS</code> forces it, <code>moved</code> blocks rename addresses safely and <code>import</code> adopts existing objects. -->

### Ansible inventory, modules and playbooks
An **inventory** lists the machines and groups them. A **module** does one job idempotently, such as `apt`, `copy`, `service` or `command`. A **playbook** is a YAML file that says which modules to run on which hosts in what order. Ansible connects over SSH and needs nothing installed on the machines except Python.

<!-- simple: The inventory lists machines. Modules do single jobs safely. A playbook strings them together for the machines. -->
<!-- deep: Inventory groups hosts, modules (<code>apt</code>, <code>copy</code>, <code>service</code>, <code>command</code>) are idempotent where they declare state, and playbooks list plays and tasks. -->

### Idempotence and the `creates` guard
An operation is **idempotent** if running it twice gives the same result as running it once. Most modules are: `apt: name=containerd state=present` does nothing the second time. The `command` and `shell` modules are not, so you guard them. `creates: /etc/kubernetes/admin.conf` skips `kubeadm init` if the file already exists, and `removes:` does the reverse. Without a guard, a rerun would try to initialise a cluster that already exists.

<!-- simple: Idempotent means doing it twice is the same as doing it once. For a command that is not, a guard such as 'only if this file is missing' makes it safe. -->
<!-- deep: Most modules are idempotent. <code>command</code> is not, unless you add <code>creates:</code> or a condition. Cluster initialisation must run once, so guard it. -->

### Handlers, check mode and diff
A **handler** is a task that runs only when another task reports a change, and only once at the end of the play: "restart containerd, but only if the config file changed". **Check mode** (`--check`) shows what would change without changing it, and `--diff` shows file differences. Together they are your plan for Ansible. Not every module supports check mode, so read the output with care.

<!-- simple: A handler is a 'do this afterwards, only if something changed' task. Check mode and diff let you preview a run. -->
<!-- deep: Handlers run once at the end if notified. <code>--check --diff</code> previews changes. Restart a service only when its config changed. -->

### Roles and variable precedence
A **role** is a folder with a standard layout (`tasks`, `handlers`, `templates`, `defaults`, `vars`, `files`) that packages one job, so a playbook is a short list of roles. Variables can come from many places. From weakest to strongest, the main ones are: role defaults, inventory variables, play variables, role vars and finally extra variables on the command line with `-e`, which always win. Put sensible defaults in `defaults/main.yml` so users can override them, and keep `vars/main.yml` for values that should not change.

<!-- simple: A role is a tidy folder for one job. Where the same setting appears in several places, the stronger place wins. -->
<!-- deep: Roles have <code>tasks</code>, <code>handlers</code>, <code>templates</code>, <code>defaults</code> and <code>vars</code>. Defaults are weakest, and <code>-e</code> extra vars beat role defaults. -->

### From VMs to a cluster, once by hand and then as roles
Do each step once by hand first, so you understand it, then turn it into tasks. The sequence is: prepare nodes (swap, modules, sysctl), install containerd, install the Kubernetes packages, `kubeadm init` on the control plane with a `creates` guard, fetch the join command, `kubeadm join` on workers with a `creates` guard on `kubelet.conf`, install Cilium, and copy the kubeconfig to your laptop.

<!-- simple: Do each step by hand once so you understand it, then write it as roles. That is the order a cluster is built in. -->
<!-- deep: Prepare nodes (swap off, kernel modules, sysctl), install containerd and Kubernetes packages, initialise the control plane, join workers, add the network plugin. -->

### Releasing an app from Git with Argo CD
**Argo CD** runs in the cluster and watches a Git repository. An **Application** object says "this repository path should be deployed to this namespace". If the cluster differs from Git, Argo CD shows it as out of sync, and with automated sync it fixes it. To release, you change a version in Git and merge. To roll back, you revert the commit. This is the pull model: the cluster pulls its desired state, so your laptop and your CI system never need cluster admin credentials.

<!-- simple: Argo CD sits in the cluster and watches a Git folder. Change Git and the app changes. Revert Git and it rolls back. -->
<!-- deep: An <code>Application</code> points at a repo path and a destination namespace, with automated sync, prune and self-heal. A release is a commit. -->

### Certificate lifetimes, version skew and upgrades, as code
The upgrade steps from [Kubernetes by Hand](#k8s-by-hand) become an Ansible playbook that works through the nodes with `serial: 1`, drains, upgrades, restarts the kubelet and uncordons. Put the target version in one variable. Run `kubeadm certs check-expiration` as a task and fail the play if a certificate has less than thirty days left.

<!-- simple: Upgrades are the same careful steps, one node at a time, written as a playbook. Certificates have lifetimes and versions can only differ by so much. -->
<!-- deep: A playbook with <code>serial: 1</code> drains, upgrades and uncordons each node. Respect version skew limits between control plane and kubelets, and renew certificates before they expire. -->

### Cost and cleanup
Cloud machines bill by the hour. `terraform destroy` removes everything Terraform created, and you must check the provider console for anything left, such as volumes, IPs and snapshots. Put a calendar reminder to destroy lab clusters, and set a billing alert. The cleanup is part of the project, not an afterthought.

<!-- simple: Cloud machines bill by the hour. Destroy what you built, then check the console for anything left over. -->
<!-- deep: <code>terraform destroy</code> removes what Terraform created. Check the provider console for leftover volumes, IPs and snapshots, and set a budget alert. -->

## Commands and examples
Files are shown with their names in the first line as a comment. Put them in a repository with a `terraform/` and an `ansible/` folder.

### Terraform: three labelled machines on Hetzner
Variables for the token and key, three servers with labels, and an output that Ansible can read.

```hcl
# terraform/main.tf
terraform {
  required_providers {
    hcloud = {
      source  = "hetznercloud/hcloud"
      version = "~> 1.48"
    }
  }
}

variable "hcloud_token" {
  type      = string
  sensitive = true
}

variable "ssh_public_key" {
  type = string
}

variable "nodes" {
  type = map(string)
  default = {
    cp1     = "control-plane"
    worker1 = "worker"
    worker2 = "worker"
  }
}

provider "hcloud" {
  token = var.hcloud_token
}

resource "hcloud_ssh_key" "lab" {
  name       = "k8s-lab"
  public_key = var.ssh_public_key
}

resource "hcloud_server" "node" {
  for_each    = var.nodes
  name        = each.key
  server_type = "cx22"
  image       = "ubuntu-24.04"
  location    = "nbg1"
  ssh_keys    = [hcloud_ssh_key.lab.id]
  labels = {
    role    = each.value
    project = "k8s-lab"
  }
}

output "nodes" {
  value = {
    for name, s in hcloud_server.node : name => {
      ip   = s.ipv4_address
      role = s.labels["role"]
    }
  }
}
```

**Predict first.** How many machines does this create, and what lets Ansible find them? <details><summary>Check your prediction</summary>Three, each with labels, and an output Ansible can read. Not run here: it needs a Hetzner account and token.</details>

**Trace it.**
1. Declare variables for token and key.
2. Declare the servers with labels.
3. Output the IPs.
4. Plan and apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
resource "hcloud_server" "node" {
  ___ = 3
}
```
<details><summary>Check the blanks</summary><code>count</code> (or a for_each over names)</details>

### Run Terraform safely
Keep the token in an environment variable, read the plan and save outputs as JSON.

```bash
cd terraform
export TF_VAR_hcloud_token="paste-your-token-here"
export TF_VAR_ssh_public_key="$(cat ~/.ssh/id_ed25519.pub)"
terraform init
terraform fmt -check
terraform validate
terraform plan -out tfplan
terraform apply tfplan
terraform output -json nodes > ../ansible/nodes.json
```

**Predict first.** Where should the token live? <details><summary>Check your prediction</summary>In an environment variable (<code>TF_VAR_hcloud_token</code>), never in code. Not run here: needs an account.</details>

**Trace it.**
1. Export the token.
2. Run plan.
3. Read it.
4. Apply and save outputs as JSON.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
export TF_VAR_hcloud_token="..."
terraform output -___ > outputs.json
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Handle drift, replace, move and import
Four small tools you will meet in every project.

```bash
# See and accept drift without changing anything real
terraform plan -refresh-only
terraform apply -refresh-only

# Rebuild one machine on purpose
terraform apply -replace='hcloud_server.node["worker2"]'
```

```hcl
# terraform/moves.tf
moved {
  from = hcloud_server.worker
  to   = hcloud_server.node["worker1"]
}

import {
  to = hcloud_ssh_key.lab
  id = "1234567"   # the key's ID in the provider console
}
```

**Predict first.** What does <code>plan -refresh-only</code> change in the real world? <details><summary>Check your prediction</summary>Nothing. It only updates state to match reality. Not run here: needs state.</details>

**Trace it.**
1. Refresh-only plan.
2. Accept.
3. Force a replacement.
4. Move or import.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform apply -___ aws_instance.web
```
<details><summary>Check the blanks</summary><code>replace</code> (as <code>-replace=ADDRESS</code>)</details>

### Ansible: inventory from Terraform's output
A small script turns the JSON output into an inventory, so there is only one source of truth.

```python
#!/usr/bin/env python3
# ansible/inventory.py - dynamic inventory built from nodes.json
import json, sys

with open("nodes.json") as f:
    nodes = json.load(f)

inv = {"_meta": {"hostvars": {}}, "control_plane": {"hosts": []}, "workers": {"hosts": []}, "k8s": {"children": ["control_plane", "workers"]}}
for name, n in nodes.items():
    group = "control_plane" if n["role"] == "control-plane" else "workers"
    inv[group]["hosts"].append(name)
    inv["_meta"]["hostvars"][name] = {"ansible_host": n["ip"], "ansible_user": "root"}
print(json.dumps(inv))
```

```bash
chmod +x ansible/inventory.py
cd ansible
ansible -i inventory.py all -m ping
ansible-inventory -i inventory.py --graph
```

**Predict first.** Why generate the inventory from Terraform's output? <details><summary>Check your prediction</summary>One source of truth, no copy-paste of IPs. I have not run this script here; it reads the JSON output and prints an inventory.</details>

**Trace it.**
1. Read the JSON.
2. Build groups.
3. Print inventory JSON.
4. Use with -i.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
inventory = {"k8s": {"hosts": ips}, "_meta": {"___": {}}}
```
<details><summary>Check the blanks</summary><code>hostvars</code></details>

### Role: prepare the nodes
The role has defaults you can override, a task file and a handler that restarts containerd only when its config changed.

```yaml
# roles/common/defaults/main.yml
k8s_minor: "v1.34"
---
# roles/common/tasks/main.yml
- name: Turn swap off now
  ansible.builtin.command: swapoff -a
  when: ansible_swaptotal_mb > 0

- name: Remove swap from fstab
  ansible.builtin.replace:
    path: /etc/fstab
    regexp: '^([^#].* swap .*)$'
    replace: '# \1'

- name: Load kernel modules at boot
  ansible.builtin.copy:
    dest: /etc/modules-load.d/k8s.conf
    content: |
      overlay
      br_netfilter

- name: Load kernel modules now
  community.general.modprobe:
    name: "{{ item }}"
    state: present
  loop: [overlay, br_netfilter]

- name: Set network sysctls
  ansible.posix.sysctl:
    name: "{{ item.key }}"
    value: "{{ item.value }}"
    sysctl_file: /etc/sysctl.d/k8s.conf
    reload: true
  loop:
    - { key: net.bridge.bridge-nf-call-iptables, value: "1" }
    - { key: net.bridge.bridge-nf-call-ip6tables, value: "1" }
    - { key: net.ipv4.ip_forward, value: "1" }
```

**Predict first.** When does the containerd restart handler run? <details><summary>Check your prediction</summary>Only when the config task reports a change. Not run here: needs machines.</details>

**Trace it.**
1. Turn swap off.
2. Load modules.
3. Set sysctl.
4. Notify the handler on changes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
notify: ___ containerd
```
<details><summary>Check the blanks</summary><code>restart</code></details>

### Role: containerd and the Kubernetes packages
A handler restarts containerd only when its config file changes.

```yaml
# roles/containerd/tasks/main.yml
- name: Install containerd
  ansible.builtin.apt:
    name: containerd
    state: present
    update_cache: true

- name: Write the default config once
  ansible.builtin.shell: "containerd config default > /etc/containerd/config.toml"
  args:
    creates: /etc/containerd/config.toml

- name: Use the systemd cgroup driver
  ansible.builtin.replace:
    path: /etc/containerd/config.toml
    regexp: 'SystemdCgroup = false'
    replace: 'SystemdCgroup = true'
  notify: Restart containerd

- name: Make sure containerd runs
  ansible.builtin.service:
    name: containerd
    state: started
    enabled: true
---
# roles/containerd/handlers/main.yml
- name: Restart containerd
  ansible.builtin.service:
    name: containerd
    state: restarted
```

**Predict first.** Why restart containerd with a handler rather than a task? <details><summary>Check your prediction</summary>A task would restart it every run, while a handler only runs when the config changed. Not run here: needs machines.</details>

**Trace it.**
1. Install containerd.
2. Write config.
3. Notify.
4. Restart once at the end.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
handlers:
  - name: restart containerd
    ansible.builtin.service:
      state: ___
```
<details><summary>Check the blanks</summary><code>restarted</code></details>

### Role: control plane with a creates guard
The `creates` argument makes the task safe to run again.

```yaml
# roles/control_plane/tasks/main.yml
- name: Initialise the cluster once
  ansible.builtin.command: >
    kubeadm init
    --apiserver-advertise-address={{ ansible_host }}
    --node-name={{ inventory_hostname }}
  args:
    creates: /etc/kubernetes/admin.conf

- name: Get a join command
  ansible.builtin.command: kubeadm token create --print-join-command
  register: join_cmd
  changed_when: false

- name: Remember the join command for the workers
  ansible.builtin.set_fact:
    kubeadm_join: "{{ join_cmd.stdout }}"
    cacheable: true

- name: Copy the admin kubeconfig to your laptop
  ansible.builtin.fetch:
    src: /etc/kubernetes/admin.conf
    dest: ./kubeconfig-{{ inventory_hostname }}
    flat: true
```

**Predict first.** What does <code>creates</code> do? <details><summary>Check your prediction</summary>It skips the command if the named file already exists, so init runs only once. Not run here: needs a control plane node.</details>

**Trace it.**
1. Check the guard file.
2. Run kubeadm init if missing.
3. Skip next time.
4. Copy kubeconfig.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
args:
  ___: /etc/kubernetes/admin.conf
```
<details><summary>Check the blanks</summary><code>creates</code></details>

### Role: workers join once
Each worker reads the join command from the control plane's facts.

```yaml
# roles/worker/tasks/main.yml
- name: Join the cluster once
  ansible.builtin.command: "{{ hostvars[groups['control_plane'][0]].kubeadm_join }}"
  args:
    creates: /etc/kubernetes/kubelet.conf
```

**Predict first.** Where do workers get the join command? <details><summary>Check your prediction</summary>From the control plane's facts, then run it once with a guard. Not run here: needs a cluster.</details>

**Trace it.**
1. Read the join command.
2. Run it on workers.
3. Guard with creates.
4. Check nodes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
args:
  creates: /etc/kubernetes/___.conf
```
<details><summary>Check the blanks</summary><code>kubelet</code></details>

### The playbook and variable precedence
One playbook lists the roles in order. The `-e` flag shows that command-line variables beat role defaults.

```yaml
# site.yml
- hosts: k8s
  become: true
  roles:
    - common
    - containerd

- hosts: control_plane
  become: true
  roles:
    - control_plane

- hosts: workers
  become: true
  roles:
    - worker
```

```bash
cd ansible
ansible-playbook -i inventory.py site.yml --syntax-check
ansible-playbook -i inventory.py site.yml --check --diff
ansible-playbook -i inventory.py site.yml
ansible-playbook -i inventory.py site.yml -e k8s_minor=v1.35   # beats role defaults
ansible-playbook -i inventory.py site.yml                       # second run: mostly "ok", no "changed"
```

**Predict first.** Which wins, a role default or <code>-e</code> on the command line? <details><summary>Check your prediction</summary>The <code>-e</code> extra variable. Not run here: needs machines.</details>

**Trace it.**
1. List roles in order.
2. Set a default.
3. Override with -e.
4. Observe the result.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ansible-playbook site.yml -e ___=1.31
```
<details><summary>Check the blanks</summary><code>k8s_version</code> (any variable name)</details>

### Install Cilium and Argo CD
Run these from your laptop with the kubeconfig that Ansible copied.

```bash
export KUBECONFIG=$PWD/kubeconfig-cp1
cilium install
cilium status --wait
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
kubectl -n argocd rollout status deploy/argocd-server
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo
kubectl -n argocd port-forward svc/argocd-server 8443:443
```

**Predict first.** What does <code>cilium status --wait</code> wait for? <details><summary>Check your prediction</summary>The network plugin pods to become ready. Not run here: needs a cluster.</details>

**Trace it.**
1. Use the kubeconfig.
2. Install Cilium.
3. Wait.
4. Install Argo CD.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
export KUBECONFIG=$PWD/___
```
<details><summary>Check the blanks</summary><code>kubeconfig-cp1</code></details>

### Release an app from Git
An Argo CD Application points at a folder in your repository. Change the image tag in Git to release, revert to roll back.

```yaml
# apps/hello-app.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: hello
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/YOUR-USER/k8s-lab-apps.git
    targetRevision: main
    path: hello
  destination:
    server: https://kubernetes.default.svc
    namespace: hello
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
    syncOptions:
      - CreateNamespace=true
```

**Predict first.** How do you release and roll back? <details><summary>Check your prediction</summary>Change the image tag in Git to release, revert the commit to roll back. Not run here: needs a cluster.</details>

**Trace it.**
1. Edit the tag.
2. Commit.
3. Argo CD syncs.
4. Revert to undo.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
syncPolicy:
  automated: { prune: true, selfHeal: ___ }
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Rebuild everything and clean up
One sequence from nothing to a running app, and one to remove it all.

```bash
# Rebuild
cd terraform && terraform apply -auto-approve && terraform output -json nodes > ../ansible/nodes.json
cd ../ansible && ansible-playbook -i inventory.py site.yml
export KUBECONFIG=$PWD/kubeconfig-cp1 && kubectl get nodes

# Clean up
cd ../terraform && terraform destroy
terraform state list      # should print nothing
```

**Predict first.** What do you check after destroy? <details><summary>Check your prediction</summary>The provider console for leftover volumes or IPs, since they can still cost money. Not run here: needs an account.</details>

**Trace it.**
1. Apply everything.
2. Use the app.
3. Destroy.
4. Check the console.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___ -auto-approve
```
<details><summary>Check the blanks</summary><code>destroy</code></details>

### Local alternative with Multipass
No cloud account? Three local virtual machines work with the same Ansible roles. Use `ansible_user: ubuntu` and each machine's IP from `multipass list`.

```bash
multipass launch 24.04 --name cp1 --cpus 2 --memory 2G --disk 15G
multipass launch 24.04 --name worker1 --cpus 2 --memory 2G --disk 15G
multipass launch 24.04 --name worker2 --cpus 2 --memory 2G --disk 15G
multipass list
multipass exec cp1 -- sudo mkdir -p /root/.ssh
multipass delete cp1 worker1 worker2 && multipass purge
```

**Predict first.** What do local VMs change in the Ansible setup? <details><summary>Check your prediction</summary>Only the inventory (user and IPs); the same roles run. Not run here: needs Multipass.</details>

**Trace it.**
1. Launch three VMs.
2. Get their IPs.
3. Write the inventory.
4. Run the playbook.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
multipass ___ --name cp1
```
<details><summary>Check the blanks</summary><code>launch</code></details>

## Try it
### Lab 1: Three machines from code
Goal: three labelled machines created and destroyed by Terraform.
1. Write the Terraform files and run `init`, `plan` and `apply`.
2. Check the provider console for the three machines and their labels.
3. Change one label in code, plan and read the difference.

**Verify:** `terraform output nodes` lists three IP addresses and roles, and the label change shows as an in-place update, not a replacement.

### Lab 2: Drift on purpose
Goal: see drift and resolve it both ways.
1. Rename one machine's label in the provider console.
2. Run `terraform plan` and read the difference.
3. Once, run a refresh-only apply to accept it. Once, run a normal apply to revert it.

**Verify:** the first path leaves your code unchanged and the state updated; the second path restores the original label in the console.

### Lab 3: Roles that can run twice
Goal: prove idempotence.
1. Run the playbook for the first time.
2. Run it a second time.
3. Run it with `--check --diff`.

**Verify:** the second run reports `changed=0` for every host (or only for tasks you marked `changed_when: false`), and check mode shows no differences.

### Lab 4: A cluster from one command sequence
Goal: a working cluster from nothing.
1. Destroy everything.
2. Run the rebuild sequence.
3. Run `cilium connectivity test` from your laptop.

**Verify:** `kubectl get nodes` shows three `Ready` nodes, and you measured the total time from `terraform apply` to the last `Ready`.

### Lab 5: Release from Git
Goal: change the app by committing, not by `kubectl`.
1. Create the apps repository with a small Deployment of `nginx:1.27`.
2. Apply the Argo CD Application.
3. Change the image to `nginx:1.28`, commit and push. Then revert the commit.

**Verify:** Argo CD shows `Synced` and `Healthy`, the pod image changes after the push and goes back after the revert, and you never ran `kubectl apply` on the app yourself.

### Lab 6: Clean up
Goal: leave nothing that bills.
1. Run `terraform destroy`.
2. Look in the provider console for servers, volumes, floating IPs, snapshots and SSH keys.
3. Remove anything Terraform did not own.

**Verify:** the console lists zero resources for the project, and `terraform state list` is empty.

## Common mistakes
- **Committing state or tokens** — state files and `.tfvars` can contain secrets → add them to `.gitignore`, use environment variables and a remote backend.
- **Not reading the plan** — a rename or an argument change destroys a machine → read every plan and look for "must be replaced".
- **Renaming a resource without a `moved` block** — Terraform destroys and recreates it → add a `moved` block, then plan.
- **`command` or `shell` without a guard** — the task reports `changed` on every run and can break a working cluster → add `creates`, `removes` or `changed_when`.
- **Putting everything in one giant playbook** — nothing is reusable → split into roles with defaults and short playbooks.
- **Forgetting handlers run at the end** — a service restarts later than you expect → use `meta: flush_handlers` when order matters.
- **Overriding a variable in the wrong place** — a value from `vars/` beats your inventory value and confuses you → learn the precedence order and put overridable values in `defaults/`.
- **Leaving machines running** — the lab bill grows silently → destroy at the end of every session and set a billing alert.

## Security notes
- **Never put cloud tokens in code or logs** — use environment variables or a secrets manager, mark variables `sensitive = true` and rotate any token that leaked.
- **Use SSH keys, not passwords, and close port 22 to the world** — allow SSH only from your IP with the provider's firewall.
- **Pin versions** — providers (`~> 1.48`), Ansible collections and Helm charts, so a rebuild next month gives the same cluster.
- **Store Terraform state remotely, encrypted and locked** — it can hold secrets, and two simultaneous applies can corrupt it.
- **Use Argo CD's pull model** — it keeps cluster admin credentials inside the cluster instead of in CI, and change the initial admin password.
- **Review changes in pull requests** — infrastructure code needs the same review as application code.

## Interview questions
**Q:** What do Terraform and Ansible each do, and why use both?
**A:** Terraform creates and tracks infrastructure objects such as servers and networks through provider APIs. Ansible configures what runs inside those machines. Using both keeps "what exists" and "what is on it" separate.

**Q:** What is Terraform state and why is it sensitive?
**A:** It maps your code to real objects and can contain secrets such as passwords or keys. Keep it in an encrypted remote backend with locking and out of Git.

**Q:** What is drift and how do you handle it?
**A:** Real infrastructure differs from the code or state because someone changed it by hand. Use `terraform plan` to see it, then either revert with `apply` or accept it with a refresh-only apply and update the code.

**Q:** What do `moved` and `import` blocks do?
**A:** `moved` tells Terraform that a resource was renamed or relocated so it does not destroy and recreate it. `import` brings an existing real object under Terraform management declaratively.

**Q:** What does idempotent mean in Ansible?
**A:** Running a playbook many times gives the same result as running it once. Most modules are idempotent, and you guard `command` or `shell` tasks with `creates`, `removes` or `changed_when`.

**Q:** What is a handler?
**A:** A task that runs only when a notifying task changes something, and once at the end of the play, such as restarting a service after a config change.

**Q:** In what order does Ansible choose a variable's value?
**A:** From weakest to strongest in common cases: role defaults, inventory variables, play variables, role vars, then extra variables on the command line, which always win.

**Q:** How does `--check --diff` help?
**A:** It shows what would change and the file differences without changing anything, which is Ansible's version of a plan.

**Q:** Why use Argo CD instead of running `kubectl apply` from CI?
**A:** Git becomes the source of truth, the cluster pulls changes and corrects drift, rollbacks are reverts, and CI never holds cluster admin credentials.

**Q:** How do you stop a lab from costing money?
**A:** Destroy the infrastructure at the end of each session, verify in the provider console, and set a billing alert.

**Q:** Why separate Terraform (provisioning) from Ansible (configuration) in a cluster build?
**A:** Terraform creates and tracks the machines and networks as declared state, while Ansible turns those machines into configured nodes. Keeping the boundary clear lets me rebuild infrastructure without redoing configuration logic, and the output of one (the inventory) feeds the other.

**Q:** How do you stop a cluster build from being a one-off that nobody can repeat?
**A:** Everything goes in version control: Terraform code, a generated inventory, the playbooks and a short runbook. I prove it by destroying the lab and rebuilding it from the repository alone.

**Q:** What breaks if the nodes' clocks or certificates are wrong?
**A:** Kubernetes components use TLS and signed tokens with validity windows, so time skew or expired certificates cause join failures and API errors. I sync time on every node and know where the cluster certificates are and when they expire.

**Q:** How would you plan a Kubernetes version upgrade on the cluster you built?
**A:** I read the release notes and version-skew policy, back up etcd, upgrade the control plane first, then workers one at a time with drain and uncordon, and test workloads between steps. I never skip minor versions.

## Quiz
### What does `terraform plan` do?
- [ ] Creates the resources
- [x] Shows what would be created, changed or destroyed without doing it
- [ ] Deletes the state file
- [ ] Installs providers
> Plan compares your code with the state and real objects and prints the actions, so you can review them before `apply`.

### What does the `creates` argument do on an Ansible `command` task?
- [ ] Creates a file after the command
- [x] Skips the command if the named file already exists
- [ ] Runs the command as root
- [ ] Runs it in the background
> It is the simplest guard that makes a non-idempotent command safe to run twice.

### When does an Ansible handler run?
- [ ] Before every task
- [x] At the end of the play, only if a task that notifies it reported a change
- [ ] On every run
- [ ] Only in check mode
> Handlers avoid needless restarts: nothing changed, nothing restarts.

### Which source of a variable wins over all the others in Ansible?
- [ ] Role defaults
- [ ] Inventory variables
- [x] Extra variables given with `-e`
- [ ] Group variables
> Extra variables on the command line have the highest precedence, which is why role defaults are easy to override.

### What is a refresh-only plan for?
- [ ] Destroying drifted resources
- [x] Updating the state to match reality without changing real infrastructure
- [ ] Upgrading providers
- [ ] Formatting code
> It lets you accept an out-of-band change in the state, after which you update the code to match.

### You renamed a resource in code and do not want it recreated. What do you add?
- [ ] A `lifecycle` block
- [x] A `moved` block
- [ ] A new variable
- [ ] A `depends_on`
> `moved` records the new address for an existing object, so Terraform updates the state and does not destroy it.

### Why should Terraform state not be committed to Git?
- [ ] It is too large
- [x] It can contain secrets and is not safe for concurrent edits
- [ ] Git cannot store JSON
- [ ] Providers need it hidden
> Use a remote backend with encryption and locking instead.

### What is the main benefit of the pull model in Argo CD?
- [ ] Faster Docker builds
- [x] The cluster pulls its desired state from Git, so CI does not need cluster admin credentials
- [ ] No need for Git
- [ ] Automatic code review
> The deployer lives inside the cluster, which keeps powerful credentials out of external systems.

### Which command shows what Ansible would change without doing it?
- [ ] `ansible-playbook site.yml --list-hosts`
- [x] `ansible-playbook site.yml --check --diff`
- [ ] `ansible all -m ping`
- [ ] `ansible-galaxy init`
> Check mode simulates the run and diff shows file changes. Some modules cannot predict their changes, so read the output with care.

### What should you do at the end of every cloud lab session?
- [ ] Leave the machines on for tomorrow
- [x] Destroy the resources, check the provider console and confirm nothing is left billing
- [ ] Only stop the servers
- [ ] Delete the Git repository
> Stopped servers and orphaned volumes or IPs can still cost money, so destroy and then verify.

### Recall (Terraform): what does terraform plan show?
- [ ] The state file
- [ ] Logs
- [x] The changes that apply would make
- [ ] Passwords
> Plan compares code, state and reality.

### Recall (Ansible): why guard a command with creates?
- [ ] To make it faster
- [x] To make it safe to run twice
- [ ] To hide output
- [ ] To use sudo
> The guard skips the command if its result already exists.

### Recall (Releases and GitOps): how do you roll back in GitOps?
- [ ] Edit the cluster
- [ ] Reboot
- [ ] Delete the repo
- [x] Revert the Git commit
> Git is the source of truth.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `terraform init` | Download providers and set up the backend |
| `terraform plan -out FILE` | Save a plan to apply exactly later |
| `terraform apply FILE` | Apply a saved plan |
| `terraform plan -refresh-only` | Show state-versus-reality drift only |
| `terraform apply -replace=ADDR` | Rebuild one resource |
| `moved { from, to }` | Rename without recreating |
| `import { to, id }` | Adopt an existing object |
| `terraform destroy` | Remove everything Terraform manages |
| `ansible-playbook -i INV site.yml --check --diff` | Dry run with file differences |
| `args: creates: PATH` | Skip a command if the path exists |
| `notify:` / handlers | Restart only on change |
| `-e name=value` | Highest-precedence variable |
| `serial: 1` | Roll through hosts one at a time |

## Go deeper
- Terraform documentation: https://developer.hashicorp.com/terraform/docs and OpenTofu: https://opentofu.org/docs/
- Hetzner Cloud provider: https://registry.terraform.io/providers/hetznercloud/hcloud/latest/docs
- Ansible documentation, variable precedence: https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_variables.html
- Ansible documentation, roles and handlers: https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_reuse_roles.html
- Argo CD documentation: https://argo-cd.readthedocs.io/
- Multipass: https://multipass.run/docs
- [Terraform](#terraform), [Ansible](#ansible), [Release Strategies & GitOps](#releases-gitops) and [Kubernetes by Hand](#k8s-by-hand) in this course.
