---
id: cloud-other
title: Azure, GCP & Serverless
group: Cloud & IaC
order: 16
level: intermediate
time: 9h
summary: Learn how Azure and Google Cloud map to AWS, and how to run code without managing servers using Lambda, Azure Functions and Cloud Run.
clear: true
---
## Overview
AWS is only one of three big public clouds. Microsoft Azure and Google Cloud Platform (GCP) sell almost the same building blocks under different names: virtual machines, object storage, managed databases, identity, networks, and "serverless" compute where you hand over code or a container and the provider runs it. Once you understand the shared model, a new cloud is mostly a vocabulary exercise plus a new CLI.

Serverless is the other half of this lesson. It is not "no servers"; it is "no servers for you to patch, size or keep idle". You pay for work done, the platform scales with demand (often down to zero), and you give up some control (runtime limits, cold starts, vendor-specific triggers). It sits at the deploy and run stages of the DevOps pipeline: your CI job builds an artifact (a zip or a container image), your IaC tool defines the function or service, and monitoring watches it.

After this lesson you will be able to: map AWS, Azure and GCP services to each other; use the `az` and `gcloud` CLIs on Ubuntu; write and run a function locally for all three clouds; describe trigger and binding models; choose between VM, container and function for a workload; deploy a container to Cloud Run with a keyless GitHub Actions pipeline; and avoid the classic cost and security traps (orphaned public IPs, leaked keys, anonymous endpoints, runaway loops).

Cost warning: every example here can be run inside a free tier or free local emulator, but free tiers change and credits expire. Always set a budget alert first, work inside one resource group or project, and delete it when finished.

**You will be able to:**
- Map AWS ideas to Azure and GCP equivalents and read the building blocks of each.
- Place a workload on the shared responsibility spectrum and describe what serverless really means.
- Write a small function with triggers, understand cold starts and limits, and choose between functions, containers and VMs.
- Use workload identity instead of stored keys and pick an IaC tool for multi-cloud.

