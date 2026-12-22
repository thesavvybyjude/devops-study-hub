---
id: terraform
title: Terraform & Infrastructure as Code
group: Cloud & IaC
order: 17
level: intermediate
time: 10h
summary: Describe servers, networks and containers in version-controlled code, preview every change, and let Terraform build and track them for you.
clear: true
---
## Overview
Infrastructure as Code (IaC) means you write down what infrastructure you want (servers, networks, DNS records, firewall rules, containers) in text files, keep those files in Git, and let a tool make reality match them. Terraform is the most widely used IaC tool. You describe the end state in HCL (HashiCorp Configuration Language), Terraform compares it with what it already built (its **state**), prints a **plan** of creates, changes and deletes, and only then calls the provider APIs to apply it.

In the DevOps pipeline Terraform sits at the very start of the delivery chain: it answers "what should exist?". It creates the VPS, cloud network, load balancer or Docker network. Ansible then answers "how is it configured inside?", and CI/CD deploys the app on top. The output of Terraform (for example the server IP) becomes the input of the next stage. In a mature setup Terraform itself runs from CI, not from a laptop, with the state stored remotely.

After this lesson you will be able to: install Terraform on Ubuntu; read and write HCL (providers, resources, data sources, variables, outputs, locals); explain and protect the state file; use modules, `for_each`, remote backends and workspaces; detect and fix drift; scan code with Checkov or Trivy before applying; wire Terraform into a GitHub Actions pipeline with short-lived credentials; and hand its outputs to Ansible. All labs run free on your own laptop using Docker, so you pay nothing.

Licensing note (2026): Terraform has used the Business Source License since 2023. **OpenTofu** is the open-source (MPL) fork under the Linux Foundation, and it is almost command-compatible (`tofu init`, `tofu plan`). Everything here works with both; the free-tool-friendly choice is whichever your team standardises on.

**You will be able to:**
- Explain declarative IaC, providers, resources, data sources, variables, locals and outputs.
- Run the init, plan, apply and destroy workflow and read a plan.
- Manage state safely: remote backends, locking, drift, import and refactoring.
- Structure modules, use for_each over count, scan and test IaC and run Terraform from CI.

**Before you start:** You can use a Linux shell ([Linux for DevOps](#linux)), Docker ([Docker](#docker)) and have seen cloud basics ([AWS](#aws)).

## Why it matters
**Before IaC:** someone clicks through a cloud console or SSHes into a box and types commands. Nobody remembers exactly what was done, staging differs from production, the one person who knew the steps leaves, and disaster recovery means "hope the screenshots are good". Changes cannot be reviewed, and a typo in a firewall rule goes live instantly.

**After IaC:** the infrastructure is a folder of text files in Git. A change is a pull request: a teammate reviews the diff, CI runs a plan and a security scan, and merging applies it. You can rebuild an entire environment from nothing with one command, create identical dev/stage/prod copies, and see in the Git history who changed what and when. Rolling back is reverting a commit and applying again.

**Real-world example:** a team's manually created production security group allowed SSH from anywhere. Terraform validated and planned that code without complaint, and a human reviewer missed it because it was technically correct. Once a scanner (tfsec, now part of Trivy, or Checkov) ran on every pull request, the open SSH rule was flagged as critical before it was ever applied. Terraform checks that code is valid; scanners check that it is safe. You need both.

## Diagram
```mermaid
flowchart LR
    Dev[Engineer] -->|pull request| Git[Git repo with tf files]
    Git --> CI[CI pipeline]
    CI -->|fmt validate scan| Scan[Checkov or Trivy]
    CI --> TF[Terraform CLI]
    TF <-->|read write| State[(State backend)]
    TF -->|plugin calls| Prov[Provider plugin]
    Prov -->|API requests| Cloud[Cloud or Docker API]
    Cloud --> Infra[Real infrastructure]
    TF -->|outputs| Out[Server IP and URLs]
    Out --> Ans[Ansible inventory]
```

## Core concepts
### Declarative IaC and idempotency
Declarative means you state the **end result** ("three containers exist") and the tool works out the steps. Imperative scripts list the steps ("run this, then that") and break if run twice. Declarative tools are **idempotent**: running them again when nothing changed does nothing. Analogy: a declarative tool is a GPS that routes you from wherever you are; an imperative script is a list of turn-by-turn directions from one fixed starting point.

Related ideas: IaC tools are **provisioning** tools (create infrastructure: Terraform, Pulumi, CloudFormation) or **configuration management** tools (configure what exists: Ansible, Puppet, Chef). Infrastructure is **mutable** if you patch it in place and **immutable** if you replace it with a new version; Terraform nudges you to immutable (change the image, replace the server).

<!-- simple: Declarative means you describe the finished house, not each hammer swing. The tool compares the plan to what exists and does only what is missing. Running it twice changes nothing the second time. -->
<!-- deep: You declare the desired end state and Terraform computes the steps. Idempotency means re-running leaves a correct system unchanged, unlike an imperative script that repeats every step. -->

### Providers
A provider is a plugin that translates your HCL into one platform's API calls: `aws`, `azurerm`, `google`, `docker`, `kubernetes`, `cloudflare`, and hundreds more (also SaaS tools). `terraform init` downloads providers from the registry and records exact versions and checksums in `.terraform.lock.hcl`. **Commit the lock file** (like `package-lock.json`) so every machine and CI run uses the same provider build. Pin versions with `required_providers` because behaviour changes between releases.

```hcl
terraform {
  required_version = ">= 1.6.0, < 2.0.0"   # fail fast on old CLIs
  required_providers {
    docker = { source = "kreuzwerker/docker", version = "~> 3.0" }
  }
}
```

<!-- simple: A provider is a translator between Terraform's language and one platform's API, like an interpreter for AWS or Docker. -->
<!-- deep: Providers (aws, azurerm, google, docker, kubernetes, cloudflare and hundreds more) are plugins downloaded by <code>init</code>. Pin versions in <code>required_providers</code> and keep credentials out of the code. -->

### Resources and references
A resource block declares one real object: `resource "TYPE" "NAME" { ... }`. The type is fixed by the provider (`docker_container`); the name is a label only Terraform knows. You reference other resources as `TYPE.NAME.ATTRIBUTE` without quotes, for example `docker_network.app.name`. Those references are how Terraform learns **dependencies**: if B uses an attribute of A, A is created first and destroyed last. Arguments sit one per line with `=`; there are no commas between them. Types: string, number, bool, list `[80, 443]`, map `{ env = "prod" }`. Do not memorise resource arguments: copy the example from the provider's registry page and adapt it.

<!-- simple: A resource block says 'I want one of these'. You name it, and other blocks can point at it by that name instead of copying values. -->
<!-- deep: <code>resource "TYPE" "NAME" { ... }</code>: the type comes from the provider and the name is local. Referencing <code>docker_container.web.name</code> creates a dependency so order is worked out automatically. -->

### Data sources
A `data` block is a **read-only query** of existing things: the latest Ubuntu AMI, the available data centers, a Docker image digest. It never creates anything. Reference it with the `data.` prefix: `data.aws_ami.ubuntu.id`. Use data sources instead of hard-coding IDs that differ per region and go stale.

<!-- simple: A data source is a read-only question: 'what is the latest Ubuntu image?'. It never builds anything. -->
<!-- deep: A <code>data</code> block queries existing things (AMIs, zones, image digests). It is evaluated at plan or apply and never creates or destroys. -->

### Variables, locals and outputs
- **Input variables** (`variable`) are the tunable knobs: type, default, description, optional `validation` and `sensitive = true` (hides the value in plan output, but it is still stored in state). A variable without a default is required and Terraform will prompt for it, which breaks automation, so supply it by file, env or flag.
- **Locals** (`locals`) are named expressions inside the module, for example a common tag map.
- **Outputs** (`output`) publish results (server IP, URL, ID) after apply. They are how you hand values to humans, CI jobs, other modules or Ansible.

Value precedence, lowest to highest: variable defaults, `TF_VAR_name` environment variables, `terraform.tfvars`, `terraform.tfvars.json`, `*.auto.tfvars`, then `-var` and `-var-file` on the command line (the CLI wins).

<!-- simple: Variables are knobs, locals are named shortcuts and outputs are the labelled results you hand to others. -->
<!-- deep: Inputs (<code>variable</code>) carry types, defaults, validation and <code>sensitive</code>. Locals compute reused values. Outputs expose values after apply; mark secrets sensitive. -->

### The workflow: init, plan, apply, destroy
`init` prepares the folder (downloads providers and modules, configures the backend). `plan` computes the difference between your code, the state and the real world, and **executes nothing**. `apply` runs that plan through the provider APIs and updates the state. `destroy` deletes everything in the state. Read plan symbols: `+` create, `-` destroy, `~` change in place, `-/+` replace (destroy and create, often a surprise). Best practice: save the plan with `-out` and apply exactly that file so what you reviewed is what runs. Terraform builds a **dependency graph** and creates independent resources in parallel (`terraform graph` prints it).

<!-- simple: The four steps: init gets your tools, plan shows the change, apply does it, destroy tears it down. Always read the plan. -->
<!-- deep: <code>init</code> downloads providers and configures the backend. <code>plan</code> diffs code against state and reality. <code>apply</code> executes it. <code>destroy</code> removes everything it manages. Save plans with <code>-out</code> for CI. -->

### State
The state file (`terraform.tfstate`) is Terraform's memory: a JSON map from each resource block in your code to the real object (IDs, IPs, attributes). Terraform diffs config against state to plan. Lose it and Terraform no longer knows what it owns and will try to create duplicates. Rules:
- It often contains secrets and sensitive infrastructure detail, so never commit it to Git; add `*.tfstate*` and `.terraform/` to `.gitignore`.
- Never hand-edit the JSON; use `terraform state` subcommands.
- Two people with local copies will diverge and states cannot be merged. Teams use a **remote backend**.
- Give humans read-only access; only the pipeline identity writes.

<!-- simple: State is Terraform's notebook of what it built. Lose the notebook and it forgets what is yours. Never edit it by hand and never commit it. -->
<!-- deep: <code>terraform.tfstate</code> maps each resource block to a real object ID and attributes. It can contain secrets. Use <code>terraform state list/show</code> to inspect and <code>mv/rm</code> to refactor. -->

### Backends, locking and environments
A backend decides where state lives. Local is fine for learning. For teams use a remote backend (S3, Azure Storage, GCS, HCP Terraform, a Postgres or Kubernetes backend) that gives sharing, encryption, versioning and **locking** so two applies cannot run at once. For S3, Terraform 1.10+ supports native locking with `use_lockfile = true`; the older DynamoDB lock table still works but is deprecated. Backend blocks cannot use variables, so pass values with `terraform init -backend-config=...`. Isolate state per environment and per component (dev, stage, prod, network, app): a smaller blast radius means a mistake cannot take down everything. Two patterns: separate folders or separate backend keys per environment (explicit, recommended), or **workspaces** (`terraform workspace`), which share one config with separate state files and are easy to forget which one you are in.

<!-- simple: Local state is fine for learning. A team needs one shared notebook with a lock so two people do not write at once. -->
<!-- deep: Remote backends (S3, Azure Storage, GCS, HCP Terraform) give shared state, locking, versioning and encryption. Separate states per environment limit blast radius. -->

### Modules
A module is a folder of `.tf` files you call like a function: `module "app" { source = "./modules/app" ... }`. It takes variables, returns outputs, and lets you stamp out the same stack for dev, stage and prod. Always point `source` at a **directory** (a local path, a registry address such as `terraform-aws-modules/vpc/aws`, or a Git URL), never at a single `.tf` file. Pin registry module versions and use well-known modules (the official `terraform-aws-modules` family) rather than random ones. Good modules are small, have clear inputs and outputs, and do one job.

<!-- simple: A module is a function for infrastructure: inputs in, resources out, reused many times. -->
<!-- deep: A folder of <code>.tf</code> files called with <code>module "app" { source = ... }</code>. It takes variables and returns outputs. Keep modules small and versioned. -->

### count, for_each, dynamic blocks and expressions
`count = 3` makes N copies indexed by number; removing the middle one shifts indexes and can destroy the wrong things. **Prefer `for_each`**, which keys instances by a string (`docker_container.web["a"]`), so adding or removing one item touches only that item. `dynamic` blocks generate repeated nested blocks (like several `ingress` rules) from a list. Useful functions: `file()`, `templatefile()`, `join()`, `merge()`, `lookup()`, `cidrsubnet()`, and the conditional `condition ? a : b`. Try them in `terraform console`.

<!-- simple: count makes numbered copies, and removing the middle one renumbers the rest, which can destroy the wrong thing. for_each uses names, which is safer. -->
<!-- deep: <code>count</code> indexes by number, so deleting an item shifts indexes. <code>for_each</code> keys by name or map key. Dynamic blocks and expressions (<code>for</code>, conditionals, <code>merge</code>) generate repeated settings. -->

### Lifecycle, drift and changing existing infrastructure
**Drift** is when real infrastructure no longer matches the state, usually because someone changed it by hand in the console. `terraform plan` detects it (it refreshes first) and proposes to revert it; Terraform is not bidirectional and never rewrites your code to match reality. `lifecycle` meta-arguments tune behaviour: `prevent_destroy` blocks deletion of precious resources, `create_before_destroy` avoids downtime on replacement, `ignore_changes` skips attributes managed elsewhere. To adopt existing resources use an `import` block (1.5+); to rename or move a block without destroying it use a `moved` block (1.1+); to stop managing something without deleting it use a `removed` block (1.7+). Force a rebuild with `apply -replace=ADDRESS` (this replaces the old `taint`). `terraform refresh` is deprecated: use `apply -refresh-only` to record real values in state without changing infrastructure.

<!-- simple: Drift is when someone changes the real thing by hand and the notebook is now wrong. Terraform notices on the next plan and offers to put things back. -->
<!-- deep: Plans detect drift by refreshing state. <code>lifecycle</code> rules (<code>prevent_destroy</code>, <code>ignore_changes</code>, <code>create_before_destroy</code>) control sensitive changes. Import brings existing objects under management. -->

### Provisioners are a last resort
`local-exec` and `remote-exec` run scripts during creation, but Terraform does not track their result in state, cannot roll them back, and a plan will say "no changes" so they never re-run. Prefer cloud-init or user data, prebuilt images (Packer), or Ansible for in-machine setup. A `local-exec` that writes a local config file is a low-risk use. If you do use one, trigger it with `-replace`.

<!-- simple: Provisioners run scripts as part of creation, but Terraform cannot see what they did. Use them only when nothing better exists. -->
<!-- deep: <code>local-exec</code> and <code>remote-exec</code> are not tracked in state and cannot be rolled back. Prefer user data, images, cloud-init or a configuration tool such as Ansible. -->

### Testing and scanning IaC
Layered checks, cheapest first: `terraform fmt -check` (style), `terraform validate` (syntax and references), `tflint` (provider-aware lint), `terraform test` (built-in tests with `.tftest.hcl` files, 1.6+), policy scanners (Checkov, Trivy config, formerly tfsec), and finally a plan in a throwaway environment. Plan success does not mean safe: a public bucket or an SSH rule open to `*` is valid code. Put the scanner in CI so it cannot be skipped like a local pre-commit hook.

<!-- simple: Check cheaply first and expensively later: format, validate, lint, test, scan, then plan. -->
<!-- deep: <code>terraform fmt -check</code>, <code>validate</code>, tflint, <code>terraform test</code>, security scanners such as Checkov and Trivy, then plan review. A valid plan can still be insecure. -->

### Terraform vs Ansible vs Pulumi vs CloudFormation vs CDK
- **Terraform / OpenTofu:** declarative, agentless, multi-cloud, HCL, keeps state. Talks to cloud APIs.
- **Ansible:** agentless over SSH, configures inside machines, uses inventory and playbooks. Pair it with Terraform (Terraform output feeds the Ansible inventory); avoid making the two overlap.
- **Pulumi:** same declarative model but written in real languages (Python, TypeScript, Go), so you get loops, classes and unit tests.
- **CloudFormation:** AWS-only, JSON or YAML templates, stacks and change sets, state kept by AWS. **AWS CDK** writes imperative code that generates CloudFormation. Bicep/ARM is the Azure equivalent.
Known Terraform weaknesses: state is a single point of failure, drift is not auto-corrected, it is not natively GitOps (no Argo CD support), large stacks get complex, and provider upgrades can bring breaking changes.

<!-- simple: Terraform describes what should exist, Ansible configures what runs on it, and tools like Pulumi, CloudFormation and CDK are alternatives with different trade-offs. -->
<!-- deep: Terraform and OpenTofu are declarative and multi-cloud with state. Ansible is agentless and procedural for configuration. Pulumi and CDK use general-purpose languages. CloudFormation is AWS-native. -->

### OpenTofu: the open fork, and when it matters
In August 2023 HashiCorp changed Terraform's licence from open source to the **Business Source License**. Using it to manage your own infrastructure is still allowed. Building a competing product on it is not. Part of the community copied the last open version and continued it as **OpenTofu**, which now belongs to the Linux Foundation and is a CNCF project.

For daily work they feel the same. OpenTofu reads the same `.tf` files, and the command is `tofu` in place of `terraform`: `tofu init`, `tofu plan`, `tofu apply`. Most providers work with both.

They have grown apart since then, in small ways. OpenTofu added **state encryption** built in, for example, and Terraform has features of its own. The longer a project uses special features of one, the harder it is to move.

- **New project, free choice:** either is fine. Pick one and write it down
- **Company uses HCP Terraform or already has support:** stay with Terraform
- **Licence rules demand open source, or you want built-in state encryption:** OpenTofu
- **Never mix them** on the same state file

Check the current versions and notes before you move. This area still changes quickly.

<!-- simple: Two cooks learned from the same recipe book. One kitchen now has house rules about who may sell the food, and the other stayed open to all. The dishes are still nearly the same, but each cook has begun to add new ones. -->
<!-- deep: Terraform is under BSL 1.1 since version 1.6 and OpenTofu is under MPL 2.0. State formats started out the same, but either tool may write a version that the other refuses, so back up the state before a move and test with a plan that shows no changes. OpenTofu uses its own registry at registry.opentofu.org. -->

## Commands and examples
### Install Terraform on Ubuntu (HashiCorp apt repo)
Use the signed package repository; avoid manual downloads that break your PATH.
```bash
sudo apt update && sudo apt install -y gnupg curl lsb-release
# add HashiCorp's signing key and repo
curl -fsSL https://apt.releases.hashicorp.com/gpg | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update && sudo apt install -y terraform
terraform version                      # confirm it runs
terraform -install-autocomplete        # optional tab completion (restart shell)
```

**Predict first.** Why use the signed HashiCorp repository? <details><summary>Check your prediction</summary>Package updates stay signed and your PATH stays clean, unlike manual downloads. Not run here: needs root and network.</details>

**Trace it.**
1. Add the key and repository.
2. Update.
3. Install terraform.
4. Check the version.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___
```
<details><summary>Check the blanks</summary><code>version</code></details>

### Let your user talk to Docker (for the free local labs)
The Docker provider uses the Docker socket, so your user must be in the `docker` group.
```bash
sudo usermod -aG docker "$USER"        # log out and back in afterwards
docker ps                              # must work without sudo
```

**Predict first.** Why must your user be in the docker group? <details><summary>Check your prediction</summary>The Docker provider talks to the Docker socket. Group membership gives root-equivalent power, so this is for labs. Not run here: needs root.</details>

**Trace it.**
1. Add the user to the group.
2. Log out and in.
3. Test docker ps.
4. Run terraform.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo usermod -aG docker "$___"
```
<details><summary>Check the blanks</summary><code>USER</code></details>

### Core workflow
The four commands you will type all day.
```bash
terraform init                         # download providers, set up backend, write lock file
terraform fmt -recursive               # auto-format all .tf files
terraform validate                     # syntax and reference check, no API calls
terraform plan -out=tfplan             # preview and save the exact plan
terraform apply tfplan                 # apply the saved plan (no extra prompt)
terraform destroy                      # delete everything in state (asks to confirm)
```

**Predict first.** Which command shows what would change without changing it? <details><summary>Check your prediction</summary><code>terraform plan</code>. <code>apply</code> executes and <code>destroy</code> removes. Not run here: no providers are installed.</details>

**Trace it.**
1. init.
2. plan.
3. apply.
4. destroy.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform ___
terraform plan
terraform apply
```
<details><summary>Check the blanks</summary><code>init</code></details>

### Minimal project: a container with the Docker provider
A complete first config; no cloud account needed.
```hcl
# main.tf
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    docker = { source = "kreuzwerker/docker", version = "~> 3.0" }
  }
}