**Before you start:** You have seen AWS basics ([AWS](#aws)) and can run a container ([Docker](#docker)).

## Why it matters
**Before:** a small team rents a VM for a webhook that fires twice a day. They patch the OS, size the box for peak load, pay for 24 hours of idle time, hand-copy secrets onto the server, and learn only one cloud so every job offer or client using another provider is a blocker. A traffic spike takes the single VM down.

**After:** the webhook is a function or a scale-to-zero container. The platform handles OS patches and scaling, billing follows requests, and identity is attached to the workload instead of passwords stored on a disk. The engineer knows the cloud-neutral pattern (resource group or project, identity, network, compute, storage, events) and can work in whichever cloud the client picked.

**Real-world example:** a church or shop in Nigeria wants a contact-form handler and a nightly report. An HTTP-triggered function plus a timer-triggered function costs close to nothing at low volume, whereas an always-on VM costs the same whether or not anyone visits. A related multi-cloud reality: an organisation may run machine learning on GCP while its databases live on AWS, which is why cloud-neutral tools such as Terraform matter.

Note on the sources: one older book in the notes uses 2015 Azure PowerShell (the AzureRM and ASM cmdlets). Those are retired. This lesson uses the current Azure CLI (`az`), Bicep, and the `Az` PowerShell module. The AWS Lambda limits in older exam notes are also outdated; current figures are given below.

## Diagram
```mermaid
flowchart LR
    DEV[Developer push] --> CI[CI pipeline]
    CI --> ART[Zip or container image]
    ART --> REG[Registry or storage]
    REG --> FN[Function or Cloud Run service]
    EV1[HTTP request] --> FN
    EV2[Timer] --> FN
    EV3[Queue or blob event] --> FN
    FN --> DB[Database or storage]
    FN --> LOG[Logs and metrics]
    ID[Workload identity] -.-> FN
    ID -.-> DB
    IAC[Terraform or Bicep] -.-> FN
    IAC -.-> DB
```

## Core concepts
### The shared cloud model
Every cloud organises things in layers. A top-level billing boundary (AWS account, Azure subscription, GCP project) holds resources. Azure adds a mandatory middle layer, the resource group, which is a folder whose deletion deletes everything inside (excellent for lab cleanup). GCP projects play a similar "delete the project to clean up" role. Within that you create networks, compute, storage and identities in a region.

Analogy: the billing boundary is a building, the resource group is a room, and resources are furniture. Example: `az group delete -n lab-rg` removes the whole room.

<!-- simple: Every cloud is a building with floors: a billing boundary on top, folders under it, then the actual resources. Learn the floors once and you can find them in any cloud. -->
<!-- deep: A billing boundary (AWS account, Azure subscription, GCP project) holds resources. Azure adds resource groups, GCP adds folders and organization. Identity, networks and regions follow similar patterns with different names. -->

### Service mapping across AWS, Azure and GCP
Learn one cloud deeply and translate. Rough equivalents:

| Need | AWS | Azure | GCP |
|---|---|---|---|
| Virtual machine | EC2 | Virtual Machines | Compute Engine |
| Object storage | S3 | Blob Storage | Cloud Storage |
| Function (FaaS) | Lambda | Functions | Cloud Run functions |
| Serverless containers | Fargate, App Runner | Container Apps | Cloud Run |
| Managed Kubernetes | EKS | AKS | GKE |
| Identity and access | IAM | Entra ID plus Azure RBAC | Cloud IAM |
| Secrets | Secrets Manager | Key Vault | Secret Manager |
| Queue / pub-sub | SQS, SNS | Service Bus, Event Grid | Pub/Sub |
| Monitoring | CloudWatch | Azure Monitor | Cloud Monitoring and Logging |
| Native IaC | CloudFormation, CDK | ARM, Bicep | Deployment Manager (legacy), Infrastructure Manager |
| API front door | API Gateway | API Management | API Gateway, Apigee |

The mapping is approximate: features and limits differ, so read each service page before relying on it.

<!-- simple: Learning one cloud deeply is like learning one language well: the others share most of the grammar, so you translate. -->
<!-- deep: Rough equivalents: EC2, Azure VM, Compute Engine; S3, Blob Storage, Cloud Storage; Lambda, Azure Functions, Cloud Functions; EKS, AKS, GKE. Always check details, because behaviour and limits differ. -->

### Cloud load balancers: layer 4 and layer 7
Think of a busy bank. One guard at the gate sends people to whichever hall has space and never asks why they came. Inside, a receptionist reads your form and sends loans to one desk and cards to another. The guard is a **layer 4** load balancer. The receptionist is **layer 7**.

- **Layer 4** looks only at addresses and ports. It is very fast, works for any TCP or UDP traffic, and suits databases, games and anything that is not HTTP.
- **Layer 7** reads the HTTP request. It can route `/api` to one service and `/images` to another, end TLS, and add a web firewall.

| Need | AWS | Azure | Google Cloud |
|---|---|---|---|
| HTTP routing | Application Load Balancer (ALB) | Application Gateway | Application Load Balancer |
| TCP or UDP | Network Load Balancer (NLB) | Azure Load Balancer | Network Load Balancer |
| Worldwide front door | CloudFront or Global Accelerator | Front Door | global Application Load Balancer |

Whichever cloud you use, the parts are the same: a **listener** (port and certificate), **rules**, a **target group** or backend pool, and a **health check**. The health check is what makes it useful. A server that stops answering is taken out, and traffic goes to the rest.

Four things bite beginners:

1. The health check asks for a page that needs a login, so every server looks sick. Use a small `/healthz` page.
2. The servers' firewall does not allow the load balancer in.
3. All the servers are in one zone, so one zone failing takes everything.
4. A server is removed while it still has requests. Turn on **connection draining** so it can finish them.

They cost money every hour, even with no visitors. Delete them after a lab.

<!-- simple: A guard at the gate just points you to a free hall. A receptionist reads your form and picks the right desk. Layer 4 is the guard, layer 7 is the receptionist. -->
<!-- deep: Layer 7 balancers open their own connection to the server, so the app sees the balancer's address and must read X-Forwarded-For for the client. Layer 4 usually passes packets through and can keep the client address. Long-lived connections such as gRPC and websockets stick to one server at layer 4, which is why they can be badly spread there. -->

### Azure building blocks
A VM on Azure silently creates companions: a network interface, a public IP, a virtual network and subnet, a network security group (NSG, the virtual firewall attached to the NIC or subnet) and managed disks. When you delete only the VM, some of these stay behind and keep billing, especially public IPs. Put everything in one resource group and delete the group.

Access: SSH on port 22 with a key pair for Linux, RDP on 3389 for Windows, or Azure Bastion, a browser-based jump service that avoids exposing 22 or 3389 publicly (its subnet must be named exactly `AzureBastionSubnet`, at least /27). Bastion is a paid service, so for cheap labs prefer an NSG rule limited to your own IP.

Bootstrapping: a Linux VM runs cloud-init on first boot; Azure labels this field "Custom data". Same idea as EC2 user data.

<!-- simple: An Azure VM arrives with a family of companions: network card, public address, virtual network, firewall and disk. Putting everything in one resource group means one delete cleans up the lot. -->
<!-- deep: A VM creates a NIC, public IP, VNet and subnet, NSG and disk. Resource groups are the lifecycle boundary. Bicep is Azure's readable IaC and compiles to ARM templates. -->

### GCP building blocks
GCP is project-centric. Enable an API before using it (`gcloud services enable run.googleapis.com`). Networks (VPCs) are global, with regional subnets. Compute Engine VMs, Cloud Storage buckets, and Cloud Run services all live in a project and are governed by IAM roles granted to users or service accounts. A service account is the non-human identity your workload runs as.

Analogy: a service account is a staff badge for an application. Give each app its own badge with only the doors it needs.

<!-- simple: GCP is built around projects. You switch on each service's API before you can use it, and its networks are global. -->
<!-- deep: Enable APIs with <code>gcloud services enable</code>. VPCs are global with regional subnets. Cloud Run runs any container that listens on <code>$PORT</code>. -->

### Shared responsibility spectrum
As you move from VM to container to function, the provider takes more of the stack. On a VM you patch the guest OS and runtime. With a container platform you own the image and app. With a function you own only code and configuration. The provider always owns the physical host and hypervisor. Moving right reduces patching work but also reduces control.

<!-- simple: As you go from VM to container to function, the provider does more of the work, and you do less patching. -->
<!-- deep: On a VM you patch the guest OS and runtime. With containers the platform runs the host, and with functions the provider manages OS and runtime. You always own your code, data and identities. -->

### What serverless really means
Serverless is a degree, not a yes or no. Typical traits: elastic scaling, high availability by default, no infrastructure to manage, scale to zero, and billing by value (requests, duration, memory) rather than idle time. A function platform that never scales to zero, or that you must size manually, is less serverless. Examples across the spectrum: object storage, queues, Cloud Run, Lambda, Functions on the Consumption plan.

<!-- simple: Serverless is a spectrum, not a yes or no. Typical traits: scale automatically, no servers to look after, pay for use, and state kept elsewhere. -->
<!-- deep: Traits include elastic scaling, built-in availability, no infrastructure management and usage billing. It trades control and sometimes latency for operational simplicity. -->

### Functions: triggers, bindings and events
A function is a small handler that the platform invokes when an event arrives. The event source is the trigger. On Azure Functions each function has exactly one trigger and zero or more input and output bindings, which are declarative connectors (for example, read a blob as input, write a queue message as output) so you write less SDK code. Lambda and Cloud Run functions have no binding layer; you call SDKs yourself, but they support many event sources (HTTP, queue, storage object created, schedule).

Example scenarios: timer trigger plus blob input plus database output is a nightly ETL; HTTP trigger plus email output is a signup email; queue trigger plus queue output is a relay.

<!-- simple: A function is a small worker that wakes when something happens. The event is the trigger and the bindings are shortcuts to read and write data. -->
<!-- deep: A trigger (HTTP request, queue message, blob upload, timer) invokes the handler. On Azure Functions bindings declare inputs and outputs. Keep handlers small and idempotent. -->

### Hosting plans and cold starts
A cold start is the delay while the platform creates a fresh execution environment for the first request after idle. Mitigation options are trade-offs between cost and latency.

- Azure Functions Consumption: scales to zero, cold starts possible, pay per execution. Flex Consumption is the newer serverless plan with faster scale and optional always-ready instances; Premium keeps pre-warmed instances; Dedicated (App Service plan) reuses a VM you already pay for. Microsoft has announced the retirement of Linux Consumption in favour of Flex Consumption, so prefer Flex for new Linux apps (check current docs).
- AWS Lambda: provisioned concurrency pre-warms environments for a fee.
- Cloud Run: minimum instances keeps containers warm; default minimum is zero.

<!-- simple: A cold start is the pause while the platform sets up a fresh worker after it has been idle. Plans can keep some warm. -->
<!-- deep: Mitigations: premium or provisioned concurrency, smaller packages, lighter runtimes and keeping connections outside the handler. Cost rises when you pay to keep workers warm. -->

### Limits, state and stateless design
Functions are stateless and short-lived. Current Lambda limits include a 15-minute maximum duration and up to 10 GB memory, billed per millisecond (older material says 3 GB and 100 ms; that is outdated). Cloud Run requests can run much longer (configurable timeout up to 60 minutes) and a container can serve many concurrent requests, which often makes it cheaper for chatty APIs. Never store state on local disk; use a database, storage or cache. For multi-step workflows use an orchestrator: Azure Durable Functions (chaining, fan-out and fan-in, human approval), AWS Step Functions, or GCP Workflows.

<!-- simple: Functions forget everything between calls and must finish within limits, so keep state in a database or storage. -->
<!-- deep: Current Lambda limits include a 15-minute maximum duration and up to 10 GB of memory (check docs for changes). Design stateless, handle retries and avoid long jobs. -->

### Functions versus containers versus VMs
Choose a function for short event-driven tasks with spiky traffic. Choose Cloud Run, Container Apps or Fargate when you already have a Dockerfile, need any language, longer requests or more control, and still want scale to zero (Fargate does not scale to zero cheaply). Choose a VM for long-running stateful software or special OS needs. Choose Kubernetes only when you have many services and a team to run it; for a few apps it is overkill.

<!-- simple: Pick a function for small spiky jobs, a container service when you already have a container, and a VM when you need full control. -->
<!-- deep: Functions for short event-driven tasks, Cloud Run, Container Apps or Fargate for containerised services with scale-to-zero or easy scaling, VMs for special software or full control. -->

### Managed Kubernetes: EKS, AKS and GKE
You can build your own generator, or you can pay the power company and just plug in. Running Kubernetes yourself means looking after the control plane: etcd, certificates, upgrades, backups. A **managed** service does that part. You bring the workloads.

All three run the same Kubernetes, so your manifests mostly move between them. What differs is what sits around it.

| | EKS (AWS) | AKS (Azure) | GKE (Google Cloud) |
|---|---|---|---|
| Hands-off mode | Auto Mode | AKS Automatic | Autopilot |
| Adding nodes | Karpenter, or Auto Mode does it | node auto-provisioning, built on Karpenter | node auto-provisioning, or Autopilot does it |
| Pod identity, no stored keys | EKS Pod Identity or IRSA | Workload Identity | Workload Identity Federation |
| Image registry | ECR | ACR | Artifact Registry |
| Log in | `aws eks update-kubeconfig` | `az aks get-credentials` | `gcloud container clusters get-credentials` |

**What the cloud runs:** the API server, etcd and their upgrades. **What stays yours, always:** your workloads, who may do what (RBAC), network policies, resource requests, and saying yes to version upgrades. In the standard modes the worker nodes are yours too. In the hands-off modes the cloud takes the nodes as well, and in return you accept its rules about what a pod may do.

How to choose: use the cloud where your data and your team already are. The clusters are more alike than the clouds around them. Start with the hands-off mode, and take the nodes back only when you hit something it cannot do.

Two warnings. Old versions cost extra or get upgraded for you, so plan an upgrade every few months. And a cluster bills every hour, plus nodes, disks and load balancers. Tear down practice clusters the same day. Learn on `kind` or `minikube` first, because they are free.

<!-- simple: You can run your own generator or buy power from the company. Managed Kubernetes is buying the power. You still have to wire your own house. -->
<!-- deep: Feature names and defaults change often, so check each provider's current docs. All three publish a support window per Kubernetes minor version. On EKS and AKS, Karpenter-style provisioning picks a machine to fit the waiting pods, while the older cluster autoscaler can only grow the groups you defined. -->

### Event routing and decoupling
Serverless apps connect through events. Azure Event Grid routes discrete events (blob created) to handlers with retries; Event Hubs ingests high-volume streams; Service Bus provides queues and topics. AWS has SQS, SNS and EventBridge; GCP has Pub/Sub and Eventarc. Design rule: filter events narrowly. A function that writes to the same bucket that triggers it creates an infinite loop and a surprise bill; filter by prefix or container, and use separate input and output locations.

<!-- simple: Serverless apps talk through events, not direct calls, so each part can fail or scale on its own. -->
<!-- deep: Event Grid routes discrete events with retries, Event Hubs ingests streams, queues buffer work. Decoupling means one slow consumer does not break the producer. -->

### Identity without passwords
Prefer an identity attached to the workload over stored keys. Azure calls it a managed identity (system-assigned lives and dies with the resource; user-assigned is reusable). GCP attaches a service account to a Cloud Run service or VM. AWS attaches an IAM role to a Lambda or instance. Scope permissions with RBAC or IAM roles at the smallest level (one resource group, one bucket). For CI/CD, use workload identity federation (OIDC): GitHub proves who it is with a short-lived token, and the cloud trusts it, so no long-lived key sits in repository secrets.

<!-- simple: Give the app its own identity instead of a password. The cloud checks who the app is, so nothing secret is stored. -->
<!-- deep: Managed identities on Azure (system-assigned dies with the resource), service accounts and workload identity federation on GCP, roles on AWS. Prefer them to downloaded JSON keys. -->

### Choosing IaC for multi-cloud
Native tools (Bicep for Azure, CloudFormation or CDK for AWS) support new services first and are natural if you commit to one cloud. If you run hybrid or multi-cloud, Terraform (or OpenTofu) with the `azurerm`, `google` and `aws` providers lets you reuse one workflow. Pulumi lets you write infrastructure in Python or TypeScript. Do not choose a tool for popularity; match the organisation.

<!-- simple: Native IaC tools know their own cloud best. A neutral tool lets one language cover several clouds, with extra care for each provider's differences. -->
<!-- deep: Bicep, CloudFormation and CDK support new services first. Terraform or OpenTofu span clouds. Pick by team skills and how many clouds you really use. -->

### Public, private and hybrid cloud
"Cloud" is a way of renting computers: on demand, by the hour, through an API. *Where* those computers are is a separate choice.

- **Public cloud:** AWS, Azure, Google Cloud. Hardware shared with other customers, almost no limit, and you pay for what you use
- **Private cloud:** the same self-service idea on hardware used by one organisation, with OpenStack, VMware or Kubernetes. More control, and you buy and run it
- **Hybrid cloud:** both, connected by a VPN or a private line, with work placed where it fits
- **Multi-cloud:** two or more public providers

A normal server room with virtual machines is not yet a private cloud. If you still send an email and wait two days for a server, the "cloud" part is missing.

People choose private or hybrid for four honest reasons: the law says where data must stay, a machine needs an answer within milliseconds, the load is heavy and steady enough that owning is cheaper, or an old system cannot move.

Multi-cloud sounds safe and costs a lot: two sets of skills, two security models, and fees for moving data between them. Have a clear reason before you do it.

<!-- simple: Public cloud is a taxi, private cloud is your own car, and hybrid is owning a car and calling a taxi for the airport. None is best. It depends on the trip. -->
<!-- deep: NIST describes cloud with five traits: on-demand self-service, broad network access, resource pooling, rapid elasticity and measured service. Links between sites use IPsec VPN or lines such as Direct Connect and ExpressRoute; plan address ranges that do not overlap. Data leaving a public cloud is usually charged, which decides many designs. -->

## Commands and examples
### Install Azure CLI and sign in
Use this to start any Azure work on Ubuntu; the Microsoft script adds its apt repository.
```bash
# Install Azure CLI via Microsoft's official script (review it first if you prefer)
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
az version                      # confirm install
az login                        # opens a browser; use --use-device-code on a headless box
az account show -o table        # which subscription am I using
az account list -o table        # list subscriptions
az account set --subscription "<name-or-id>"   # pick one explicitly
```

**Predict first.** What does the script install on Ubuntu? <details><summary>Check your prediction</summary>The Azure CLI, from Microsoft's apt repository. Not run here: needs network access and root.</details>

**Trace it.**
1. Run the install script.
2. Check az version.
3. Log in.
4. Choose a subscription.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
az ___
```
<details><summary>Check the blanks</summary><code>login</code></details>

### Resource group lifecycle (Azure)
Use a resource group per lab so cleanup is one command.
```bash
az group create -n lab-rg -l westeurope         # create the folder in a region
az resource list -g lab-rg -o table             # see everything inside
az group delete -n lab-rg --yes --no-wait       # delete it all, asynchronously
az network public-ip list -o table              # afterwards, check for stray public IPs
```

**Predict first.** Why use one resource group per lab? <details><summary>Check your prediction</summary>Deleting the group deletes everything in it, so cleanup is one command. Not run here: needs an Azure subscription.</details>

**Trace it.**
1. Create the group.
2. Create resources inside.
3. List them.
4. Delete the group.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
az group ___ -n lab-rg --yes
```
<details><summary>Check the blanks</summary><code>delete</code></details>

### Create a small Linux VM on Azure
A cheap burstable size is enough for a lab. SSH keys, not passwords.
```bash
az vm create \
  -g lab-rg -n vm1 \
  --image Ubuntu2204 \
  --size Standard_B1s \
  --admin-username azureuser \
  --generate-ssh-keys               # reuses ~/.ssh/id_rsa or creates one
az vm open-port -g lab-rg -n vm1 --port 80      # adds an NSG rule
az vm show -d -g lab-rg -n vm1 --query publicIps -o tsv
ssh azureuser@<public-ip>                        # port 22
```

**Predict first.** Why use SSH keys rather than a password for the VM? <details><summary>Check your prediction</summary>A key cannot be guessed over the network like a password. Not run here: creates billable resources.</details>

**Trace it.**
1. Choose a small size.
2. Generate SSH keys.
3. Create the VM.
4. Connect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
--generate-ssh-___
```
<details><summary>Check the blanks</summary><code>keys</code></details>

### Bicep: storage account as code
Bicep is Azure's readable IaC language; it compiles to ARM templates.
```bicep
// main.bicep
param location string = resourceGroup().location
param prefix string                                    // must make the name globally unique

resource sa 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: '${prefix}store${uniqueString(resourceGroup().id)}'
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: false                       // secure default
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
  }
}
output storageName string = sa.name
```
```bash
az deployment group what-if -g lab-rg -f main.bicep -p prefix=jude   # preview, like terraform plan
az deployment group create  -g lab-rg -f main.bicep -p prefix=jude   # apply
```

**Predict first.** What does Bicep compile to? <details><summary>Check your prediction</summary>ARM templates. Not run here: needs the Bicep CLI and Azure.</details>

**Trace it.**
1. Declare parameters.
2. Describe the resource.
3. Deploy.
4. Verify.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
resource st 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: ___
}
```
<details><summary>Check the blanks</summary><code>storageName</code></details>