provider "docker" {}                      # uses unix:///var/run/docker.sock by default

resource "docker_image" "nginx" {
  name         = "nginx:1.27-alpine"      # pin a tag, never rely on latest
  keep_locally = true                     # do not delete the image on destroy
}

resource "docker_container" "web" {
  name  = "tf-web"
  image = docker_image.nginx.image_id     # reference creates the dependency
  ports {
    internal = 80
    external = var.host_port
  }
}
```

**Predict first.** What is created by this first project? <details><summary>Check your prediction</summary>A Docker image and container running nginx on a host port, with no cloud account needed. Not run here: no Docker.</details>

**Trace it.**
1. Pin Terraform and provider versions.
2. Pull the image resource.
3. Create the container.
4. Output the URL.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
resource "docker_container" "web" {
  image = docker_image.nginx.___
}
```
<details><summary>Check the blanks</summary><code>image_id</code></details>

### Variables, validation, locals and outputs
Typical `variables.tf` and `outputs.tf`.
```hcl
# variables.tf
variable "host_port" {
  type        = number
  default     = 8080
  description = "Host port for the web container"
  validation {
    condition     = var.host_port >= 1024 && var.host_port <= 65535
    error_message = "Use an unprivileged port between 1024 and 65535."
  }
}

variable "api_token" {
  type      = string
  sensitive = true                        # hidden in CLI output (still in state!)
  default   = null
}

locals {
  common_labels = { managed_by = "terraform", project = "statusboard" }
}

# outputs.tf
output "url" {
  value = "http://localhost:${docker_container.web.ports[0].external}"
}
output "container_id" {
  value     = docker_container.web.id
  sensitive = false
}
```

**Predict first.** Which setting rejects a bad port? <details><summary>Check your prediction</summary>A <code>validation</code> block with a condition on the variable. Not run here: no Terraform run.</details>

**Trace it.**
1. Declare the type.
2. Add a default.
3. Add a validation condition.
4. Expose an output.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
validation {
  condition = var.host_port ___ 1024
}
```
<details><summary>Check the blanks</summary><code>&gt;=</code></details>

### Supplying variable values
Four ways, shown from weakest to strongest.
```bash
export TF_VAR_api_token='s3cret'                 # env var: never prompts, never committed
cp terraform.tfvars.example terraform.tfvars     # real values; keep out of Git
terraform plan -var-file=dev.tfvars              # per-environment file
terraform plan -var='host_port=9090'             # CLI wins over everything else
terraform output -raw url                        # read an output in a script
```

**Predict first.** Which of the four ways to supply variables is weakest? <details><summary>Check your prediction</summary>Defaults in the file are weakest, then <code>terraform.tfvars</code>, then <code>-var-file</code>, then <code>-var</code> and environment <code>TF_VAR_</code> in order of precedence. Not run here: shows commands only.</details>

**Trace it.**
1. Environment variable.
2. tfvars file.
3. -var-file.
4. -var flag.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
export TF_VAR_api_token='s3cret'  # prefix is ___
```
<details><summary>Check the blanks</summary><code>TF_VAR_</code></details>