### Azure Functions locally with Core Tools
Develop and test with no cloud account. Core Tools runs the same runtime on your machine.
```bash
# Install Core Tools (Node needed): 
npm i -g azure-functions-core-tools@4 --unsafe-perm true
func init hello-fn --python         # new project, Python programming model v2
cd hello-fn
func new --name hello --template "HTTP trigger" --authlevel function
func start                           # serves http://localhost:7071/api/hello
curl "http://localhost:7071/api/hello?name=Jude"
```

**Predict first.** What do Core Tools let you do without a cloud account? <details><summary>Check your prediction</summary>Run and test functions locally on the same runtime. Not run here: needs Node and the tools.</details>

**Trace it.**
1. Install Core Tools.
2. Create a project.
3. Start locally.
4. Call the function.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
func ___
```
<details><summary>Check the blanks</summary><code>start</code></details>

### Azure Functions: HTTP function with the v2 Python model
Triggers are declared with decorators. Keep secrets in app settings, not code.
```python
# function_app.py
import azure.functions as func
import logging

app = func.FunctionApp(http_auth_level=func.AuthLevel.FUNCTION)  # needs a key to call

@app.route(route="hello")                       # GET/POST /api/hello
def hello(req: func.HttpRequest) -> func.HttpResponse:
    name = req.params.get("name", "world")
    logging.info("hello called for %s", name)   # shows in logs and App Insights
    return func.HttpResponse(f"Hello, {name}!")