### Inspect and query state
Use the CLI, never edit the JSON.
```bash
terraform state list                             # every resource Terraform manages
terraform state show docker_container.web        # all attributes of one resource
terraform show                                   # human-readable full state or a saved plan
terraform state mv docker_container.web docker_container.site   # rename in state only
terraform state rm docker_container.web          # forget it without destroying it
terraform console                                # REPL: try expressions and functions
```

**Predict first.** Why use the CLI instead of editing the state JSON? <details><summary>Check your prediction</summary>The CLI keeps the state consistent and locked, while hand edits can corrupt it. Not run here: no state exists.</details>

**Trace it.**
1. List resources.
2. Show one.
3. Move or remove with the CLI.
4. Never edit JSON.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform state ___
```
<details><summary>Check the blanks</summary><code>list</code></details>

### Detect and fix drift
Change something by hand, then let Terraform notice.
```bash
docker rm -f tf-web                              # simulate a manual change
terraform plan                                   # shows 1 to add: Terraform wants it back
terraform apply -refresh-only                    # accept real-world values into state only
terraform apply -replace=docker_container.web    # force a clean rebuild of one resource
```

**Predict first.** What does the next plan show after the container is removed by hand? <details><summary>Check your prediction</summary>A proposed creation of the missing container, because the real world no longer matches the code. Not run here: no Docker.</details>

**Trace it.**
1. Remove the container manually.
2. Run plan.
3. Read the diff.
4. Apply to fix.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ -f tf-web
```
<details><summary>Check the blanks</summary><code>rm</code></details>

### for_each: several similar resources
Keyed instances are safer than `count`.
```hcl
variable "sites" {
  type    = map(number)                 # name => host port
  default = { blog = 8081, docs = 8082 }
}

resource "docker_container" "site" {
  for_each = var.sites
  name     = "site-${each.key}"
  image    = docker_image.nginx.image_id
  ports {
    internal = 80
    external = each.value
  }
}

output "site_ports" { value = { for k, c in docker_container.site : k => c.ports[0].external } }
```

**Predict first.** Why is for_each safer than count here? <details><summary>Check your prediction</summary>Each site is keyed by name, so deleting one does not shift the others. Not run here: no Terraform run.</details>

**Trace it.**
1. Define a map of sites.
2. Iterate with for_each.
3. Use each.key and each.value.
4. Remove one safely.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
for_each = var.___
```
<details><summary>Check the blanks</summary><code>sites</code></details>

### A reusable module
Same code, different inputs.
```hcl
# modules/app/variables.tf
variable "env"  { type = string }
variable "port" { type = number }

# modules/app/main.tf
resource "docker_container" "app" {
  name  = "app-${var.env}"
  image = "nginx:1.27-alpine"
  ports {
    internal = 80
    external = var.port
  }
}

# modules/app/outputs.tf
output "name" { value = docker_container.app.name }

# root main.tf: call it twice
module "dev"   { source = "./modules/app"  env = "dev"   port = 8081 }
module "stage" { source = "./modules/app"  env = "stage" port = 8082 }
```

**Predict first.** What changes per call of the module? <details><summary>Check your prediction</summary>The inputs (env and port), producing differently named copies of the same resources. Not run here: no Terraform run.</details>

**Trace it.**
1. Write module variables.
2. Write resources.
3. Call it twice.
4. Read outputs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
module "dev" {
  source = "./modules/___"
}
```
<details><summary>Check the blanks</summary><code>app</code></details>

### Data sources and templatefile
Look things up and render config files.
```hcl
data "docker_registry_image" "nginx" { name = "nginx:1.27-alpine" }   # read-only lookup

# templates/inventory.tpl
# [prod]
# statusboard ansible_host=${ip}
resource "local_file" "inventory" {
  filename = "${path.module}/inventory.ini"
  content  = templatefile("${path.module}/templates/inventory.tpl", { ip = var.server_ip })
}
```

**Predict first.** Does a data source create anything? <details><summary>Check your prediction</summary>No, it only reads. <code>templatefile</code> renders a config file from variables. Not run here: no Terraform run.</details>

**Trace it.**
1. Look up the image.
2. Render a template.
3. Use the result.
4. Plan.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
data "docker_registry_image" "nginx" { name = "nginx:1.27-alpine" }
image = data.docker_registry_image.nginx.___
```
<details><summary>Check the blanks</summary><code>sha256_digest</code></details>

### Remote backend on AWS S3 with native locking
Do this once per team; create the bucket first (enable versioning and encryption).
```hcl
terraform {
  backend "s3" {
    bucket       = "my-team-tfstate"          # created beforehand, versioned, private
    key          = "prod/network/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true                       # server-side encryption of state
    use_lockfile = true                       # native S3 lock, needs Terraform 1.10+
  }
}
```
```bash
terraform init -migrate-state                    # copies local state into the new backend
terraform init -backend-config="key=stage/network/terraform.tfstate"   # per-env override
```

**Predict first.** What does native locking in the S3 backend protect against? <details><summary>Check your prediction</summary>Two people applying at once and corrupting state. Not run here: needs an account.</details>

**Trace it.**
1. Create the bucket.
2. Enable versioning and encryption.
3. Configure the backend.
4. Run init.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
backend "s3" {
  use_lockfile = ___
}
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Import existing resources and move code safely
Config-driven import and refactor blocks (Terraform 1.5+).
```hcl
import {
  to = docker_container.web                      # address in your code
  id = "d3adb33f..."                             # the real container ID
}

moved {
  from = docker_container.web                    # renamed or moved into a module:
  to   = module.app.docker_container.app         # state follows, nothing is destroyed
}
```
```bash
terraform plan -generate-config-out=generated.tf   # draft HCL for the imported object
# Old CLI form still works: terraform import hostinger_vps.prod <vps-id>
```

**Predict first.** What does an import block do? <details><summary>Check your prediction</summary>It adopts an existing real object into state without recreating it, and moved blocks rename addresses safely. Not run here: no Terraform run.</details>

**Trace it.**
1. Write the resource.
2. Add an import block.
3. Plan shows no create.
4. Apply the import.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import {
  to = docker_container.web
  id = "___"
}
```
<details><summary>Check the blanks</summary><code>container-id</code></details>

### lifecycle and provisioner example
Protect precious resources; use local-exec sparingly.
```hcl
resource "docker_volume" "data" {
  name = "statusboard-data"
  lifecycle { prevent_destroy = true }           # plan fails if it would delete this
}

resource "terraform_data" "note" {
  triggers_replace = [var.host_port]             # re-run when this value changes
  provisioner "local-exec" {
    command = "echo 'deployed on port ${var.host_port}' >> deploy.log"
  }
}
```

**Predict first.** What does <code>prevent_destroy</code> do? <details><summary>Check your prediction</summary>It makes a plan fail if the resource would be destroyed, protecting precious data. Not run here: no Terraform run.</details>

**Trace it.**
1. Add a lifecycle block.
2. Set prevent_destroy.
3. Try to destroy.
4. Read the error.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
lifecycle {
  ___ = true
}
```
<details><summary>Check the blanks</summary><code>prevent_destroy</code></details>

### terraform test (built-in tests)
Fast checks without creating anything (Terraform 1.6+).
```hcl
# tests/ports.tftest.hcl
run "rejects_privileged_port" {
  command = plan
  variables { host_port = 80 }
  expect_failures = [var.host_port]              # the validation block must fire
}

run "accepts_default" {
  command = plan
  assert {
    condition     = var.host_port == 8080
    error_message = "default port changed unexpectedly"
  }
}
```
```bash
terraform test                                   # runs every .tftest.hcl
```

**Predict first.** Why can <code>terraform test</code> run without creating anything? <details><summary>Check your prediction</summary>With <code>command = plan</code> it only checks assertions against the plan. Not run here: needs Terraform 1.6 or newer.</details>

**Trace it.**
1. Write a run block.
2. Provide a bad value.
3. Expect a failure.
4. Run terraform test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
run "rejects_privileged_port" {
  command = ___
}
```
<details><summary>Check the blanks</summary><code>plan</code></details>