@app.timer_trigger(schedule="0 0 2 * * *", arg_name="t", run_on_startup=False)
def nightly(t: func.TimerRequest) -> None:      # NCRONTAB: sec min hour day month dow
    logging.info("nightly job ran")
```

**Predict first.** How does the v2 Python model declare a trigger? <details><summary>Check your prediction</summary>With decorators such as <code>@app.route</code>. Secrets belong in app settings, not code. Not run here: needs the Functions runtime.</details>

**Trace it.**
1. Create the app object.
2. Decorate a handler.
3. Return a response.
4. Test locally.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
@app.___(route="hello")
```
<details><summary>Check the blanks</summary><code>route</code></details>

### Deploy a function app to Azure
A Function App needs a storage account; if it is deleted or its key is rotated the app breaks.
```bash
az storage account create -g lab-rg -n jfnstore$RANDOM --sku Standard_LRS   # note the name
az functionapp create -g lab-rg -n jude-hello-fn \
  --storage-account <storage-name> \
  --flexconsumption-location westeurope \
  --runtime python --runtime-version 3.11
func azure functionapp publish jude-hello-fn    # zip-deploy from the project folder
az functionapp function show -g lab-rg -n jude-hello-fn --function-name hello --query invokeUrlTemplate
```

**Predict first.** Why does the Function App need a storage account? <details><summary>Check your prediction</summary>The runtime uses it for state and triggers; if it is deleted or its key rotated the app breaks. Not run here: needs Azure.</details>

**Trace it.**
1. Create storage.
2. Create the app.
3. Deploy.
4. Check logs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
func azure functionapp ___ myapp
```
<details><summary>Check the blanks</summary><code>publish</code></details>

### Managed identity for a function
Give the app an identity and read a secret from Key Vault without storing credentials.
```bash
az functionapp identity assign -g lab-rg -n jude-hello-fn          # system-assigned identity
PID=$(az functionapp identity show -g lab-rg -n jude-hello-fn --query principalId -o tsv)
az keyvault create -g lab-rg -n jude-kv-$RANDOM --enable-rbac-authorization true
az role assignment create --assignee $PID \
  --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n <vault-name> --query id -o tsv)
# App setting that references the secret instead of holding its value:
az functionapp config appsettings set -g lab-rg -n jude-hello-fn \
  --settings "API_KEY=@Microsoft.KeyVault(SecretUri=https://<vault>.vault.azure.net/secrets/api-key/)"