### Scan for security problems before applying
Plan will not catch insecure-but-valid code. Free scanners do.
```bash
pip install --user checkov                       # or: pipx install checkov
checkov -d .                                     # scan the directory, lists failed checks
sudo apt install -y trivy || true                # tfsec was merged into Trivy
trivy config .                                   # misconfiguration scan of IaC files
# tflint (provider-aware lint): see https://github.com/terraform-linters/tflint
```
```hcl
# Insecure but valid: scanners flag this, plan does not
resource "aws_security_group_rule" "ssh_open" {
  type = "ingress"  from_port = 22  to_port = 22  protocol = "tcp"
  cidr_blocks       = ["0.0.0.0/0"]              # FIX: your own x.x.x.x/32 or a bastion
  security_group_id = aws_security_group.web.id
}
```

**Predict first.** Why scan if plan already succeeded? <details><summary>Check your prediction</summary>Plan shows what changes, not whether it is secure. Scanners catch things like open ports and unencrypted storage. Not run here: needs the tools.</details>

**Trace it.**
1. Install Checkov.
2. Scan the folder.
3. Read failures.
4. Fix before apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
checkov -d ___
```
<details><summary>Check the blanks</summary><code>.</code></details>

### Keep secrets and state out of Git
Do this before your first commit.
```bash
cat >> .gitignore <<'EOF'
.terraform/
*.tfstate
*.tfstate.*
*.tfvars
!terraform.tfvars.example
crash.log
*.pem
.env
EOF
git add .terraform.lock.hcl                      # DO commit the provider lock file
pip install --user pre-commit && pre-commit install   # add gitleaks hook in .pre-commit-config.yaml
```

**Predict first.** Which files must never be committed? <details><summary>Check your prediction</summary>State files, <code>.terraform/</code> and tfvars that hold secrets. Not run here: only edits .gitignore.</details>

**Trace it.**
1. Edit .gitignore first.
2. Ignore .terraform and state.
3. Ignore tfvars.
4. Keep an example file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cat >> .gitignore <<'EOF'
.terraform/
*.___
EOF
```
<details><summary>Check the blanks</summary><code>tfstate</code></details>

### Provider example from the course: Hostinger VPS
Pin the provider and keep the token in an env var. Attribute names vary by provider version, so check the registry docs.
```hcl
terraform {
  required_providers {
    hostinger = { source = "hostinger/hostinger", version = "0.1.22" }
  }
}
provider "hostinger" { api_token = var.hostinger_api_token }

resource "hostinger_vps" "prod" {
  plan           = var.plan
  data_center_id = var.data_center_id
  template_id    = var.template_id
  hostname       = var.hostname
  password       = var.root_password
}
output "vps_ip" { value = hostinger_vps.prod.ipv4_address }   # feeds the Ansible inventory
```
```bash
export TF_VAR_hostinger_api_token='...'          # never prompted, never committed
# If import is unsupported by your pinned version, upgrade the pin and re-init:
rm -rf .terraform .terraform.lock.hcl && terraform init -upgrade
terraform import hostinger_vps.prod <vps-id>
```

**Predict first.** Where does the provider token come from? <details><summary>Check your prediction</summary>An environment variable, not the code. Attribute names vary by provider version, so check the registry docs. Not run here: needs a Hostinger account.</details>

**Trace it.**
1. Pin the provider.
2. Read the token from env.
3. Describe the VPS.
4. Output the IP.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
provider "hostinger" {
  api_token = var.___
}
```
<details><summary>Check the blanks</summary><code>api_token</code></details>

### AWS provider with a safe starter (free-tier aware)
Only use real cloud after the local labs. Credentials come from your CLI profile or SSO, never from the code.
```hcl
provider "aws" {
  region  = "us-east-1"
  profile = "dev"                                # from aws configure sso or aws configure
  default_tags { tags = { ManagedBy = "terraform", Env = "dev" } }
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]                 # Canonical
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

resource "aws_instance" "dev" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = "t3.micro"                     # check current free-tier eligibility in your account
  tags          = { Name = "dev-node" }
}
# Always run terraform destroy when finished: running instances cost money.
```

**Predict first.** Where do AWS credentials come from in this starter? <details><summary>Check your prediction</summary>Your CLI profile or SSO, never the code. Use real cloud only after the local labs. Not run here: no account.</details>

**Trace it.**
1. Set the region.
2. Rely on the profile.
3. Tag everything.
4. Plan first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
provider "aws" {
  region = "___"
}
```
<details><summary>Check the blanks</summary><code>us-east-1</code></details>

### GitHub Actions pipeline: plan on PR, apply on merge
Terraform runs only from CI: one accountable identity, reviewed changes, an audit trail. Use OIDC to get short-lived cloud credentials instead of stored keys.
```yaml
# .github/workflows/terraform.yml
name: terraform
on:
  pull_request: { paths: ["infra/**"] }
  push: { branches: [main], paths: ["infra/**"] }
permissions:
  id-token: write          # lets the job request an OIDC token
  contents: read
jobs:
  plan:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: infra } }
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3        # check the marketplace for the newest major
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::111111111111:role/gha-terraform   # least-privilege role
          aws-region: us-east-1
      - run: terraform fmt -check -recursive
      - run: terraform init -input=false
      - run: terraform validate
      - run: pip install checkov && checkov -d .   # block insecure code
      - run: terraform plan -input=false -out=tfplan
      - uses: actions/upload-artifact@v4
        with: { name: tfplan, path: infra/tfplan }
  apply:
    needs: plan
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production                       # requires manual approval in repo settings
    defaults: { run: { working-directory: infra } }
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::111111111111:role/gha-terraform
          aws-region: us-east-1
      - uses: actions/download-artifact@v4
        with: { name: tfplan, path: infra }
      - run: terraform init -input=false
      - run: terraform apply -input=false tfplan  # apply exactly what was reviewed
```

**Predict first.** When does apply run in this pipeline? <details><summary>Check your prediction</summary>Only on merge to main; pull requests run plan. One accountable identity and reviewed changes give an audit trail. Not run here: needs GitHub and a cloud.</details>

**Trace it.**
1. Plan on pull request.
2. Review the plan.
3. Merge.
4. Apply on main.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if: github.ref == 'refs/heads/___'
```
<details><summary>Check the blanks</summary><code>main</code></details>

### Hand Terraform outputs to Ansible
Terraform creates the server; Ansible configures it.
```bash
terraform output -raw vps_ip                       # print the IP only
printf '[prod]\nstatusboard ansible_host=%s\n\n[prod:vars]\nansible_user=root\n' \
  "$(terraform output -raw vps_ip)" > ../ansible/inventory.ini
ansible prod -m ping                               # expect "pong"
ansible-playbook ../ansible/bootstrap.yml          # then deploy.yml for each release
```

**Predict first.** Why output the IP with <code>-raw</code>? <details><summary>Check your prediction</summary>Raw prints the value with no quotes, so scripts can use it directly. Not run here: needs applied state.</details>

**Trace it.**
1. Create the server.
2. Read the IP.
3. Write an inventory.
4. Run Ansible.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
terraform output -___ vps_ip
```
<details><summary>Check the blanks</summary><code>raw</code></details>

### Plan and apply with OpenTofu, no cloud account
`terraform_data` is built in, so nothing is downloaded and nothing is rented.
```bash
cd "$(mktemp -d)"
cat > main.tf <<'TF'
variable "env" { default = "lab" }
resource "terraform_data" "site" { input = "site-${var.env}" }
output "name" { value = terraform_data.site.output }
TF
tofu init -no-color | grep -i 'successfully'
tofu apply -auto-approve -no-color | grep -E 'Apply complete|name ='
tofu plan -no-color | grep 'No changes'
```
Output from a real run:
```text
OpenTofu has been successfully initialized!
  + name = (known after apply)
Apply complete! Resources: 1 added, 0 changed, 0 destroyed.
name = "site-lab"
No changes. Your infrastructure matches the configuration.
```