```

**Predict first.** How does the function read a secret without a stored password? <details><summary>Check your prediction</summary>It authenticates to Key Vault with its managed identity. Not run here: needs Azure.</details>

**Trace it.**
1. Assign an identity.
2. Grant it access to the vault.
3. Reference the secret.
4. Test.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
az functionapp identity ___ -g lab-rg -n myapp
```
<details><summary>Check the blanks</summary><code>assign</code></details>

### Install gcloud and set up a project
Use a dedicated project for labs and link a budget before spending anything.
```bash
sudo snap install google-cloud-cli --classic       # or use the apt repo from Google's docs
gcloud init                                         # login and default project
gcloud auth login
gcloud projects create jude-lab-$RANDOM --name="lab"   # note the generated ID
gcloud config set project <project-id>
# Billing must be linked in the console, then enable APIs:
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com
gcloud config list                                  # confirm project and region
```

**Predict first.** Why link a budget before spending? <details><summary>Check your prediction</summary>So an unexpected charge triggers an alert. Not run here: needs a GCP account.</details>

**Trace it.**
1. Install gcloud.
2. Create a project.
3. Link billing.
4. Set a budget.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gcloud projects ___ lab-demo
```
<details><summary>Check the blanks</summary><code>create</code></details>

### Cloud Run: container from a Dockerfile
Cloud Run runs any container that listens on the port in `$PORT`. It scales to zero by default.
```python
# app.py
import os
from flask import Flask
app = Flask(__name__)

@app.get("/")
def index():
    return {"status": "ok", "service": "demo"}

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))  # Cloud Run injects PORT
```
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn   # production server
COPY app.py .
# do not run as root
USER nobody
CMD exec gunicorn --bind :$PORT --workers 1 --threads 8 app:app
```

**Predict first.** Which port must the container listen on? <details><summary>Check your prediction</summary>The value of the <code>PORT</code> environment variable. I did not run this app.</details>

**Trace it.**
1. Read PORT.
2. Start the web server.
3. Bind to 0.0.0.0.
4. Return a response.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
port = int(os.environ.get("___", 8080))
```
<details><summary>Check the blanks</summary><code>PORT</code></details>

### Deploy to Cloud Run and test
One command builds with Cloud Build, stores the image, and deploys.
```bash
echo "flask" > requirements.txt
gcloud run deploy demo --source . --region europe-west1 \
  --no-allow-unauthenticated \
  --max-instances 2                            # cap cost and blast radius
# Call a private service with your identity token:
URL=$(gcloud run services describe demo --region europe-west1 --format 'value(status.url)')
curl -H "Authorization: Bearer $(gcloud auth print-identity-token)" "$URL"
gcloud run services delete demo --region europe-west1   # cleanup
```

**Predict first.** What does one deploy command do? <details><summary>Check your prediction</summary>Builds with Cloud Build, stores the image and deploys it. Not run here: needs GCP.</details>

**Trace it.**
1. Write requirements.
2. Run the deploy.
3. Open the URL.
4. Delete when done.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gcloud run ___ demo --source . --region europe-west1
```
<details><summary>Check the blanks</summary><code>deploy</code></details>

### Test a function locally on GCP
The Functions Framework runs the same code on your laptop.
```bash
pip install functions-framework
cat > main.py <<'PY'
import functions_framework

@functions_framework.http
def hello(request):                       # request is a Flask request object
    name = request.args.get("name", "world")
    return f"Hello, {name}!"
PY
functions-framework --target hello --port 8080 &     # start locally
curl "localhost:8080?name=Jude"
```

**Predict first.** What does the Functions Framework give you? <details><summary>Check your prediction</summary>The same function code running on your laptop. Not run here: needs pip and network.</details>

**Trace it.**
1. Install the framework.
2. Write main.py.
3. Start locally.
4. Call it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
functions-framework --target ___
```
<details><summary>Check the blanks</summary><code>hello</code> (your function name)</details>

### AWS Lambda from the CLI
Same pattern on AWS, shown for comparison. Needs an execution role with only the logging policy.
```bash
cat > lambda_function.py <<'PY'
def handler(event, context):
    return {"statusCode": 200, "body": "hello from lambda"}
PY
zip fn.zip lambda_function.py
aws lambda create-function --function-name hello \
  --runtime python3.12 --handler lambda_function.handler \
  --zip-file fileb://fn.zip \
  --role arn:aws:iam::<account-id>:role/lambda-basic-logs     # basic execution role only
aws lambda invoke --function-name hello out.json && cat out.json
aws logs tail /aws/lambda/hello --follow                      # live logs
aws lambda delete-function --function-name hello              # cleanup
```

**Predict first.** What permission should the Lambda execution role have? <details><summary>Check your prediction</summary>Only the basic logging policy. Not run here: needs AWS.</details>

**Trace it.**
1. Write the function.
2. Create the role.
3. Create the function.
4. Invoke.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws lambda ___ --function-name demo ...
```
<details><summary>Check the blanks</summary><code>create-function</code></details>

### Terraform: Cloud Run service and a budget guard
A multi-cloud IaC example using the `google` provider. Keep state remote and out of Git.
```hcl
terraform {
  required_version = ">= 1.6"
  required_providers {
    google = { source = "hashicorp/google", version = "~> 8.0" }
  }
}
provider "google" {
  project = var.project_id
  region  = "europe-west1"
}
variable "project_id" { type = string }

resource "google_service_account" "app" {          # one identity per app
  account_id   = "demo-app"
  display_name = "Demo app runtime"
}
resource "google_cloud_run_v2_service" "demo" {
  name     = "demo"
  location = "europe-west1"
  template {
    service_account = google_service_account.app.email
    scaling { max_instance_count = 2 }
    containers { image = "us-docker.pkg.dev/cloudrun/container/hello" }   # public sample image
  }
}
output "url" { value = google_cloud_run_v2_service.demo.uri }
```
```bash
terraform init && terraform plan -var project_id=<id>
terraform apply -var project_id=<id>
terraform destroy -var project_id=<id>       # always clean up labs
```

**Predict first.** Why keep Terraform state remote and out of Git? <details><summary>Check your prediction</summary>State can hold secrets and must be shared safely. Not run here: needs GCP and Terraform.</details>

**Trace it.**
1. Configure provider.
2. Define the service.
3. Add a budget guard.
4. Plan and apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
terraform {
  backend "gcs" { bucket = "___" }
}
```
<details><summary>Check the blanks</summary><code>my-state-bucket</code></details>

### Keyless GitHub Actions to GCP (workload identity federation)
Replaces a downloaded JSON key. Set up the pool and provider once, then the workflow gets a short-lived token.
```yaml
# .github/workflows/deploy.yml
name: deploy
on: { push: { branches: [main] } }
permissions:
  contents: read
  id-token: write                 # lets the job request an OIDC token
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: google-github-actions/auth@v3
        with:
          workload_identity_provider: ${{ vars.WIF_PROVIDER }}   # projects/.../providers/github
          service_account: ${{ vars.DEPLOY_SA }}                 # deploy-only service account
      - uses: google-github-actions/deploy-cloudrun@v3
        with:
          service: demo
          region: europe-west1
          source: .