**Predict first.** What does the second plan say, after the apply? <details><summary>Check your prediction</summary>No changes. The real state already matches the files. I ran it with OpenTofu 1.10.6.</details>

**Trace it.**
1. The files are ordinary HCL and would work with Terraform too.
2. init prepares the folder.
3. apply creates the pretend resource and prints the output.
4. The second plan proves that nothing is left to do.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
___ init && tofu ___
```
<details><summary>Check the blanks</summary><code>tofu</code>, <code>apply</code></details>

## Try it
### Lab 1: First apply, state and destroy (local, free)
Goal: install Terraform, run the full workflow and read the state.
1. Install Terraform with the apt commands above and add yourself to the `docker` group (re-login).
2. `mkdir -p ~/tf-lab1 && cd ~/tf-lab1` and create `main.tf` from the "Minimal project" example, with `variable "host_port" { default = 8080 }` and the `url` output added.
3. Run `terraform init`, then `terraform fmt`, `terraform validate`, `terraform plan -out=tfplan`. Read the plan: it should say 2 to add.
4. Run `terraform apply tfplan`.
5. Run `terraform state list` and `terraform state show docker_container.web`.
6. Run `terraform destroy` and answer `yes`.

**Verify:** after step 4, `curl -sI http://localhost:8080 | head -1` prints `HTTP/1.1 200 OK` and `docker ps --format '{{.Names}}'` lists `tf-web`. After step 5 the list shows `docker_container.web` and `docker_image.nginx`. After step 6 `docker ps -a | grep tf-web` prints nothing.

### Lab 2: Variables, outputs, for_each and drift
Goal: parameterise the project, create several containers, and watch Terraform repair drift.
1. In `~/tf-lab2` copy Lab 1, then replace the single container with the `for_each` example (`blog = 8081`, `docs = 8082`).
2. Add the `host_port` validation block, then try `terraform plan -var='host_port=80'` and read the error. Use `terraform.tfvars` to override the `sites` map.
3. Run `terraform apply -auto-approve`.
4. Simulate a manual change: `docker rm -f site-blog`.
5. Run `terraform plan`, read what it wants to do, then `terraform apply -auto-approve`.
6. Open `terraform console` and evaluate `var.sites` and `keys(var.sites)`.

**Verify:** `terraform output site_ports` prints both names with their ports. After step 4 the plan shows `Plan: 1 to add, 0 to change, 0 to destroy`. After step 5, `docker ps --format '{{.Names}}'` lists `site-blog` and `site-docs` again, and a second `terraform plan` prints `No changes.`

### Lab 3: Modules, tests and a security scan
Goal: refactor into a reusable module, test it, and scan the code.
1. In `~/tf-lab3` create `modules/app` with variables `env` and `port` and the container resource from the module example.
2. Call the module twice (dev on 8081, stage on 8082) from the root `main.tf` and run `terraform init` (it must re-run when a module is added), then `apply`.
3. Add `tests/ports.tftest.hcl` (adapt the example to the module's variables with `command = plan`) and run `terraform test`.
4. Install Checkov and run `checkov -d .`. Then add the insecure `aws_security_group_rule` example in a separate file `bad.tf`, rerun Checkov and read the failed check. Change the CIDR to `10.0.0.0/16`, rerun, and delete `bad.tf` (you never apply it).
5. Add the `.gitignore` block, `git init`, commit, and confirm `git status` shows no `.terraform/` or state files.

**Verify:** `terraform state list` shows `module.dev.docker_container.app` and `module.stage.docker_container.app`. `terraform test` ends with `Success!` and a pass count. Checkov prints `FAILED` for the open SSH check before the fix and fewer failures after. `git ls-files` lists `.terraform.lock.hcl` but no `*.tfstate`.

### Lab 4: Refactor safely with moved and import
Goal: adopt a hand-made container and rename code without destroying anything.
1. Create a container by hand: `docker run -d --name manual-web -p 8090:80 nginx:1.27-alpine`.
2. Write a `docker_container.adopted` block with `name = "manual-web"`, the same image and port mapping, plus an `import` block whose `id` comes from `docker inspect -f '{{.Id}}' manual-web`.
3. Run `terraform plan` and confirm it says `1 to import`. Adjust arguments until the plan shows no unwanted replacement, then `terraform apply`.
4. Rename the resource to `docker_container.legacy` and add a `moved` block from the old address to the new one. Run `terraform plan`.
5. Add `lifecycle { prevent_destroy = true }` and try `terraform destroy` to see the guard fire. Remove the guard and destroy.

**Verify:** after step 3, `terraform state list` includes `docker_container.adopted` while `docker ps` still shows the same container ID. After step 4 the plan says `0 to add, 0 to change, 0 to destroy` (a move only). In step 5 the destroy fails with `Instance cannot be destroyed`.

### Lab 5: Project capstone: ship the Statusboard app through the whole pipeline
Goal: take one app (Express API plus React web, from the DevOps Advanced layout `app/server`, `app/web`, `ops/`) through Terraform, scan, CI and Ansible handoff. Locally the Docker provider stands in for the VPS; later you swap in the Hostinger or AWS provider.
1. Create `ops/terraform/dev/` containing: a `docker_network` named `statusboard`; two `docker_image` resources built from `../../../app/server` and `../../../app/web` using a `build { context = "..." }` block (or use `nginx:1.27-alpine` for both if you have not built images yet); two `docker_container` resources attached to the network; a `docker_volume` with `prevent_destroy`.
2. Put ports and image tags in `variables.tf`, real values in an ignored `terraform.tfvars`, and commit a `terraform.tfvars.example`.
3. Add `outputs.tf` exposing `web_url` and a `local_file` that writes `ops/ansible/inventory.ini` using `templatefile` (use `127.0.0.1` locally, the `vps_ip` output on a real server).
4. Run `terraform fmt -check`, `validate`, `checkov -d .`, then `plan -out=tfplan` and `apply tfplan`.
5. Create a GitHub repo, add `.github/workflows/terraform.yml` (the lint, scan and plan stages are enough locally; keep the apply job for your real server), and open a pull request to see the checks run.
6. Optional real-server step: switch to the `hostinger` provider (pin the exact version, token via `TF_VAR_hostinger_api_token`), apply, then run `ansible prod -m ping` and `ansible-playbook bootstrap.yml`. Hostinger will charge your card, and creating a VPS without a payment method fails at apply. Destroy it when finished.

**Verify:** `terraform output web_url` prints a URL and `curl -sI "$(terraform output -raw web_url)" | head -1` returns `HTTP/1.1 200 OK`. `cat ops/ansible/inventory.ini` shows the `[prod]` group with the host line. `checkov -d .` shows no failed checks you have not consciously suppressed. The PR shows a green `plan` job, and `git ls-files | grep -E 'tfstate|tfvars$'` prints nothing.

## Common mistakes
- **Two teammates' plans disagree, or a resource gets created twice** — each person has a local state file → move to a remote backend with locking and make CI the only writer.
- **Secrets or the whole infrastructure map appear in a Git repo** — `terraform.tfstate`, `*.tfvars` or a `.pem` was committed → add them to `.gitignore` before the first commit, remove them from history, rotate every exposed secret, and store state remotely encrypted.
- **Plan wants to destroy and recreate something unexpectedly (`-/+`)** — you changed an argument that cannot be updated in place, or switched from `count` to `for_each` → read the plan symbols and the "forces replacement" note, use `moved` blocks, and use `prevent_destroy` on precious resources.
- **`count` removes the wrong item** — deleting an element from the middle of a list shifts every index → use `for_each` with stable string keys.
- **Plan says "no changes" but your provisioner never ran** — provisioners are not tracked in state → trigger with `terraform apply -replace=ADDR`, or move the work to user data or Ansible.
- **Plan or apply prompts for a variable in CI and hangs** — a new variable has no default or value → supply a default, `terraform.tfvars`, `TF_VAR_*` or `-var`, and run with `-input=false` in automation.
- **Provider or CLI behaves differently on another machine** — versions are unpinned or `.terraform.lock.hcl` is not committed → set `required_version` and provider constraints and commit the lock file. Real case: provider 0.1.3 did not support `import` for `hostinger_vps`; moving the pin to the newer 0.1.22 and running `terraform init -upgrade` fixed it.
- **A manual console change keeps getting reverted (or silently diverges)** — drift between real infrastructure and state → run `terraform plan` regularly, use `apply -refresh-only` to accept real values, fix the code if the change was right, and restrict console write access.
- **`protocol = -1` or a typo like `local_exec` is rejected** — wrong type or name → quote `"-1"` as a string, and remember provisioner types use hyphens (`local-exec`) while resource types use underscores.
- **A valid plan produced an insecure deployment** — the plan checks syntax and graph, not security (an SSH rule open to `0.0.0.0/0`, a public bucket) → add Checkov or Trivy config scanning to CI and fail the build on critical findings.
- **Plan is slow or fails on a working setup after upgrading** — old tutorials use removed features (`terraform remote config`, `taint`, `terraform refresh`) → use backend blocks, `-replace`, and `-refresh-only`.
- **Module will not initialise** — `source` points at a single `.tf` file → point it at a directory and re-run `terraform init` whenever you add a module or provider.
- **Bill shock from forgotten test resources** — labs left running in the cloud (instances, NAT gateways, EKS clusters) → run `terraform destroy` after every lab, set a budget alert, and work in the right region and account (check before you apply).
- **Apply was blocked: "Error acquiring the state lock"** — a previous run crashed or another run is in progress → confirm nobody is applying, then `terraform force-unlock LOCK_ID` as a last resort.
- **A `sensitive` variable still leaks** — `sensitive = true` hides CLI output only; the value is stored in plain text in state → protect the state file itself and prefer ephemeral values or write-only arguments (1.10+/1.11+ where the provider supports them).

## Security notes
- Never hard-code access keys, tokens or passwords in `.tf` files. Use CLI profiles, SSO, environment variables (`TF_VAR_*`), or short-lived credentials. The workshop style of attaching AdministratorAccess to a lab IAM user is for learning only; real work needs least-privilege policies.
- State holds secrets and infrastructure details. Store it in an encrypted remote backend (for example S3 with `encrypt = true`, versioning on, public access blocked), restrict who can read it, give humans read-only access, and let only the pipeline identity write. Never commit `*.tfstate`, `*.tfvars` with secrets, or private keys.
- Run Terraform from CI, not laptops: a single accountable identity, pull-request review, revert-by-commit rollback, and an audit trail. Require manual approval (a protected environment) before production applies.
- Replace long-lived static cloud keys in CI with OIDC: the workflow requests a short-lived token from the CI provider and assumes a role limited to one repository and branch. A secrets manager with dynamic secrets (for example HashiCorp Vault issuing a credential valid for minutes) is the same idea. Static keys stored as repo secrets are visible to many people, rarely rotate and give no per-person accountability.
- Scan IaC on every pull request with Checkov or Trivy config (tfsec is now part of Trivy) and add Gitleaks or TruffleHog to catch committed secrets. Pre-commit hooks help but can be skipped, so enforce the same checks in CI.
- Apply least privilege in the code itself: no `0.0.0.0/0` on SSH or databases (use your own /32, a bastion, VPN or SSM Session Manager), private subnets for sensitive resources, block public access on storage buckets, encrypt volumes and buckets, prefer ed25519 SSH keys.
- Pin provider and module versions, commit the lock file, and use only trusted registry modules; a compromised or unpinned module runs with your credentials. Treat provider upgrades like dependency upgrades: read changelogs and test in dev first.
- Limit blast radius: separate state and credentials per environment and per component, use `prevent_destroy` on data stores, and require a plan review for any replace or destroy.
- Guard against cost abuse: IaC makes it easy to create many machines, so set budgets, quotas and policy limits and review resource counts in the plan.
- Mark outputs and variables `sensitive = true` to avoid accidental display in logs, remembering that this does not encrypt state. Avoid printing plans publicly if they include secrets.

## Interview questions
**Q:** What is Infrastructure as Code and why use it?
**A:** It is managing infrastructure through version-controlled, reviewable, repeatable code instead of manual steps. It brings consistency across environments, fast rebuilds, an audit trail, peer review and easier disaster recovery.

**Q:** Declarative versus imperative IaC?
**A:** Declarative (Terraform, CloudFormation, Pulumi) states the desired end state and the tool computes the steps; imperative (shell scripts, Chef recipes) lists the steps to run. Declarative tools are idempotent, so reruns are safe.

**Q:** What is the Terraform state file and why is it risky?
**A:** It maps your resource blocks to real objects and records their attributes, so Terraform can plan diffs. It can contain secrets and is a single point of failure, so keep it remote, encrypted, locked and out of Git, and never edit it by hand.

**Q:** Explain plan versus apply versus destroy.
**A:** `plan` shows what would change and executes nothing; `apply` carries out the changes through provider APIs and updates the state; `destroy` removes everything in the state. Best practice is to save a plan and apply that exact file.

**Q:** What is a provider and what does `terraform init` do?
**A:** A provider is a plugin that calls one platform's API. `init` downloads providers and modules, configures the backend and writes `.terraform.lock.hcl`, which you should commit.

**Q:** Resource versus data source?
**A:** A resource creates and manages an object; a data source only reads existing information, such as the latest AMI. Data sources never change infrastructure.

**Q:** Why use an S3 backend with locking, and how has locking changed?
**A:** Remote state is shared, encrypted and versioned, and the lock stops two applies from running at once. Newer Terraform (1.10+) supports native S3 locking with `use_lockfile = true`, replacing the DynamoDB lock table.

**Q:** `count` versus `for_each`?
**A:** `count` indexes copies by number, so removing a middle item shifts indexes and can destroy the wrong resources. `for_each` uses stable keys, so each item is added or removed independently; prefer it.

**Q:** Terraform versus Ansible: how do they work together?
**A:** Terraform provisions infrastructure through cloud APIs and tracks state; Ansible configures the inside of machines over SSH. Terraform's output (the server IP) feeds Ansible's inventory, and you should avoid overlap between them.

**Q:** Scenario: someone changed a security group in the console. What do you do?
**A:** Run `terraform plan` to see the drift. If the change was wrong, apply to revert it; if it should stay, update the code (or use `apply -refresh-only` to record it) and then restrict console write access so it does not recur.

**Q:** Scenario: plan succeeds but a reviewer is worried the config is insecure. What now?
**A:** A plan only validates syntax and the graph, not security. Run a scanner such as Checkov or Trivy config locally and in CI, restrict rules to least privilege, and fail the pipeline on critical findings.

**Q:** Why discourage provisioners?
**A:** Their results are not tracked in state, they cannot be rolled back, and plans show no changes, so they hide imperative steps. Use user data, prebuilt images or Ansible instead.

**Q:** What are modules and how do you use them well?
**A:** A module is a folder of Terraform code called with inputs and outputs, used for reuse across environments. Keep them small, pin versions, point `source` at a directory, and prefer well-maintained registry modules.

**Q:** How do you adopt resources that already exist?
**A:** Use an `import` block (Terraform 1.5+, optionally with `-generate-config-out`) or the older `terraform import` command, then adjust the code until the plan shows no changes. A `moved` block handles renames and refactors without destroying anything.

**Q:** How would you run Terraform in a team safely?
**A:** Code in Git, changes through pull requests, CI runs fmt, validate, scan and plan, and a gated apply on merge. State sits in an encrypted remote backend with locking, split per environment, with short-lived OIDC credentials.

**Q:** What are Terraform's main weaknesses, and what is OpenTofu?
**A:** State is a single point of failure, drift is not auto-corrected, it is not natively GitOps and large stacks get complex. OpenTofu is the open-source fork of Terraform created after the 2023 licence change, and it uses the same configuration language.

## Quiz
### Which command previews changes without modifying any infrastructure?
- [ ] terraform apply
- [x] terraform plan
- [ ] terraform init
- [ ] terraform destroy
> `plan` computes the diff between code, state and reality and executes nothing.

### What is the main reason to keep `.terraform.lock.hcl` in Git?
- [ ] It stores your cloud passwords
- [ ] It is the state file
- [x] It pins provider versions and checksums so every run uses the same providers
- [ ] It speeds up `terraform fmt`
> The lock file records exact provider versions, giving reproducible runs across machines and CI.

### Why must the state file never be committed to a public or shared repo?
- [ ] It makes `terraform plan` slower
- [x] It can contain secrets and sensitive infrastructure details
- [ ] Git cannot store JSON files
- [ ] Terraform deletes it automatically on commit
> State records resource attributes, including passwords and keys, so it needs an encrypted remote backend instead.

### Which is the safest way to create several similar resources whose list may change over time?
- [ ] count with an index list
- [ ] Copy and paste the resource block
- [x] for_each over a map or set with stable keys
- [ ] A local-exec provisioner loop
> `for_each` keys each instance by a stable string, so adding or removing one item does not shift or destroy others.

### What does a `data` block do?
- [x] Reads existing information without creating anything
- [ ] Creates a new resource
- [ ] Stores secrets in state
- [ ] Defines an output
> Data sources are read-only lookups such as the newest AMI or an existing network.

### Which tool pair is the most common division of labour?
- [ ] Terraform configures packages and Ansible creates VPCs
- [x] Terraform provisions infrastructure and Ansible configures it afterwards
- [ ] Both only work on Kubernetes
- [ ] Ansible stores Terraform's state
> Terraform answers what should exist via cloud APIs; Ansible configures inside the machines, taking Terraform's outputs as inputs.

### A plan succeeded and the review looked fine, yet a firewall allows SSH from 0.0.0.0/0. What would have caught it?
- [ ] terraform fmt
- [ ] terraform validate
- [x] A scanner such as Checkov or Trivy config in CI
- [ ] terraform output
> Validation checks syntax, not security posture; policy scanners flag insecure but valid settings.

### What is the modern way to force one resource to be recreated?
- [ ] terraform taint (deprecated) followed by refresh
- [x] terraform apply -replace=ADDRESS
- [ ] Delete the .terraform folder
- [ ] terraform state rm only
> `-replace` is the current replacement for `taint` and shows the replacement in the plan.

### Which backend setting gives native state locking on S3 in Terraform 1.10 and later?
- [ ] dynamodb_table only
- [ ] lock = true
- [x] use_lockfile = true
- [ ] encrypt = true
> `use_lockfile` enables S3 native locking, which replaces the DynamoDB lock table.

### What does `terraform apply -refresh-only` do?
- [ ] Destroys drifted resources
- [x] Updates state to match real infrastructure without changing infrastructure
- [ ] Re-downloads all providers
- [ ] Rewrites your .tf files
> It records the real-world values in state after drift and is the replacement for the deprecated `terraform refresh`.

### Why is `sensitive = true` on a variable not enough to protect a secret?
- [ ] It makes the variable required
- [x] It only hides the value in CLI output; the value is still stored in state
- [ ] It encrypts the value with KMS
- [ ] It deletes the value after apply
> Sensitivity affects display only, so state still needs encryption and tight access control.

### Recall (AWS): why keep Terraform state in an encrypted, versioned bucket?
- [ ] It runs faster
- [ ] It is smaller
- [ ] It hides the provider
- [x] It can be lost or contain secrets
> State maps code to real objects and can include secrets.

### Recall (Git): which Terraform files must stay out of Git?
- [ ] main.tf
- [ ] variables.tf
- [ ] README
- [x] State and secret tfvars
> State and secrets should not be committed.

### Recall (CI/CD): where should terraform apply run for a team?
- [ ] From any laptop
- [ ] From a shared password
- [ ] Never
- [x] From CI with reviewed changes
> CI gives a single accountable identity and an audit trail.

### What is the safest rule for a team that likes both Terraform and OpenTofu?
- [ ] Let everyone choose per run
- [x] Choose one tool per project and enforce it in the pipeline
- [ ] Use both on the same state so it stays in sync
- [ ] Delete the state between runs
> The state may become unreadable for the other tool. One project, one tool.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `terraform init` | Download providers and modules, configure backend, write lock file |
| `terraform fmt -recursive` | Auto-format all `.tf` files |
| `terraform validate` | Check syntax and references without calling APIs |
| `terraform plan -out=tfplan` | Preview changes and save the exact plan |
| `terraform apply tfplan` | Apply a saved plan with no extra prompt |
| `terraform apply -auto-approve` | Skip the confirmation prompt (automation only) |
| `terraform destroy` | Delete everything in the state |
| `terraform plan -destroy` | Preview a destroy |
| `terraform output -raw NAME` | Print one output value for scripts |
| `terraform console` | Interactive expression and function playground |
| `terraform state list` / `show` | List managed resources / show one resource's attributes |
| `terraform state mv` / `rm` | Rename an address in state / stop managing without deleting |
| `terraform apply -replace=ADDR` | Force recreate a resource (replaces taint) |
| `terraform apply -refresh-only` | Sync state with reality, change nothing real |
| `terraform import` / `import` block | Adopt an existing resource into state |
| `moved` block | Rename or relocate code without destroying the resource |
| `terraform test` | Run `.tftest.hcl` tests (1.6+) |
| `terraform graph` | Print the dependency graph |
| `terraform workspace new NAME` | Create an extra state in the same config |
| `terraform init -migrate-state` | Move state to a new backend |
| `terraform force-unlock ID` | Release a stuck state lock (last resort) |
| Provider | Plugin that talks to one platform's API |
| Resource / data source | Managed object / read-only lookup |
| Variable / local / output | Input / internal named value / published result |
| State | Terraform's record of the real objects it manages |
| Backend | Where state is stored (local, S3, Azure, GCS) |
| Module | Reusable folder of Terraform code called with inputs |
| `for_each` / `count` | Create many instances (prefer `for_each`) |
| `lifecycle` | `prevent_destroy`, `create_before_destroy`, `ignore_changes` |
| Drift | Real infrastructure differs from state or code |
| `.terraform.lock.hcl` | Provider version lock file (commit it) |
| `TF_VAR_name` | Environment variable that sets variable `name` |
| `checkov -d .` / `trivy config .` | Scan IaC for insecure settings |

## Go deeper
- Day 17 "Everything about Terraform" (Abhishek Veeramalla, video) — workflow, state problems, remote backend, modules, limitations and interview questions.
- Learn Terraform and AWS by Building a Dev Environment (Derek Morgan, freeCodeCamp video) — data sources, state commands, variables precedence and provisioner pitfalls.
- DevSecOps for Terraform in 1 hour (Abhishek Veeramalla, video) — Checkov scanning, Gitleaks, Vault and OIDC short-lived credentials, Terraform in CI.
- Terraform Deployed Successfully But Production Was Exposed (video) — why valid plans can still be insecure, tfsec/Trivy.
- Infrastructure as Code Crash Course (freeCodeCamp with Pulumi) and the AWS CDK Crash Course — declarative vs general-purpose-language IaC, stacks, CloudFormation underpinnings.
- TryHackMe Intro to IaC and Cloud-based IaC walkthroughs — declarative vs imperative, mutable vs immutable, agent-based vs agentless, Terraform vs CloudFormation.
- Effective DevOps with AWS (book) — CloudFormation and Ansible compared as IaC plus configuration management.
- DevOps Advanced field guide: Terraform and Ansible — the Hostinger VPS flow, version-pinning lesson and Ansible handoff.
- https://developer.hashicorp.com/terraform/docs — official language, CLI and backend reference.
- https://registry.terraform.io/ — providers and modules with copy-ready examples.
- https://opentofu.org/docs/ — the open-source fork's documentation.
- https://www.checkov.io/ — IaC scanning policies and usage.
- https://docs.docker.com/ — Docker reference for the local labs.