```
The same pattern works for Azure (`azure/login@v3` with `client-id`, `tenant-id`, `subscription-id` and a federated credential) and AWS (`aws-actions/configure-aws-credentials@v6` with `role-to-assume`).

**Predict first.** What replaces the downloaded JSON key? <details><summary>Check your prediction</summary>Workload identity federation: a short-lived token exchange. Not run here: needs GCP and GitHub.</details>

**Trace it.**
1. Create a pool.
2. Create a provider.
3. Allow the repo.
4. Authenticate in the workflow.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
permissions:
  id-token: ___
```
<details><summary>Check the blanks</summary><code>write</code></details>

### Query logs and cost
Know how to see what ran and what it costs before something surprises you.
```bash
gcloud run services logs read demo --region europe-west1 --limit 20
az monitor activity-log list -g lab-rg --offset 1d -o table     # who changed what
az consumption usage list --top 5 -o table                       # recent Azure usage
gcloud billing budgets list --billing-account=<id>               # confirm a budget exists
```

**Predict first.** Why check logs and cost early? <details><summary>Check your prediction</summary>So surprises show up as numbers you chose to watch. Not run here: needs GCP.</details>

**Trace it.**
1. Read logs.
2. Check billing.
3. Set alerts.
4. Clean up.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gcloud run services logs ___ demo --region europe-west1
```
<details><summary>Check the blanks</summary><code>read</code></details>

### When does owning become cheaper?
Invented prices, real method. Put your own numbers in.
```python
rent_per_hour, own_upfront, own_per_month = 0.40, 6000, 60
for hours_a_day in (4, 12, 24):
    rent_month = rent_per_hour * hours_a_day * 30
    saving = rent_month - own_per_month
    months = "never" if saving <= 0 else f"after {own_upfront / saving:.0f} months"
    print(f"{hours_a_day:>2} h a day: rent {rent_month:.0f} a month, owning pays off {months}")
```
Output from a real run:
```text
 4 h a day: rent 48 a month, owning pays off never
12 h a day: rent 144 a month, owning pays off after 71 months
24 h a day: rent 288 a month, owning pays off after 26 months
```

**Predict first.** Will owning ever pay off for a machine used four hours a day? <details><summary>Check your prediction</summary>No. Renting costs 48 a month, less than the 60 it costs just to keep your own machine running.</details>

**Trace it.**
1. Rent grows with the hours you use.
2. Owning has a big first payment and a fixed monthly cost.
3. The saving per month decides how long it takes to win the first payment back.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rent_month = rent_per_hour * hours_a_day * ___
months = own_upfront / ___
```
<details><summary>Check the blanks</summary><code>30</code>, <code>saving</code></details>

## Try it
### Lab 1: Compare clouds on paper and clean up a resource group
Goal: learn the Azure structure and the cleanup habit without spending money.
1. Install the Azure CLI and run `az login` with a free account.
2. Run `az group create -n lab1-rg -l westeurope`.
3. Create a storage account in it using the Bicep example (set `allowBlobPublicAccess: false`).
4. Run `az resource list -g lab1-rg -o table` and note the resource type.
5. Write a three-column table (AWS, Azure, GCP) naming the service that does the same job for storage, functions and secrets.
6. Delete the group.

**Verify:** `az group exists -n lab1-rg` prints `false` after the delete finishes, and `az resource list -g lab1-rg` returns an error that the group is not found.

### Lab 2: A function running locally on two platforms
Goal: run the same "hello" logic as an Azure Function and as a GCP Functions Framework app, locally and for free.
1. Create the Azure project with `func init`, add the HTTP function from the examples, and run `func start`.
2. In a new folder create the GCP `main.py` and run `functions-framework --target hello --port 8080`.
3. Call both with curl, passing `name=Jude`.
4. Add a log line to each and find it in the terminal output.
5. Write down one difference you noticed (how the trigger is declared, how a response is returned).

**Verify:** `curl "http://localhost:7071/api/hello?name=Jude"` prints `Hello, Jude!` and `curl "localhost:8080?name=Jude"` prints `Hello, Jude!`.

### Lab 3: Deploy a container to Cloud Run, with a safe default
Goal: put the Flask app online, private by default, with a cost cap.
1. Create a GCP project, link billing, set a budget alert in the console, enable the three APIs.
2. Create `app.py`, `requirements.txt` and the Dockerfile from the examples.
3. Build and run locally first: `docker build -t demo . && docker run -p 8080:8080 -e PORT=8080 demo`.
4. Deploy with `gcloud run deploy demo --source . --region europe-west1 --no-allow-unauthenticated --max-instances 2`.
5. Call it with an identity token, then try without a token and observe the refusal.
6. Delete the service when done.

**Verify:** `curl -H "Authorization: Bearer $(gcloud auth print-identity-token)" "$URL"` returns `{"service":"demo","status":"ok"}`, while `curl -s -o /dev/null -w "%{http_code}" "$URL"` prints `403`.

### Lab 4: Identity instead of passwords on Azure
Goal: let a function read a secret using a managed identity.
1. Deploy the function app (Flex Consumption) from the examples.
2. Create a Key Vault with RBAC enabled and store a secret named `api-key`.
3. Assign the function a system-assigned identity and grant it `Key Vault Secrets User` on the vault only.
4. Add the Key Vault reference app setting and have the function return whether `API_KEY` is set (never print its value).
5. Remove the role assignment and observe the reference fail to resolve in the portal; then restore it.

**Verify:** `az role assignment list --assignee <principalId> -o table` shows exactly one role scoped to the vault, and calling the function returns `API_KEY set: true`.

### Lab 5: Demo app through a keyless pipeline (capstone)
Goal: take one small app through the whole pipeline: code, test, container, IaC, deploy, observe, destroy.
1. Put the Flask app in a GitHub repository with a pytest test for `/` and a Dockerfile.
2. Write the Terraform for the Cloud Run service and a dedicated service account; keep state in a Cloud Storage bucket with versioning.
3. Create a workload identity pool restricted to your repository, and a deploy-only service account.
4. Add a GitHub Actions workflow that runs tests, scans the image with Trivy, then deploys with `google-github-actions/auth@v3` (no JSON key).
5. Push a change and watch the pipeline deploy it; read logs with `gcloud run services logs read`.
6. Run `terraform destroy` at the end.

**Verify:** the Actions run shows green, `gcloud run revisions list --service demo --region europe-west1` lists a new revision after your push, and `gcloud secrets list` plus the repository secrets page show no stored service-account key.

## Common mistakes
- **Orphaned costs after deleting a VM** — public IPs, disks and NICs remain → delete the whole resource group, then run `az network public-ip list` and check for strays.
- **Function app suddenly says runtime unreachable** — its storage account was deleted, firewalled or its key rotated → restore the account or update `AzureWebJobsStorage`, and do not delete storage in the same group casually.
- **Cannot edit a function in the Azure portal** — Linux hosting does not allow portal code edits → deploy from VS Code, Core Tools or CI instead.
- **Windows VM fails to deploy on a tiny size** — B1s is too small → pick B2s or larger, or use Linux for labs.
- **Infinite trigger loop and big bill** — a function writes to the same container or bucket that triggers it → filter by prefix or container and write output elsewhere.
- **Cloud Run deploy fails health check** — the container listens on a fixed port, not `$PORT`, or on 127.0.0.1 → bind to `0.0.0.0` and read `PORT` from the environment.
- **`PERMISSION_DENIED` or API not enabled on GCP** — the API was never enabled or the service account lacks a role → run `gcloud services enable <api>` and grant the narrowest role.
- **Cold starts make the API feel slow** — scale to zero is the default → set a minimum instance count, use a Premium or Flex always-ready setting, or accept the delay for rare jobs.
- **Secrets committed in `local.settings.json` or `.env`** — files copied into Git → add them to `.gitignore`, rotate any exposed secret, and use app settings or Key Vault.
- **Function keys in front-end code** — an `anonymous` or leaked function key lets anyone call it → keep keys server-side, use function-level keys at minimum, and put API Management or an identity-aware proxy in front.
- **Terraform fails with provider errors on Azure** — the `azurerm` provider requires an empty `features {}` block and a subscription ID → add both and run `az login` first.
- **Wrong Azure CLI examples from old tutorials** — AzureRM and ASM cmdlets are retired → use `az` or the `Az` module.
- **Bastion bill surprise** — Azure Bastion bills while it exists → delete it after the lab or restrict SSH to your IP instead.
- **Free credits expired silently** — Azure and GCP credits have time limits → set a budget alert and check current free-tier terms on the day you sign up.

## Security notes
- Use managed identities (Azure), attached service accounts (GCP) and IAM roles (AWS) so code never holds passwords; use one identity per application.
- Grant least privilege at the narrowest scope (a resource group, one bucket, one secret) and avoid broad roles such as Owner or Contributor on a whole subscription.
- Prefer workload identity federation (OIDC) for CI/CD over downloaded JSON keys or long-lived access keys, and restrict the trust to one repository and branch.
- Keep secrets in Key Vault, Secret Manager or Secrets Manager; reference them instead of copying them into code, environment files or logs.
- Never commit `local.settings.json`, `.env` files, Terraform state or `.tfvars` containing secrets; use remote encrypted state with locking.
- Default to private endpoints: Cloud Run `--no-allow-unauthenticated`, Functions with function-level keys or Entra authentication, and an API gateway for public APIs with rate limits and key validation.
- Use SSH keys, not passwords; do not expose 22 or 3389 to the whole internet; use IP-restricted NSG rules, Bastion, or IAP-based access on GCP.
- Turn on secure defaults for storage: block public blob access, require HTTPS and TLS 1.2 or higher, and enable versioning and soft delete.
- Patch what you own: base images in containers, OS on VMs; scan images and IaC (Trivy, Checkov) in the pipeline.
- Enable audit logs (Azure Activity Log, GCP Cloud Audit Logs, AWS CloudTrail) and send alerts on role changes and unusual API calls.
- Set budgets, quotas and max instance limits so a runaway loop or an attacker abusing your endpoint cannot generate an unbounded bill.
- Only run security tests where the provider's policy permits it, and never against accounts you do not own.

## Interview questions
**Q:** What is serverless, and when is a function not really serverless?
**A:** Serverless means managed infrastructure that scales elastically, scales to zero and bills by use rather than idle time. A function platform that needs manual sizing or never scales to zero is only partly serverless.

**Q:** What is the difference between a trigger and a binding in Azure Functions?
**A:** A trigger starts the function and each function has exactly one. Bindings are optional declarative input and output connections to other services.

**Q:** Compare Azure Functions Consumption, Premium and Dedicated plans.
**A:** Consumption scales to zero and pays per execution but can cold start. Premium keeps pre-warmed instances to avoid cold starts and does not scale to zero. Dedicated reuses an App Service plan VM you already pay for.

**Q:** What is a cold start and how do you reduce it?
**A:** It is the delay creating a new execution environment after idle. Reduce it with warm or minimum instances (Lambda provisioned concurrency, Cloud Run min instances, Premium or Flex Consumption), smaller packages and lazy initialisation.

**Q:** When would you pick Cloud Run over a function?
**A:** When you already have a container, need any language or longer requests, or want one instance to handle many concurrent requests while still scaling to zero. Functions fit small single-purpose event handlers.

**Q:** What is a resource group and why is it useful?
**A:** It is Azure's logical container for related resources that share a lifecycle. Deleting the group deletes everything inside, which makes cleanup and cost control simple.

**Q:** What is a managed identity and why use it?
**A:** It is an Entra-backed identity automatically managed for an Azure resource. It removes stored credentials from code, and access is controlled with RBAC.

**Q:** System-assigned versus user-assigned managed identity?
**A:** System-assigned is tied to one resource and deleted with it. User-assigned is a standalone resource you can attach to several resources.

**Q:** Why use workload identity federation instead of a service account key in GitHub Actions?
**A:** Federation exchanges a short-lived GitHub OIDC token for cloud credentials, so no long-lived secret can leak. You can also limit trust to a specific repo and branch.

**Q:** Bicep versus Terraform for Azure?
**A:** Bicep is Azure-only, has day-one support for new services and keeps no separate state file. Terraform works across clouds with one workflow but needs state management and provider updates.

**Q:** A function triggered by blob creation copies files into the same container and costs spike. What happened and how do you fix it?
**A:** The output blob re-triggers the function, creating an infinite loop. Filter by prefix or container, write output to a different location, and set concurrency and budget limits.

**Q:** SSH, RDP and Bastion: ports and purpose?
**A:** SSH uses 22 for Linux and RDP uses 3389 for Windows. Bastion gives browser-based access over TLS so the VM needs no public management port.

**Q:** Event Grid versus Event Hubs versus Service Bus?
**A:** Event Grid routes discrete events to handlers with retries. Event Hubs ingests high-volume streams. Service Bus provides reliable queues and topics for business messages.

**Q:** How would you approach moving a workload from AWS to Azure or GCP?
**A:** Map services (compute, storage, identity, networking), rewrite the IaC or use Terraform, rework identity and secrets, then test performance and cost. Account for egress charges and differing limits.

**Q:** Why is a function stateless, and where does state go?
**A:** Instances are created and destroyed at will, so local memory and disk cannot be trusted. Store state in a database, cache or storage, and use Durable Functions or Step Functions for workflows.

**Q:** Which cloud should a beginner learn first?
**A:** Pick one, learn it deeply, and translate the rest by service mapping. Choose based on jobs in your market and the free tier you can safely use.

## Quiz
### In Azure, what does deleting a resource group do?
- [ ] Deletes only the resources tagged with the group name
- [x] Deletes the group and every resource inside it
- [ ] Deletes the subscription
- [ ] Only stops the resources without deleting them
> A resource group is the lifecycle boundary, so removing it removes its contents.

### How many triggers can an Azure Function have?
- [ ] Zero or more
- [ ] Up to three
- [x] Exactly one
- [ ] One per binding
> A function has exactly one trigger, plus zero or more input and output bindings.

### Which plan scales to zero and bills per execution in Azure Functions?
- [x] Consumption
- [ ] Premium
- [ ] Dedicated
- [ ] Reserved
> Consumption is the serverless plan; Premium keeps pre-warmed instances and Dedicated uses an App Service VM.

### What port must a Cloud Run container listen on?
- [ ] Always 80
- [ ] Always 443
- [x] The port given in the PORT environment variable
- [ ] Any port, Cloud Run detects it
> Cloud Run injects PORT and routes traffic to it, so the app must read it and bind to 0.0.0.0.

### What is the main benefit of a managed identity?
- [ ] It makes the VM faster
- [x] The workload authenticates without stored credentials
- [ ] It removes the need for RBAC
- [ ] It encrypts the disk
> The platform issues and rotates the credentials, so no secret sits in code or config.

### Why is workload identity federation preferred for GitHub Actions deployments?
- [ ] It is required for private repos only
- [ ] It makes builds faster
- [x] It swaps a short-lived OIDC token for cloud access, so no long-lived key is stored
- [ ] It disables IAM
> Federation removes the leakable long-term secret and lets you restrict trust to a repo and branch.

### A function that writes to the container that triggers it is likely to cause what?
- [ ] A cold start
- [ ] A permissions error
- [x] An infinite trigger loop and a large bill
- [ ] Automatic scale to zero
> Each output event re-invokes the function; filter by prefix or write elsewhere.

### What is a cold start?
- [ ] A function failing on startup due to a bug
- [x] Extra latency while a new execution environment is created
- [ ] A stopped VM being restarted by an admin
- [ ] A failed deployment
> It happens after idle or when scaling out, when the platform must create and initialise a new instance.

### Which statement about Lambda limits is current?
- [ ] Maximum duration is 5 minutes
- [x] Maximum duration is 15 minutes and memory can reach 10 GB
- [ ] Billing is per 100 ms only
- [ ] Lambda cannot be used with containers
> Older exam notes say 3 GB and 100 ms billing; Lambda now allows up to 10 GB and bills per millisecond.

### Which tool is the best fit for one workflow across AWS, Azure and GCP?
- [ ] Bicep
- [ ] CloudFormation
- [x] Terraform
- [ ] Azure Resource Manager portal
> Terraform providers cover all three clouds, whereas Bicep and CloudFormation are single-cloud.

### What is the Azure Bastion subnet requirement?
- [ ] Any subnet name, /29 or larger
- [x] It must be named AzureBastionSubnet and be at least /27
- [ ] It must use port 3389 only
- [ ] It requires a public IP on every VM
> Bastion requires a dedicated subnet with that exact name and minimum size.

### Recall (AWS): what is the AWS billing and isolation boundary called?
- [ ] Resource group
- [x] Account
- [ ] Project
- [ ] Folder
> AWS uses accounts; Azure uses subscriptions and GCP uses projects.

### Recall (AWS): what is better than a stored access key for a CI pipeline?
- [ ] A shared password
- [x] OIDC
- [ ] A key in Git
- [ ] A bigger key
> OIDC gives short-lived credentials without storing a key.

### Recall (Docker): what must a container service listen on?
- [x] The configured port
- [ ] Port 1
- [ ] No port
- [ ] A random file
> Platforms such as Cloud Run pass the port in an environment variable.

### What does a private cloud have that an ordinary room of virtual machines does not?
- [x] On-demand self-service through an API or portal
- [ ] Hardware
- [ ] An internet connection
- [ ] Virtual machines
> Self-service, pooling and measured use make it a cloud. Who owns the hardware makes it private.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `az login` | Sign in to Azure (use `--use-device-code` headless) |
| `az account set --subscription X` | Choose the active subscription |
| `az group create -n rg -l region` | Create a resource group |
| `az group delete -n rg --yes --no-wait` | Delete a group and everything in it |
| `az vm create --generate-ssh-keys` | Create a VM with SSH key auth |
| `az deployment group what-if` | Preview a Bicep deployment |
| `az deployment group create -f main.bicep` | Apply a Bicep file |
| `func init / new / start` | Create, add and run an Azure Functions project locally |
| `func azure functionapp publish NAME` | Deploy local function code to Azure |
| `az functionapp identity assign` | Give a function app a managed identity |
| `az role assignment create` | Grant an RBAC role at a scope |
| `gcloud init` | Set up gcloud login and default project |
| `gcloud services enable API` | Turn on an API in a project |
| `gcloud run deploy --source .` | Build and deploy a container to Cloud Run |
| `gcloud run services logs read` | View Cloud Run logs |
| `gcloud auth print-identity-token` | Token to call a private Cloud Run service |
| `functions-framework --target fn` | Run a GCP function locally |
| `aws lambda create-function` | Create a Lambda from a zip or image |
| `aws lambda invoke` | Run a Lambda and save its output |
| Resource group | Azure folder for resources sharing a lifecycle |
| Project (GCP) | Billing and IAM boundary for GCP resources |
| NSG | Azure virtual firewall on a NIC or subnet |
| Managed identity | Azure resource identity with no stored secrets |
| Service account | Non-human identity in GCP |
| Trigger / binding | What starts a function / declarative input and output |
| Cold start | Delay creating a fresh instance |
| Scale to zero | No running instances and no charge when idle |
| Durable Functions | Stateful workflows built on Azure Functions |
| Workload identity federation | Keyless OIDC trust from CI to cloud |
| Event Grid / Event Hubs / Service Bus | Event routing / stream ingestion / queues and topics |

## Go deeper
- Azure Developer Associate (AZ-204) full course (freeCodeCamp, Andrew Brown) — Functions hosting plans, triggers and bindings, managed identity, Event Grid and API Management labs.
- AWS Cloud Development Kit (CDK) Crash Course (freeCodeCamp) — constructs, synth, bootstrap and CloudFormation mapping, as a code-first IaC contrast.
- AWS Certified Developer Associate course (ExamPro) — Lambda, API Gateway, SQS, SNS and X-Ray patterns that carry over to other clouds.
- Code Your Own Heroku Clone with Python (Pulumi) — Pulumi stacks and the Automation API for self-service infrastructure.
- Effective DevOps with AWS (book) — shared responsibility spectrum and serverless as a degree.
- Microservices, IoT, and Azure (Bob Familiar) — microservice-per-resource-group thinking; ignore its retired 2015 PowerShell commands.
- Day 4 AWS and Azure create VMs (Free DevOps Course) — choosing native versus cloud-neutral IaC.
- https://learn.microsoft.com/azure/azure-functions/
- https://learn.microsoft.com/azure/azure-resource-manager/bicep/
- https://cloud.google.com/run/docs
- https://docs.aws.amazon.com/lambda/
- https://developer.hashicorp.com/terraform/docs
