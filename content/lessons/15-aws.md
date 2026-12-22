---
id: aws
title: AWS for DevOps
group: Cloud & IaC
order: 15
level: beginner → intermediate
time: 12h
summary: Learn the handful of AWS services a DevOps engineer uses every day (IAM, VPC, EC2, S3, ECR, CloudWatch, EKS) and how to build, secure and ship an app on them from the command line and from CI.
clear: true
---
## Overview
Amazon Web Services (AWS) is a rented data centre you control through an API. Everything you can click in the web console is also an HTTPS API call, and the AWS CLI, the SDKs (such as Python's boto3), CloudFormation, CDK and Terraform all just call that same API. That is why DevOps work on AWS is mostly "write the API calls down as code, review them, and run them from a pipeline". AWS has more than 200 services, but a DevOps engineer lives in about fifteen of them. You do not need to know them all; learn the core set, then add project-specific ones when a job needs them.

In the DevOps pipeline AWS is the **run** and **operate** layer. Code is built and tested by CI (GitHub Actions, Jenkins, GitLab CI), packaged as a Docker image, stored in a registry (ECR), and deployed onto compute (EC2, ECS, EKS or Lambda) inside a private network (VPC) with identities and permissions (IAM) around everything, and metrics, logs and alarms (CloudWatch) watching it. Terraform or CloudFormation creates the whole thing from files in Git.

After this lesson you will be able to: create a safe AWS account with a billing guardrail and no long-lived root keys; explain regions, AZs, VPCs, subnets and security groups and build them; launch and harden an EC2 server and reach it without opening SSH; host a site on S3; push images to ECR; write least-privilege IAM policies; let GitHub Actions deploy with short-lived OIDC credentials instead of stored keys; provision a VPC plus server with Terraform; and answer the AWS questions asked in DevOps interviews.

**Cost warning (read first).** AWS bills per second or per hour for most things, and forgetting a resource costs real money. Free-tier terms changed in 2025: new accounts now typically get a time-limited credit-based free plan rather than the old "12 months of t2.micro" model, and the rules vary by account age, so check the Billing console for your own account. Every lab here ends with a teardown. NAT gateways, load balancers, RDS databases and EKS clusters are the usual surprise bills. Older course videos that show t2.micro and a 12-month free tier are out of date on both counts; use t3.micro and read your own billing page.

**You will be able to:**
- Explain the shared responsibility model, regions, Availability Zones and global versus regional services.
- Secure an account: root MFA, IAM least privilege, roles and temporary credentials, keyless pipelines.
- Build a VPC with subnets and security groups, launch EC2, use S3 and push to ECR.
- Set cost guardrails, alarms and audit trails, and describe IaC and container options on AWS.

**Before you start:** You know Linux ([Linux for DevOps](#linux)), networking basics ([Networking Essentials](#networking)) and containers ([Docker](#docker)).

## Why it matters
**Before:** a developer emails a request, someone orders a physical server, it arrives weeks later sized for the worst-case traffic, and it sits at 20% utilisation. Setup is by hand, so no two servers match, and "it works on my machine" becomes "it works on server 3 only". When traffic triples on a sale day the site falls over, because nobody can add capacity in an afternoon.

**After:** infrastructure is code. A pull request that changes a Terraform file creates a network and servers in minutes, identical every time, and `terraform destroy` removes them when the test is over so you stop paying. Capacity grows and shrinks automatically (elasticity). Each server gets permissions through an IAM role, so there are no passwords or keys on disk to leak.

**Real-world example:** the book Effective DevOps with AWS describes Medium absorbing a roughly 5x traffic spike by autoscaling front-end servers, and notes that a fixed fleet sized for Amazon's Black Friday peak would run at about a quarter average utilisation the rest of the year. Pay-for-use plus automation is the business case; security and cost control are the engineer's job.

## Diagram
```mermaid
flowchart LR
    Dev["Developer push"] --> GH["GitHub Actions"]
    GH -->|"OIDC token"| STS["AWS STS"]
    STS -->|"short-lived creds"| Role["IAM deploy role"]
    Role --> ECR["ECR image registry"]
    Role --> TF["Terraform apply"]
    TF --> VPC["VPC and subnets"]
    VPC --> ALB["Load balancer"]
    ALB --> EC2["EC2 or EKS app"]
    EC2 --> RDS[("Database")]
    EC2 --> CW["CloudWatch logs and alarms"]
    CW --> SNS["SNS email alert"]
    CT["CloudTrail audit log"] -.-> Role
```

## Core concepts
### Cloud models and the shared responsibility model
IaaS (EC2, VPC, EBS) gives you raw building blocks; PaaS (Elastic Beanstalk, RDS) hides the operating system; SaaS is a finished product (Gmail). The more managed the service, the less you operate. AWS secures **the cloud** (buildings, hardware, hypervisor); you secure **what you put in it** (guest OS patches, IAM, security groups, data encryption, your code). Analogy: AWS owns the apartment block and locks the front door; you decide who gets a key to your flat and whether you leave the window open. Most real breaches are customer-side mistakes (a public bucket, a leaked key), not AWS failures.

<!-- simple: IaaS gives you raw land, PaaS gives a built house, SaaS gives a hotel room. The more the provider handles, the less you can change, and the more they are responsible for. Either way, your data and your access settings are yours. -->
<!-- deep: IaaS (EC2, VPC, EBS), PaaS (Elastic Beanstalk, RDS) and SaaS split responsibility differently. Under shared responsibility AWS secures the cloud itself, while you secure what you put in it: configuration, identities, data and guest OS patches on VMs. -->

### Regions, Availability Zones and global vs regional services
A **region** is a geographic area (us-east-1 N. Virginia, eu-west-1 Ireland, af-south-1 Cape Town) with several isolated **Availability Zones** (AZs, names like us-east-1a), each one or more data centres with their own power, linked by fast private networking. Pick a region by four factors: compliance, price (differs per region), which services exist there, and latency to your users. Spread an app over at least two AZs so one failure does not stop it. EC2, VPC and RDS are regional; IAM, Route 53 and CloudFront are global; an S3 bucket name is global but each bucket lives in one region. When "my resource vanished", check the region dropdown first.

<!-- simple: A region is a city with several separate buildings (Availability Zones). Spread across buildings and one fire does not take you down. Some services, like IAM, are global, and most are tied to one region. -->
<!-- deep: A region (us-east-1, eu-west-1, af-south-1) has multiple AZs with separate power and networking. Choose a region by latency, price, service availability and data rules. IAM and Route 53 are global, S3 buckets and EC2 are regional. -->

### The account, root user and IAM
The **root user** (the email you signed up with) can do everything including closing the account. Enable MFA on it, never create access keys for it, and then stop using it. Day to day you use **IAM** (Identity and Access Management): **users** (people or, legacy, machines), **groups** (sets of users), **roles** (an identity that is assumed temporarily, with no password or permanent keys) and **policies** (JSON documents that allow or deny actions). Current best practice for humans is **IAM Identity Center** (SSO) which hands out short-lived credentials; for machines it is roles. Attach policies to groups and roles, not to individual users. Example: a developer group gets EC2 only, QA gets read-only S3.

<!-- simple: The root user is the master key to the whole building. Lock it away with MFA and use ordinary staff accounts for daily work. -->
<!-- deep: Root can do everything including closing the account. Enable MFA, create no access keys for it, and use IAM Identity Center or IAM users and roles for daily tasks. -->

### IAM policies and least privilege
A policy statement has `Effect` (Allow or Deny), `Action` (such as `s3:GetObject`), `Resource` (an ARN) and optional `Condition`. **Everything is denied by default; an explicit Deny always beats any Allow.** Least privilege means granting only the actions on only the resources needed. An ARN looks like `arn:aws:s3:::my-bucket/*` (format `arn:partition:service:region:account:resource`). AWS managed policies like `AdministratorAccess` are convenient in a lab and dangerous in real life. Use the policy simulator and IAM Access Analyzer to check what a policy really allows.

<!-- simple: A policy is a permission slip: who may do what to which thing. Least privilege means giving the smallest slip that still lets the job get done. -->
<!-- deep: A statement has Effect, Action (<code>s3:GetObject</code>), Resource (an ARN) and optional Condition. An explicit Deny always wins, and anything not allowed is denied. Start narrow and widen from access logs. -->

### Roles, STS and temporary credentials
A role has two parts: a **trust policy** (who may assume it: an EC2 service, a Lambda, another account, GitHub's OIDC provider) and **permission policies** (what it may do). Assuming a role calls **STS** (Security Token Service), which returns an access key, secret and session token that expire in minutes to hours. An EC2 instance gets its role through an **instance profile**, so the app calls AWS with no keys on disk. This solves the "bootstrapping trust" problem: a new machine proves who it is by the platform, not by a stored password. Check who you are at any time with `aws sts get-caller-identity`.

<!-- simple: A role is a hat anyone trusted may wear for a while. The trust policy says who can wear it, the permissions say what it can do, and the credentials expire on their own. -->
<!-- deep: A role has a trust policy and permission policies. STS issues temporary credentials when something assumes it. EC2 instance profiles, Lambda execution roles and GitHub OIDC roles all work this way, so no long-lived key is stored. -->

### Networking: VPC, subnets, CIDR, gateways
A **VPC** is your private network in a region, defined by a CIDR block such as `10.0.0.0/16` (the number after the slash is the fixed bits; hosts = 2^(32 minus prefix), so /16 is 65,536 addresses and /24 is 256; AWS reserves 5 per subnet). A **subnet** is a slice of the VPC in one AZ. A subnet is **public** only if its route table has `0.0.0.0/0` pointing to an **internet gateway** (IGW); otherwise it is **private**. Private servers that need outbound internet (OS updates) use a **NAT gateway** (billed hourly, a classic surprise cost) or VPC endpoints. Use private ranges (10.x, 172.16.x, 192.168.x). Plan non-overlapping CIDRs from day one, because peering VPCs with overlapping ranges is impossible.

<!-- simple: A VPC is your own private neighbourhood. Subnets are streets, the internet gateway is the main road out and route tables are the signposts. -->
<!-- deep: A VPC has a CIDR block such as 10.0.0.0/16, subnets per AZ, an internet gateway and route tables. A subnet with a route to the IGW is public. NAT gateways give private subnets outbound access. -->

### Security groups vs network ACLs
A **security group** (SG) is a stateful firewall on the instance's network interface: allow rules only, inbound denied by default, return traffic automatically allowed. A rule's source can be a CIDR or **another security group**, which is the clean way to say "only the app tier may reach the database on 5432" without caring about IPs. A **network ACL** sits on the subnet, is stateless (open both directions), supports Allow and Deny, and evaluates numbered rules in order. Use SGs for almost everything and an NACL only as an extra layer such as blocking a bad IP range. Never leave SSH (22) open to `0.0.0.0/0`.

<!-- simple: A security group is a bouncer at each instance's door who remembers who went in. A network ACL is a gate at the street entrance that checks each person in and out separately. -->
<!-- deep: Security groups are stateful, allow-only and attached to interfaces. NACLs are stateless, ordered, allow and deny rules on subnets. Default: SG inbound denied, outbound allowed. -->

### EC2: servers, AMIs, EBS and user data
**EC2** rents virtual servers. You choose an **AMI** (the OS image: Ubuntu, Amazon Linux 2023), an **instance type** (family and size, such as t3.micro for burstable general use, c for compute, r for memory), a key pair or, better, SSM access, a security group and storage. **EBS** volumes are network disks that survive a stop; the root volume is deleted on terminate by default. **User data** is a script that runs once at first boot, which is how you bootstrap Docker without logging in. **Stop** halts compute billing but keeps the disk (still billed) and the instance can restart; **terminate** deletes it for good. Public IPs change on stop/start unless you attach an Elastic IP. Default login users: `ubuntu` on Ubuntu, `ec2-user` on Amazon Linux (which uses `dnf`, not the old `yum` of Amazon Linux 1).

<!-- simple: EC2 rents a virtual computer. The AMI is the disk image to start from, the instance type is the size, EBS is the disk, and user data is a script that runs on first boot. -->
<!-- deep: Choose AMI, instance family and size, key or SSM access, security group and storage. User data runs at first boot. Stopping saves compute cost but EBS still bills, and terminating deletes. -->

### S3 and object storage
**S3** stores objects (files up to 5 TB) in buckets, replicated across AZs, priced by GB stored plus requests and data out. Bucket names are globally unique. Key features: versioning, lifecycle rules (move to cheaper classes, expire), encryption (on by default with S3-managed keys since 2023), and **Block Public Access** (on by default for new buckets, keep it on). It also hosts static websites, stores Terraform state, CI artifacts and logs. S3 is object storage, not a file system or database; for a shared disk use EFS, for a block disk use EBS.

<!-- simple: S3 is an endless filing cabinet of files (objects) in labelled drawers (buckets). Block public access by default, and open only what you mean to. -->
<!-- deep: Objects up to 5 TB in globally unique bucket names, replicated across AZs, billed by storage, requests and data out. Use Block Public Access, versioning and encryption. A static site is the one case for public read. -->

### Infrastructure as Code on AWS: CloudFormation, CDK, Terraform
The automation ladder is console, then CLI, then SDK, then IaC. **CloudFormation** is AWS-native declarative YAML/JSON: a **stack** owns a set of resources, **change sets** preview an update, and deleting the stack deletes the resources. **CDK** lets you write TypeScript or Python that synthesises CloudFormation (constructs at L1 raw, L2 curated, L3 patterns; needs a one-time `cdk bootstrap`). **Terraform** (HashiCorp, with the open-source fork OpenTofu) is cloud-neutral and uses a state file. Choose by organisation: all-in on AWS means CloudFormation or CDK get new features first; multi-cloud or a mixed toolbox points to Terraform. This lesson uses Terraform because it is the most common in job ads.

<!-- simple: The automation ladder goes console, then CLI, then SDK, then code that describes the whole setup (IaC) so it can be reviewed and repeated. -->
<!-- deep: CloudFormation is AWS-native, CDK generates it from code and Terraform is multi-cloud. IaC gives review, repeatability and drift detection. Keep state remote and encrypted. -->

### Containers on AWS: ECR, ECS, Fargate, EKS
**ECR** is the private Docker registry (the AWS Docker Hub). **ECS** is AWS's own orchestrator: a task definition describes containers, a service keeps N copies running. **Fargate** runs ECS (or EKS) tasks without you managing servers and bills per second for vCPU and memory. **EKS** is managed Kubernetes: AWS runs the control plane (about 0.10 USD/hour just for that), and you run nodes yourself, on managed node groups, with Fargate, or with **EKS Auto Mode** where nodes appear on demand. If you know Kubernetes, EKS adds mainly IAM, networking and load-balancer integration. ECS is simpler but AWS-only; EKS is portable but more work. Security groups and IAM roles attach at the task level in ECS.

<!-- simple: ECR is the image shelf, ECS and EKS are the managers that run containers, and Fargate means you do not manage the machines under them. -->
<!-- deep: ECR stores images, ECS runs task definitions on EC2 or Fargate, and EKS is managed Kubernetes. Choose ECS for simplicity on AWS, EKS for Kubernetes portability. -->

### Observability and audit: CloudWatch, CloudTrail, Config
Do not confuse these. **CloudWatch** is monitoring: metrics (CPU), logs (log groups and streams with retention), alarms that notify through **SNS** (email, SMS, webhook) and dashboards. **CloudTrail** records who called which AWS API and when (management events are viewable for 90 days; create a trail to S3 for longer), the audit log for investigations. **AWS Config** records resource configuration over time and flags drift against rules, such as an unencrypted volume or a bucket without versioning. Alert on symptoms that need a human, not on every cause. Graph p95 or p99 latency, not the average.

<!-- simple: CloudWatch watches how things run, CloudTrail records who did what, and Config records how things are set up and changed. -->
<!-- deep: CloudWatch is metrics, logs and alarms. CloudTrail logs API calls for audit. AWS Config tracks resource configuration and compliance over time. Do not confuse them. -->

### Cost control and automation habits
Cloud cost is a DevOps responsibility. Set an **AWS Budget** with email alerts before anything else, tag every resource (`Project`, `Owner`), use Cost Explorer to see spend per service, and delete idle things (unattached EBS volumes, old snapshots, forgotten instances; public IPv4 addresses and Elastic IPs are billed hourly too). A simple bash script using the CLI and `jq` that lists EC2, S3 and IAM users, run daily from cron, is a good first resource tracker. Prefer Spot instances for fault-tolerant work and rightsize instances using CloudWatch data.

<!-- simple: The cloud bill is everyone's job. Set a budget alert first, tag everything and shut down what you do not use. -->
<!-- deep: Create an AWS Budget with email alerts at 80 percent, tag resources (<code>Project</code>, <code>Owner</code>), schedule dev shutdowns, delete unattached volumes and unused IPs and review Cost Explorer. -->

### Secrets, encryption and keyless pipelines
Long-lived access keys are the biggest practical risk. Prefer, in order: roles on AWS compute; IAM Identity Center for people; **OIDC federation** for CI so GitHub Actions asks STS for a 1-hour credential with no stored secret. For application secrets use **SSM Parameter Store** (SecureString, free standard tier) or **Secrets Manager** (about 0.40 USD per secret per month, with automatic rotation for databases). **KMS** manages the encryption keys behind S3, EBS, RDS and secrets using envelope encryption (a master key encrypts data keys, data keys encrypt data). Certificates come from **ACM** (free public certs, attach to load balancers and CloudFront, not directly to EC2).

<!-- simple: A long-lived access key is a key left under the doormat. Prefer short-lived keys that expire, and best of all, keys that never exist. -->
<!-- deep: In order of preference: roles on AWS compute, Identity Center for people, OIDC for CI, then access keys only as a last resort with rotation. Use KMS for encryption and Secrets Manager for secrets. -->

### AWS project ladder, level 1: seven beginner projects
Reading about AWS teaches vocabulary; building teaches judgement. This ladder is a popular list of 21 projects, one a week, and the notes under each one are this course's own. Level 1 is seven small builds, each with one service pairing to master and one failure to cause on purpose.

1. **Static website:** S3, CloudFront and Route 53 (plus a free ACM certificate). Keep the bucket private and let CloudFront read it. Break it by changing a file and watching the cache serve the old one until you invalidate it. A hosted zone has a small monthly fee.
2. **Linux web server:** EC2, Nginx and a security group. Allow only ports 80 and 443 to the world and SSH from your address (or use Session Manager). Break it by rebooting and checking that Nginx starts by itself.
3. **Automated file backup:** S3, Lambda and an EventBridge schedule. Break it by making the function fail, then find the error in the logs and raise an alarm. A backup you never restored is only a hope.
4. **Serverless contact form:** API Gateway, Lambda and SES. A new SES account is in a sandbox and can only send to addresses you have verified until you ask for production access. Validate input and limit request rates.
5. **Cloud cost monitoring:** AWS Budgets and SNS. Set a tiny threshold on purpose so the alert fires and you see the email. Billing data lags, so alerts are not instant.
6. **Secure file storage:** S3, IAM and KMS. Block public access, require TLS, encrypt with a key you control, and test with a user who lacks permission to use the key.
7. **Serverless to-do app:** Lambda, API Gateway and DynamoDB. Choose the table key from the question you ask most (all items for one user). Break it with two writes to the same item and use a conditional write.

- **One pairing each:** every project teaches one idea, not twenty.
- **Break one thing:** cause a failure on purpose and read the evidence.
- **Cost traps:** hosted zones, idle servers and forgotten resources bill quietly.
- **Prove it:** a screenshot or a log line beats a claim.

<!-- flow: Plan on paper:doc|Build one service pair:gear|Break it:bug|Read the logs:eye|Tear down:check -->
<!-- say: Each beginner project teaches one pairing of services. | Cause a failure on purpose and read the evidence. | Block public access and use least privilege from the start. | Tear down at the end and note the cost. -->
<!-- ex: 22 -->
<!-- q: In the secure storage project, a user without permission to use the ___ cannot read the objects | the ___ | KMS key | Encryption keys carry their own permissions. -->

<!-- simple: Seven small builds, each pairing two or three services and one failure you cause on purpose. -->
<!-- deep: Level 1 covers hosting, compute, scheduled automation, serverless APIs, cost alerts, encrypted storage and a DynamoDB app, each with a deliberate failure test. -->

### AWS project ladder, level 2: seven intermediate projects
Level 2 joins services together, so the interesting failures now live between them: a queue that fills, a role that is too wide, a health check that never turns green.

8. **Serverless URL shortener:** Lambda, DynamoDB and API Gateway. Generate short codes, store them with a conditional write so two links never share a code, and add a time-to-live attribute so old links expire. Choose a redirect status deliberately: a permanent one is cached by browsers.
9. **Three-tier web app:** EC2, an ALB, RDS and a VPC. Put the load balancer in public subnets and the servers and database in private ones across two Availability Zones. Let each tier accept traffic only from the tier in front of it. Break it by stopping a server and rebooting the database with failover.
10. **CI/CD pipeline:** GitHub, CodeBuild and CodePipeline. Add a manual approval before production. A failing test must stop the release; prove it by committing one.
11. **Image processing:** S3, Lambda and SQS. Put a dead-letter queue on the queue and never write results under the prefix that triggers the function, or it will trigger itself in a loop.
12. **Real-time notifications:** SNS, SQS and Lambda. One topic fans out to several queues. Delivery is at least once, so make the consumer idempotent, and use filter policies so each queue gets only its messages.
13. **Containerized web app:** Docker, ECR, ECS and Fargate behind a load balancer. Learn the two roles: the execution role pulls the image and writes logs; the task role is what your code uses.
14. **Monitoring dashboard:** CloudWatch, CloudTrail and SNS. Build a dashboard, an alarm that emails you, and a CloudTrail search that answers "who changed this?".

- **Failure lives between services:** test the seams, not just each part.
- **Queues need a dead-letter queue** and an alarm on its depth.
- **Idempotent consumers:** the same message may arrive twice.
- **Two roles on containers:** execution role versus task role.

<!-- flow: Client:laptop|Load balancer:net|App tier:server|Queue:queue|Worker:gear|Data store:db -->
<!-- say: Level 2 joins services, so test the joins. | Every queue gets a dead-letter queue and an alarm. | Consumers must tolerate the same message twice. | Never let a function write to the prefix that triggers it. -->
<!-- q: A function that writes its output into the same S3 prefix that triggers it will ___ | it will ___ | trigger itself in a loop | Use a separate prefix or bucket for results. -->

<!-- simple: Seven projects where services meet, so the lessons are about seams: queues, roles and health checks. -->
<!-- deep: Level 2 builds a shortener, a three-tier app, a pipeline, queue-based image processing, SNS fan-out, a Fargate service and an observability dashboard. -->

### AWS project ladder, level 3: seven advanced projects
Level 3 projects look like real work. Each one has a number you can measure (recovery time, requests per second, cost per month), so keep notes.

15. **Auto-scaling e-commerce platform:** ALB, an EC2 Auto Scaling group and RDS. Keep sessions out of the servers, use target tracking for scaling, and run a load test (the Prometheus and k6 project in this course shows how) to watch it add servers.
16. **Multi-region disaster recovery:** Route 53, S3 replication and AWS Backup. Write down your recovery point objective and recovery time objective first, then run a drill and time it. S3 replication needs versioning on both buckets.
17. **Kubernetes application:** EKS, ECR and an ALB. Give pods their own AWS permissions through a role instead of node-wide access. The control plane bills hourly, so tear the cluster down after each session.
18. **Streaming pipeline:** Kinesis, Lambda, S3 and Athena. Pick a partition key that spreads load, store data as columnar files and partition it by date so Athena scans less and costs less.
19. **Infrastructure as Code deployment:** Terraform for a VPC, EC2 and RDS. Keep state in S3 with locking, run plan in pull requests, and prove you can destroy and recreate everything.
20. **Serverless RAG chatbot:** Bedrock, Lambda and OpenSearch Serverless. Check that your model is offered in your region and accept any terms it needs. Classic vector collections bill a minimum even when idle; the newer NextGen ones can scale compute to zero and then charge only for storage. Check which kind you created, read the current pricing page, and delete it after the lab.
21. **Production-ready microservices:** ECS, API Gateway, SQS and DynamoDB. Give each service its own data, trace requests across services, set timeouts and retries, and add a dead-letter queue.

- **Measure:** recovery time, throughput and monthly cost are the proof.
- **Drill the disaster:** an untested failover is a guess.
- **Cost traps:** EKS control plane, NAT gateways, classic vector collections and provisioned shards bill while idle.
- **Destroy and recreate:** if you cannot, it is not infrastructure as code.

<!-- flow: Design:doc|Build with code:code|Load or fail it:fire|Measure:chart|Document and destroy:check -->
<!-- say: Level 3 projects have numbers you can measure. | A disaster plan is only real after a timed drill. | Several services bill every hour they exist. | If you cannot destroy and recreate it, it is not code. -->
<!-- q: A recovery drill measures your recovery ___ objective | the ___ | time | RTO is how long recovery may take; RPO is how much data may be lost. -->

<!-- simple: Seven production-style builds where you measure scaling, recovery, cost and tracing. -->
<!-- deep: Level 3 covers autoscaling, multi-region DR, EKS, streaming analytics, full Terraform, a Bedrock RAG chatbot and queue-linked microservices. -->

### The seven-step finish line for every AWS project
The same seven steps turn any of the 21 projects from a tutorial you followed into something you can defend in an interview. Do them in this order, and write the evidence into the README.

1. **Draw the architecture:** boxes, arrows, and the trust boundary between public and private.
2. **Least-privilege access:** each role may do only what the project needs, on only the resources it names.
3. **Monitoring and logging:** at least one alarm and one log search that answers a real question.
4. **Automate deployment:** the whole stack comes from code (Terraform, CloudFormation or CDK), not from clicks.
5. **Test failure and recovery:** stop a server, fail a function, restore a backup, and record what happened.
6. **Calculate the cost:** list every part, mark which ones bill while idle, and write the monthly estimate with the date you checked the pricing page.
7. **Document on GitHub:** a README with the diagram, the commands, the evidence from step 5 and the teardown steps.

Cost is the step people skip. Pay-per-use parts (functions, requests, storage) cost almost nothing when idle; always-on parts (servers, load balancers, NAT gateways, managed databases) cost money every hour even with no traffic. Splitting your estimate into those two groups shows you where the bill comes from and what to turn off first.

- **Diagram first:** you cannot secure what you have not drawn.
- **Evidence over claims:** logs, timings and screenshots go in the README.
- **Split the cost:** idle cost versus usage cost.
- **Teardown is a step:** write it down and run it.

<!-- flow: Diagram:doc|Least privilege:lock|Monitor:eye|Automate:code|Break and recover:bug|Cost:chart|Document:check -->
<!-- say: Draw it, lock it down, watch it, automate it. | Break it and record the recovery. | Split cost into idle and usage. | The README is the deliverable. -->
<!-- ex: 21 -->
<!-- q: Servers, load balancers and NAT gateways are ___ costs because they bill with no traffic | ___ costs | always-on | Pay-per-use parts cost almost nothing when idle. -->

<!-- simple: Seven habits that make a cloud project portfolio-worthy: diagram, permissions, monitoring, code, failure test, cost and write-up. -->
<!-- deep: Apply a fixed checklist to every project: architecture diagram, least privilege, monitoring, IaC, failure and recovery tests, a cost model split into idle and usage costs, and a GitHub README with evidence. -->

## Commands and examples
### Install AWS CLI v2 on Ubuntu
The CLI is how you script everything. Use the v2 installer, not the old `pip install awscli` from some tutorials.
```bash
cd /tmp
curl -s "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o awscliv2.zip
unzip -q awscliv2.zip                 # sudo apt install unzip if missing
sudo ./aws/install                    # installs to /usr/local/aws-cli
aws --version                         # expect aws-cli/2.x
```

**Predict first.** Why use the v2 installer rather than <code>pip install awscli</code>? <details><summary>Check your prediction</summary>v2 is the maintained version, installed from AWS's own bundle. Not run here: it needs network access to AWS and root.</details>

**Trace it.**
1. Download the installer.
2. Unzip.
3. Run install.
4. Check aws --version.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ___
```
<details><summary>Check the blanks</summary><code>--version</code></details>

### Sign in without long-lived keys (IAM Identity Center)
Use SSO for your own CLI access so credentials expire. Set up Identity Center in the console first, then:
```bash
aws configure sso                     # prompts: start URL, region, account, role; names the profile
aws sso login --profile dev           # opens browser, caches a short-lived token
aws sts get-caller-identity --profile dev     # shows account ID and role ARN you are using
export AWS_PROFILE=dev                # make this profile the default for the shell
```

**Predict first.** Why prefer SSO over an access key for your own CLI? <details><summary>Check your prediction</summary>SSO credentials expire, so a leaked laptop does not hold a permanent key. Not run here: it needs an AWS account.</details>

**Trace it.**
1. Set up Identity Center.
2. Configure an SSO profile.
3. Log in.
4. Use the profile.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws configure ___
```
<details><summary>Check the blanks</summary><code>sso</code></details>

### Classic credentials (lab only) and profiles
If you must use an access key (a throwaway lab user), keep it in a named profile and rotate it. Never use root keys.
```bash
aws configure --profile lab           # access key id, secret, default region, output json
cat ~/.aws/config                     # region and output live here
chmod 600 ~/.aws/credentials          # secret lives here, plain text, so lock it down
aws s3 ls --profile lab               # use a profile per command
aws iam list-access-keys --user-name labuser    # audit keys; delete unused ones
```

**Predict first.** Where does a lab access key go, and what must you never use? <details><summary>Check your prediction</summary>In a named profile, rotated, and never root keys. Not run here: needs an account.</details>

**Trace it.**
1. Create a throwaway user.
2. Configure a named profile.
3. Use --profile.
4. Rotate.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws configure --profile ___
```
<details><summary>Check the blanks</summary><code>lab</code></details>

### Billing guardrail first
Create a monthly budget that emails you at 80 percent. Billing data and budgets are served from us-east-1.
```bash
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
cat > budget.json <<'JSON'
{ "BudgetName": "monthly-10usd", "BudgetType": "COST", "TimeUnit": "MONTHLY",
  "BudgetLimit": { "Amount": "10", "Unit": "USD" } }
JSON
cat > notify.json <<'JSON'
[{ "Notification": { "NotificationType": "ACTUAL", "ComparisonOperator": "GREATER_THAN",
   "Threshold": 80, "ThresholdType": "PERCENTAGE" },
   "Subscribers": [{ "SubscriptionType": "EMAIL", "Address": "you@example.com" }] }]
JSON
aws budgets create-budget --account-id "$ACCOUNT" \
  --budget file://budget.json --notifications-with-subscribers file://notify.json
```

**Predict first.** At what spend level does the budget email you? <details><summary>Check your prediction</summary>At 80 percent of the monthly amount. Budgets are served from us-east-1. Not run here: needs an account.</details>

**Trace it.**
1. Get the account id.
2. Create the budget.
3. Add a notification.
4. Confirm the email.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
--threshold ___
```
<details><summary>Check the blanks</summary><code>80</code></details>

### Query and filter with --query and jq
`--query` uses JMESPath to cut huge JSON down; `--output table` is readable for humans.
```bash
# Running instances: id, type, state, name tag
aws ec2 describe-instances \
  --filters Name=instance-state-name,Values=running \
  --query 'Reservations[].Instances[].[InstanceId,InstanceType,Tags[?Key==`Name`]|[0].Value]' \
  --output table
# Same idea with jq for scripts
aws ec2 describe-instances | jq -r '.Reservations[].Instances[].InstanceId'
aws ec2 describe-regions --query 'Regions[].RegionName' --output text    # list regions
```

**Predict first.** Which flag filters the JSON and which language does it use? <details><summary>Check your prediction</summary><code>--query</code> uses JMESPath. <code>--output table</code> makes it readable. Not run here: needs an account.</details>

**Trace it.**
1. Run a describe command.
2. Add --query.
3. Choose table output.
4. Pipe to jq if needed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ec2 describe-instances --___ 'Reservations[].Instances[].InstanceId'
```
<details><summary>Check the blanks</summary><code>query</code></details>

### Build a small VPC with the CLI
Shows the real pieces: VPC, subnet, internet gateway, route. Tag everything so cleanup is easy.
```bash
VPC=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId --output text)
aws ec2 create-tags --resources "$VPC" --tags Key=Name,Value=lab-vpc
SUBNET=$(aws ec2 create-subnet --vpc-id "$VPC" --cidr-block 10.0.1.0/24 \
  --availability-zone us-east-1a --query Subnet.SubnetId --output text)
IGW=$(aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text)
aws ec2 attach-internet-gateway --internet-gateway-id "$IGW" --vpc-id "$VPC"
RT=$(aws ec2 create-route-table --vpc-id "$VPC" --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id "$RT" --destination-cidr-block 0.0.0.0/0 --gateway-id "$IGW"  # this route makes it public
aws ec2 associate-route-table --route-table-id "$RT" --subnet-id "$SUBNET"
aws ec2 modify-subnet-attribute --subnet-id "$SUBNET" --map-public-ip-on-launch
```

**Predict first.** Which piece makes a subnet public? <details><summary>Check your prediction</summary>A route to the internet gateway in its route table. Not run here: needs an account and creates billable resources.</details>

**Trace it.**
1. Create the VPC.
2. Create a subnet.
3. Attach an internet gateway.
4. Add a default route.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ec2 create-route --route-table-id $RT --destination-cidr-block 0.0.0.0/0 --gateway-id ___
```
<details><summary>Check the blanks</summary><code>$IGW</code></details>

### Security group that allows only your IP
Open SSH to a single /32, and a web port to the world only if the app is meant to be public.
```bash
MYIP=$(curl -s https://checkip.amazonaws.com)
SG=$(aws ec2 create-security-group --group-name lab-web --description "lab web" \
  --vpc-id "$VPC" --query GroupId --output text)
aws ec2 authorize-security-group-ingress --group-id "$SG" --protocol tcp --port 22 --cidr "$MYIP/32"
aws ec2 authorize-security-group-ingress --group-id "$SG" --protocol tcp --port 80 --cidr 0.0.0.0/0
# Tier-to-tier rule: DB group accepts 5432 only from the app group, not from IPs
# aws ec2 authorize-security-group-ingress --group-id sg-DB --protocol tcp --port 5432 --source-group sg-APP
```

**Predict first.** Why open SSH to a /32? <details><summary>Check your prediction</summary>A /32 is a single IP address, so only your address can try. Not run here: needs an account.</details>

**Trace it.**
1. Find your IP.
2. Create the group.
3. Allow port 22 from you only.
4. Allow 80 only if the app is public.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
--cidr $MYIP/___
```
<details><summary>Check the blanks</summary><code>32</code></details>

### Launch an Ubuntu EC2 instance with Docker via user data
Look up the current Ubuntu AMI from the public SSM parameter instead of hard-coding an ID.
```bash
AMI=$(aws ssm get-parameter \
  --name /aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id \
  --query Parameter.Value --output text)
cat > userdata.sh <<'SCRIPT'
#!/bin/bash
apt-get update -y
apt-get install -y docker.io          # Ubuntu's own Docker package, simplest for a lab
systemctl enable --now docker         # start now and on every boot
usermod -aG docker ubuntu             # group is root-equivalent; fine for a lab only
SCRIPT
aws ec2 create-key-pair --key-name lab-key --key-type ed25519 \
  --query KeyMaterial --output text > lab-key.pem && chmod 400 lab-key.pem
aws ec2 run-instances --image-id "$AMI" --instance-type t3.micro --key-name lab-key \
  --subnet-id "$SUBNET" --security-group-ids "$SG" --user-data file://userdata.sh \
  --metadata-options HttpTokens=required \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=lab-web}]'
```

**Predict first.** Why look up the AMI via an SSM parameter? <details><summary>Check your prediction</summary>AMI IDs change per region and over time, so hard-coding one goes stale. Not run here: needs an account.</details>

**Trace it.**
1. Look up the AMI.
2. Write user data.
3. Run instances.
4. Wait until running.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ssm get-parameter --name ___
```
<details><summary>Check the blanks</summary><code>/aws/service/canonical/ubuntu/server/...</code> (the public parameter path)</details>

### Connect: SSH, then SSM Session Manager
SSH needs the key and the right user; the `chmod` avoids "UNPROTECTED PRIVATE KEY FILE". Session Manager needs no open port or key, only an instance role with `AmazonSSMManagedInstanceCore` and the Session Manager plugin installed locally.
```bash
ssh -i lab-key.pem ubuntu@<public-ip>          # Ubuntu AMI user is ubuntu (Amazon Linux: ec2-user)
ssh -vvv -i lab-key.pem ubuntu@<public-ip>     # verbose output when it fails
aws ssm start-session --target i-0123456789abcdef0   # shell with port 22 closed
aws ec2 describe-instance-status --instance-ids i-0123456789abcdef0   # wait for 2/2 checks
```

**Predict first.** What advantage does Session Manager have over SSH? <details><summary>Check your prediction</summary>No open port and no key to manage; access is logged and controlled by IAM. Not run here: needs an instance.</details>

**Trace it.**
1. chmod the key.
2. SSH as the right user.
3. Or use SSM.
4. Prefer SSM.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
chmod ___ key.pem
```
<details><summary>Check the blanks</summary><code>400</code></details>

### Stop, start, terminate
Stopping saves compute cost, terminating ends everything. Clean up when a lab is done.
```bash
aws ec2 stop-instances --instance-ids i-0123456789abcdef0
aws ec2 start-instances --instance-ids i-0123456789abcdef0   # public IP will change
aws ec2 terminate-instances --instance-ids i-0123456789abcdef0
aws ec2 describe-volumes --filters Name=status,Values=available \
  --query 'Volumes[].VolumeId'               # unattached EBS volumes still cost money
```

**Predict first.** What is the difference between stop and terminate? <details><summary>Check your prediction</summary>Stop pauses compute billing but the disk remains and costs; terminate deletes the instance. Not run here: needs an instance.</details>

**Trace it.**
1. Stop.
2. Start again.
3. Terminate when done.
4. Check for leftover volumes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ec2 ___-instances --instance-ids $ID
```
<details><summary>Check the blanks</summary><code>terminate</code></details>

### S3 basics and a static website
S3 is the cheapest way to host a static site. Use `s3` for everyday copy and sync, `s3api` for settings.
```bash
BUCKET=jude-lab-$RANDOM$RANDOM                 # names are globally unique
aws s3 mb s3://$BUCKET --region us-east-1
aws s3 cp index.html s3://$BUCKET/
aws s3 sync ./site s3://$BUCKET --delete       # make the bucket match the folder
aws s3api put-bucket-versioning --bucket $BUCKET --versioning-configuration Status=Enabled
aws s3 presign s3://$BUCKET/index.html --expires-in 300   # temporary private link, 5 minutes
aws s3 rm s3://$BUCKET --recursive && aws s3 rb s3://$BUCKET   # teardown
```
For a public website, front a private bucket with CloudFront and Origin Access Control rather than turning off Block Public Access.

**Predict first.** Which command family handles everyday copy, and which handles settings? <details><summary>Check your prediction</summary><code>aws s3</code> for copy and sync, <code>aws s3api</code> for settings. Not run here: needs an account.</details>

**Trace it.**
1. Create a bucket.
2. Sync files.
3. Set website config.
4. Review public access.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws s3 ___ ./site s3://$BUCKET
```
<details><summary>Check the blanks</summary><code>sync</code></details>

### Write and attach a least-privilege policy
This policy lets a role read one bucket prefix and nothing else.
```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "ReadAppConfig",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::my-app-config/prod/*" },
    { "Sid": "ListThePrefix",
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::my-app-config",
      "Condition": { "StringLike": { "s3:prefix": ["prod/*"] } } }
  ]
}
```
```bash
aws iam create-policy --policy-name AppConfigRead --policy-document file://policy.json
aws iam simulate-principal-policy --policy-source-arn <role-arn> \
  --action-names s3:GetObject --resource-arns arn:aws:s3:::my-app-config/prod/a.txt
```

**Predict first.** Which parts make this policy least-privilege? <details><summary>Check your prediction</summary>It allows one action on one bucket prefix and nothing else. I did not run it; I read the JSON shape only.</details>

**Trace it.**
1. Choose Effect.
2. Choose Action.
3. Choose the Resource ARN.
4. Attach to the role.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
"Resource": "arn:aws:s3:::___/reports/*"
```
<details><summary>Check the blanks</summary><code>BUCKET</code> (your bucket name)</details>

### Give an EC2 instance a role (no keys on the box)
The trust policy says who may assume the role; the instance profile attaches it to EC2.
```bash
cat > trust.json <<'JSON'
{ "Version": "2012-10-17", "Statement": [{ "Effect": "Allow",
  "Principal": { "Service": "ec2.amazonaws.com" }, "Action": "sts:AssumeRole" }] }
JSON
aws iam create-role --role-name lab-ec2-role --assume-role-policy-document file://trust.json
aws iam attach-role-policy --role-name lab-ec2-role \
  --policy-arn arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
aws iam create-instance-profile --instance-profile-name lab-ec2-profile
aws iam add-role-to-instance-profile --instance-profile-name lab-ec2-profile --role-name lab-ec2-role
# then add --iam-instance-profile Name=lab-ec2-profile to run-instances
```

**Predict first.** What is the instance profile for? <details><summary>Check your prediction</summary>It is the wrapper that attaches a role to an EC2 instance, so there are no keys on the box. Not run here: needs an account.</details>

**Trace it.**
1. Write the trust policy.
2. Create the role.
3. Create the instance profile.
4. Attach to the instance.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws iam create-instance-___ --instance-profile-name app
```
<details><summary>Check the blanks</summary><code>profile</code></details>

### Push a Docker image to ECR
ECR is a private registry. Login uses a 12-hour token from the CLI, so no password is stored.
```bash
REGION=us-east-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
aws ecr create-repository --repository-name myapp --image-scanning-configuration scanOnPush=true
aws ecr get-login-password --region $REGION | \
  docker login --username AWS --password-stdin $ACCOUNT.dkr.ecr.$REGION.amazonaws.com
docker build -t myapp:1.0 .
docker tag myapp:1.0 $ACCOUNT.dkr.ecr.$REGION.amazonaws.com/myapp:1.0   # tag must include the registry host
docker push $ACCOUNT.dkr.ecr.$REGION.amazonaws.com/myapp:1.0
```

**Predict first.** Why is no password stored when logging in to ECR? <details><summary>Check your prediction</summary>The CLI gets a 12-hour token and pipes it to docker login. Not run here: needs Docker and an account.</details>

**Trace it.**
1. Get a login password.
2. Log in.
3. Tag the image.
4. Push.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ecr get-login-___ --region $REGION | docker login --username AWS --password-stdin ...
```
<details><summary>Check the blanks</summary><code>password</code></details>

### Terraform: provider, VPC and EC2 in one file
Terraform 1.x with the AWS provider. Keep it small, tag everything, and run `plan` before `apply`.
```hcl
terraform {
  required_version = ">= 1.6"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }   # lock file pins the exact version
  }
}
provider "aws" { region = "us-east-1" }          # credentials come from env, profile or SSO, never in code

variable "my_ip_cidr" { type = string }          # e.g. 203.0.113.7/32, passed with -var

data "aws_ssm_parameter" "ubuntu" {              # always the latest Ubuntu 24.04 AMI
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id"
}

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags                 = { Name = "lab", Project = "devops-hub" }
}
resource "aws_internet_gateway" "igw" { vpc_id = aws_vpc.main.id }
resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true
}
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }
}
resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}
resource "aws_security_group" "web" {
  vpc_id = aws_vpc.main.id
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.my_ip_cidr]               # only you
  }
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"                           # "-1" must be a string: all protocols
    cidr_blocks = ["0.0.0.0/0"]
  }
}
resource "aws_instance" "web" {
  ami                    = data.aws_ssm_parameter.ubuntu.value
  instance_type          = "t3.micro"
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]
  user_data              = file("userdata.sh")
  metadata_options { http_tokens = "required" }  # IMDSv2 only
  root_block_device {
    volume_size = 10
    encrypted   = true
  }
  tags = { Name = "web", Project = "devops-hub" }
}
output "public_ip" { value = aws_instance.web.public_ip }
```
```bash
terraform init && terraform fmt && terraform validate
terraform plan -var="my_ip_cidr=$(curl -s https://checkip.amazonaws.com)/32"
terraform apply -var="my_ip_cidr=$(curl -s https://checkip.amazonaws.com)/32"
terraform destroy -var="my_ip_cidr=0.0.0.0/32"     # destroy still needs the variable; value does not matter
```

**Predict first.** Why run <code>terraform plan</code> before <code>apply</code>? <details><summary>Check your prediction</summary>To see what will change before it happens. Not run here: no cloud account.</details>

**Trace it.**
1. Write the provider.
2. Describe the VPC and EC2.
3. Run plan.
4. Apply.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
terraform ___
```
<details><summary>Check the blanks</summary><code>plan</code></details>

### Remote Terraform state in S3
Local state on a laptop is lost or leaked; keep it in an encrypted, versioned bucket. Terraform 1.10 and newer supports native S3 locking.
```hcl
terraform {
  backend "s3" {
    bucket       = "my-tf-state-123456789012"   # created once, versioning and encryption on
    key          = "devops-hub/lab/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true                          # S3-native lock, replaces the old DynamoDB table
  }
}
```

**Predict first.** Why keep state in an encrypted, versioned bucket? <details><summary>Check your prediction</summary>A laptop copy can be lost or leaked, and state can hold secrets. Not run here: needs an account.</details>

**Trace it.**
1. Create the bucket.
2. Enable versioning.
3. Configure the backend.
4. Migrate state.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
backend "s3" {
  encrypt = ___
}
```
<details><summary>Check the blanks</summary><code>true</code></details>

### GitHub Actions deploys to AWS with OIDC, no stored keys
Create an IAM OIDC provider for `token.actions.githubusercontent.com` and a role whose trust policy limits it to your repo and branch, then the workflow requests a token.
```yaml
name: deploy
on:
  push:
    branches: [main]
permissions:
  id-token: write        # allows the job to request an OIDC token
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # not a secret, just an ARN
          aws-region: us-east-1
      - id: ecr
        uses: aws-actions/amazon-ecr-login@v2
      - name: Build and push
        run: |
          IMG=${{ steps.ecr.outputs.registry }}/myapp:${{ github.sha }}
          docker build -t "$IMG" . && docker push "$IMG"
```
The role's trust policy must pin the subject, for example `repo:YOUR_USER/YOUR_REPO:ref:refs/heads/main`, or any repository could assume it.

**Predict first.** What limits which repo and branch can assume the role? <details><summary>Check your prediction</summary>The role's trust policy conditions on the OIDC subject. Not run here: needs GitHub and an account.</details>

**Trace it.**
1. Create the OIDC provider.
2. Create the role with a trust condition.
3. Request id-token in the workflow.
4. Assume the role.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
role-to-assume: arn:aws:iam::$ACCOUNT:role/___
```
<details><summary>Check the blanks</summary><code>github-deploy</code> (your role)</details>

### Deploy to EC2 over SSM instead of SSH
This removes the need for port 22 and a stored `.pem` in CI. The instance needs the SSM role and the CI role needs `ssm:SendCommand`.
```bash
IMG=123456789012.dkr.ecr.us-east-1.amazonaws.com/myapp:abc123    # the tag the pipeline just pushed
aws ssm send-command --document-name AWS-RunShellScript \
  --targets Key=tag:Name,Values=lab-web \
  --parameters "commands=[\"docker rm -f app || true\",\"docker run -d --name app -p 80:3000 $IMG\"]" \
  --query Command.CommandId --output text
aws ssm list-command-invocations --command-id <id> --details   # read the output
```
The instance also needs `docker login` to ECR (give its role `AmazonEC2ContainerRegistryReadOnly`) before it can pull a private image.

**Predict first.** Why is deploying over SSM safer than SSH from CI? <details><summary>Check your prediction</summary>No port 22 and no stored key; access is by IAM and logged. Not run here: needs an account.</details>

**Trace it.**
1. Instance has the SSM role.
2. CI role has SendCommand.
3. Send the command.
4. Read the output.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ssm send-___ --document-name AWS-RunShellScript ...
```
<details><summary>Check the blanks</summary><code>command</code></details>

### CloudWatch alarm with an SNS email
Alert when CPU stays high. The SNS subscription must be confirmed by clicking the email link.
```bash
TOPIC=$(aws sns create-topic --name ops-alerts --query TopicArn --output text)
aws sns subscribe --topic-arn "$TOPIC" --protocol email --notification-endpoint you@example.com
aws cloudwatch put-metric-alarm --alarm-name web-cpu-high \
  --namespace AWS/EC2 --metric-name CPUUtilization \
  --dimensions Name=InstanceId,Value=i-0123456789abcdef0 \
  --statistic Average --period 300 --evaluation-periods 2 --threshold 80 \
  --comparison-operator GreaterThanThreshold --alarm-actions "$TOPIC"
aws logs tail /myapp/prod --follow            # live-tail a log group
```

**Predict first.** What must you do before the alarm email arrives? <details><summary>Check your prediction</summary>Confirm the SNS subscription by clicking the link in the email. Not run here: needs an account.</details>

**Trace it.**
1. Create a topic.
2. Subscribe your email.
3. Create the alarm.
4. Confirm the email.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws sns ___ --topic-arn $TOPIC --protocol email --notification-endpoint you@example.com
```
<details><summary>Check the blanks</summary><code>subscribe</code></details>

### Resource tracker script for cost hygiene
A starter FinOps script: list what is running, then run it daily from cron.
```bash
#!/bin/bash
# aws_tracker.sh - daily inventory of billable things
set -euo pipefail                              # stop on error, unset var, or failed pipe
echo "== Running EC2 =="
aws ec2 describe-instances --filters Name=instance-state-name,Values=running \
  | jq -r '.Reservations[].Instances[] | [.InstanceId,.InstanceType] | @tsv'
echo "== Unattached EBS =="
aws ec2 describe-volumes --filters Name=status,Values=available | jq -r '.Volumes[].VolumeId'
echo "== Elastic IPs not associated =="
aws ec2 describe-addresses --query 'Addresses[?AssociationId==`null`].PublicIp' --output text
echo "== NAT gateways =="
aws ec2 describe-nat-gateways --filter Name=state,Values=available --query 'NatGateways[].NatGatewayId' --output text
# crontab -e  ->  0 18 * * * /home/you/aws_tracker.sh > /home/you/tracker.log 2>&1
```

**Predict first.** What is the point of a daily tracker? <details><summary>Check your prediction</summary>It lists what is running so forgotten resources do not quietly cost money. Not run here: needs an account.</details>

**Trace it.**
1. List instances.
2. List volumes.
3. List addresses.
4. Run from cron.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws ec2 describe-___ --filters Name=status,Values=available
```
<details><summary>Check the blanks</summary><code>volumes</code></details>

### Connect kubectl to EKS
Once an EKS cluster exists (for example from the Terraform EKS module), this writes the kubeconfig entry.
```bash
aws eks update-kubeconfig --name journey-eks --region us-east-1
kubectl get nodes                      # with EKS Auto Mode this can be empty until pods are scheduled
kubectl create deployment nginx --image=nginx
kubectl get pods -w                    # first pod can take around 2 minutes while a node is created
# teardown matters: terraform destroy, EKS control plane bills about 0.10 USD per hour
```

**Predict first.** What does this command change on your machine? <details><summary>Check your prediction</summary>It writes a kubeconfig entry so kubectl can talk to the cluster. Not run here: needs an EKS cluster.</details>

**Trace it.**
1. Cluster exists.
2. Update kubeconfig.
3. Run kubectl get nodes.
4. Check context.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
aws eks update-___ --name demo
```
<details><summary>Check the blanks</summary><code>kubeconfig</code></details>

### Estimate a project bill and find the idle cost
Add up the parts of two stacks and separate what you pay even with no traffic. The rates are made-up placeholders, not AWS prices. Save it as `aws_project_cost.py`.
```python
"""Estimate the monthly bill of a project from its parts. The rates are ILLUSTRATIVE
placeholders, not real AWS prices: replace them from the AWS pricing page."""
RATES = {                      # price per month, or per unit where noted
    "small_server": 8.0,       # always-on virtual server
    "load_balancer": 16.0,     # billed while it exists
    "small_database": 15.0,    # always-on managed database
    "nat_gateway": 32.0,       # billed while it exists, plus data
    "million_requests": 1.0,   # pay per use
    "gb_stored": 0.02,         # pay per use
}
ALWAYS_ON = {"small_server", "load_balancer", "small_database", "nat_gateway"}

STACKS = {
    "serverless to-do": {"million_requests": 1, "gb_stored": 1},
    "three-tier app": {"small_server": 2, "load_balancer": 1, "small_database": 1,
                       "nat_gateway": 1, "million_requests": 1, "gb_stored": 20},
}


def bill(parts):
    total = sum(RATES[name] * qty for name, qty in parts.items())
    idle = sum(RATES[name] * qty for name, qty in parts.items() if name in ALWAYS_ON)
    return round(total, 2), round(idle, 2)


for name, parts in STACKS.items():
    total, idle = bill(parts)
    print(f"{name}: about {total} a month, of which {idle} is paid even with zero traffic")
```

**Predict first.** Which stack has idle cost, and roughly how big is it compared with the other stack? <details><summary>Check your prediction</summary>The serverless to-do prints about 1.02 with 0 idle. The three-tier app prints about 80.4 with 79.0 idle, because servers, the load balancer, the database and the NAT gateway bill with no traffic. The numbers are illustrative; real prices vary by region and change, so check the pricing page. Not run against AWS: no account needed.</details>

**Trace it.**
1. `RATES` gives a placeholder monthly price per part.
2. `ALWAYS_ON` names the parts that bill even when nothing runs.
3. `bill` totals every part, then totals only the always-on parts as the idle cost.
4. The loop prints both numbers for each stack.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
idle = sum(RATES[n] * q for n, q in parts.items() if n in ___)
```
<details><summary>Check the blanks</summary><code>ALWAYS_ON</code></details>

### Lint an IAM policy for wildcards (secure storage project)
A tiny checker flags `*` actions and `*` resources, the two most common signs of an over-wide policy. Save it as `policy_lint.py`.
```python
import json

BAD = json.loads("""{"Statement": [{"Effect": "Allow", "Action": "s3:*", "Resource": "*"}]}""")
GOOD = json.loads("""{"Statement": [
  {"Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject"],
   "Resource": "arn:aws:s3:::my-docs/uploads/*"},
  {"Effect": "Allow", "Action": "kms:Decrypt",
   "Resource": "arn:aws:kms:eu-west-1:111122223333:key/example-key-id"}]}""")


def lint(policy):
    findings = []
    for i, st in enumerate(policy["Statement"], 1):
        if st["Effect"] != "Allow":
            continue
        actions = st["Action"] if isinstance(st["Action"], list) else [st["Action"]]
        if any(a == "*" or a.endswith(":*") for a in actions):
            findings.append(f"statement {i}: wildcard action {actions}")
        if st["Resource"] == "*":
            findings.append(f"statement {i}: resource is *")
    return findings


for label, policy in (("bad", BAD), ("good", GOOD)):
    found = lint(policy)
    print(label, "->", "clean" if not found else "; ".join(found))
```

**Predict first.** What does the bad policy report, and why is the good one clean? <details><summary>Check your prediction</summary>The bad policy reports a wildcard action (`s3:*`) and a `*` resource. The good policy lists two exact S3 actions on one prefix and one KMS action on one key ARN, so it is clean. Not run against AWS: it only reads JSON.</details>

**Trace it.**
1. Both policies are loaded from JSON text.
2. `lint` skips Deny statements and turns a single action into a list.
3. It flags any action that is `*` or ends in `:*`.
4. It flags a resource of `*`.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if any(a == "*" or a.endswith(___) for a in actions):
```
<details><summary>Check the blanks</summary><code>:*</code></details>

## Try it
### Lab 1: Safe account, MFA, budget and CLI
Goal: a locked-down account and a working CLI with an alarm on spending, before you build anything.
1. Create the account (a small card verification charge is normal) and enable MFA on the root user.
2. In the console create an admin identity for daily use (IAM Identity Center user, or an IAM user in an `admins` group for a personal lab) and enable MFA on it. Sign out of root.
3. Install AWS CLI v2 and sign in (`aws configure sso` or `aws configure --profile lab`).
4. Create the monthly budget from the example with your own email, and confirm the subscription email.
5. Run `aws ec2 describe-regions --query 'Regions[].RegionName' --output text`.
**Verify:** `aws sts get-caller-identity` prints your account ID and an ARN that is **not** `:root`, and `aws budgets describe-budgets --account-id $(aws sts get-caller-identity --query Account --output text)` lists `monthly-10usd`.

### Lab 2: Static site on S3 with presigned access
Goal: host a page in a private bucket and understand why Block Public Access matters.
1. Make `site/index.html` with any text.
2. Create a bucket with a random suffix, then `aws s3 sync ./site s3://$BUCKET`.
3. Turn on versioning and edit then re-sync the file; list versions with `aws s3api list-object-versions --bucket $BUCKET`.
4. Try `curl -I https://$BUCKET.s3.amazonaws.com/index.html` and note the 403 (private is the default).
5. Generate a link with `aws s3 presign s3://$BUCKET/index.html --expires-in 120` and open it.
6. Tear down: empty the bucket (for a versioned bucket also delete old versions, or use the console Empty button) then `aws s3 rb s3://$BUCKET`.
**Verify:** the plain `curl -I` returns `HTTP/1.1 403 Forbidden` and the presigned URL returns `200` with your text; after teardown `aws s3 ls | grep $BUCKET` prints nothing.

### Lab 3: Harden and reach an EC2 server
Goal: run a web container on EC2 with SSH limited to your IP and an instance role, then connect without SSH.
1. Use the CLI examples to create the VPC, subnet, internet gateway, route and security group (SSH from your /32, HTTP from anywhere).
2. Create the EC2 role and instance profile with `AmazonSSMManagedInstanceCore`.
3. Launch the Ubuntu t3.micro with user data and `--iam-instance-profile`.
4. Wait for 2/2 status checks, SSH in, and run `docker run -d -p 80:80 nginx`.
5. Open `http://<public-ip>` in a browser. If it times out, check the security group port 80, and that you used http not https.
6. Close port 22 in the security group, then connect with `aws ssm start-session --target <instance-id>`.
7. Terminate the instance, then delete the SG, route table, IGW, subnet and VPC (in that order).
**Verify:** `curl -s http://<public-ip> | grep -i "Welcome to nginx"` prints the title line; with port 22 closed `ssh -o ConnectTimeout=5 -i lab-key.pem ubuntu@<ip>` times out while `aws ssm start-session` still gives a shell.

### Lab 4: The running project, Terraform plus keyless CI to AWS
Goal: take one small app (your Dockerised app from the Docker and Jenkins lessons) from Git push to a running AWS server with no stored AWS keys.
1. In a new repo add your app, its `Dockerfile`, and a `terraform/` folder with the VPC, SG, EC2 and ECR resources from this lesson (add `aws_ecr_repository` and an instance profile with ECR read and SSM). Move state to S3 once it works.
2. Run `terraform plan` and `terraform apply` locally, and record the `public_ip` output.
3. In the console create the GitHub OIDC identity provider and an `gha-deploy` role trusted only for `repo:<you>/<repo>:ref:refs/heads/main`, allowing ECR push and `ssm:SendCommand` on your tagged instance.
4. Add the workflow from this lesson (build, scan with Trivy, push to ECR, then SSM `send-command` to run the new tag).
5. Push a one-line change to the app and watch the Actions run.
6. Add a CloudWatch CPU alarm to an SNS email, and add a Checkov scan step for `terraform/`.
7. Take a screenshot of the running app and the green pipeline, then `terraform destroy`.
**Verify:** `curl -s http://$(terraform output -raw public_ip)` returns the new version text after the push; `aws ecr list-images --repository-name myapp` shows a tag equal to the commit SHA; the repository has no `AWS_ACCESS_KEY_ID` secret; after destroy `aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query 'Reservations'` returns `[]`.

## Common mistakes
- **App runs on the server but the browser times out** — the security group has no inbound rule for the app port (22 is open by default, 3000 or 8080 is not) → add a rule for that port, ideally limited by source, and confirm the app listens on `0.0.0.0` not `127.0.0.1`.
- **`Permission denied (publickey)`** — wrong user or missing key → use `ubuntu` on Ubuntu and `ec2-user` on Amazon Linux, and pass `-i key.pem`.
- **`UNPROTECTED PRIVATE KEY FILE`** — the .pem is readable by others → `chmod 400 key.pem` (600 also works).
- **SSH worked yesterday, fails today** — the public IP changed after stop/start, or your home IP changed and the `/32` rule is stale → check the new IP, update the SG source, or use SSM Session Manager and an Elastic IP.
- **Browser shows an error on the public IP** — the browser forced https while the server only listens on 80 → type `http://` explicitly or add TLS on a load balancer with an ACM certificate.
- **`Unable to locate credentials`** — no default profile, expired SSO session, or wrong `AWS_PROFILE` → run `aws sso login`, `aws configure`, or pass `--profile`; verify with `aws sts get-caller-identity`.
- **Resources "disappeared"** — you are looking at a different region in the console or CLI → switch region or set `--region`.
- **S3 `BucketAlreadyExists`** — bucket names are unique across all AWS accounts → add a random suffix.
- **`docker ps` permission denied right after `usermod -aG docker`** — the shell still has old groups → log out and in again.
- **`terraform apply` shows no changes after adding a provisioner** — provisioners are not tracked in state, and a user data edit may not rebuild the box the way you expect → use `terraform apply -replace=aws_instance.web` to force a rebuild.
- **Terraform prompts for a variable in CI and hangs** — a new variable has no default → give a default, a `terraform.tfvars` entry, or `-var`, plus `-input=false` in pipelines.
- **Surprise bill after a lab** — NAT gateway, load balancer, EKS control plane, RDS, Elastic IP or EBS volume was left running → run the tracker script, set a budget alert, tag resources, and always `terraform destroy` at the end.
- **`The security token included in the request is invalid`** — mixed up credentials or an expired session token → unset stale `AWS_*` environment variables and log in again.
- **OIDC role assumption fails in GitHub Actions** — missing `id-token: write` permission or the trust policy `sub` does not match the repo and branch → add the permission and fix the condition.
- **Cannot delete a VPC** — dependencies remain (instances, ENIs, NAT gateways, endpoints, security groups) → delete in reverse order of creation.

## Security notes
- Enable MFA on the root user, create no root access keys, and use root only for the few tasks that need it.
- Give humans IAM Identity Center or role access with short-lived credentials; if an IAM user must have a key, rotate it and delete it when the demo is over. Never commit `~/.aws/credentials`, `.env`, `.pem` files or `terraform.tfstate`, which can contain secrets.
- Apply least privilege: no `AdministratorAccess` or `"Action": "*"` for apps or CI. Scope resources by ARN, add conditions, and use IAM Access Analyzer and the policy simulator.
- Use roles with instance profiles on EC2 instead of keys on disk. Require IMDSv2 (`HttpTokens=required`) on every instance, because it blocks the common SSRF theft of instance credentials.
- Pin GitHub OIDC trust policies to a specific repository and branch (the `sub` claim), and give the CI role only the actions the pipeline needs.
- Never open SSH (22) or RDP to `0.0.0.0/0`; allow your /32, use a bastion with MFA, or use SSM Session Manager with no inbound ports. Put databases in private subnets with no public IP, reachable only from the app security group.
- Keep S3 Block Public Access on at account level, enable versioning on important buckets, and serve websites through CloudFront with Origin Access Control.
- Encrypt at rest and in transit: EBS and S3 encryption with KMS, RDS encryption, TLS with ACM certificates. Store secrets in Secrets Manager or SSM SecureString, and fetch them at runtime.
- Turn on CloudTrail in all regions to an S3 bucket, plus Config rules (unencrypted volumes, public buckets, open security groups) and GuardDuty for threat detection. CloudTrail answers who did it; CloudWatch answers how the system is behaving.
- Scan before you deploy: Checkov or tfsec on Terraform, Trivy on images (ECR `scanOnPush` as a second check), Gitleaks for secrets in Git. If a key was ever committed, rotate it at once; deleting the commit is not enough.
- Treat Kubernetes Secrets as only base64 encoded; use an external secrets manager, private EKS API endpoints, NetworkPolicies and non-root containers.
- Remember the shared responsibility model: AWS patches the hypervisor, you patch your OS and fix your IAM.

## Interview questions
**Q:** What is the shared responsibility model?
**A:** AWS is responsible for security of the cloud (facilities, hardware, hypervisor); you are responsible for security in the cloud (OS patching, IAM, security groups, data encryption). The split moves toward AWS as the service becomes more managed, for example RDS or S3 versus raw EC2.

**Q:** Region vs Availability Zone vs edge location?
**A:** A region is a geographic area with several AZs; an AZ is one or more isolated data centres inside a region; edge locations are CDN and DNS points of presence used by CloudFront and Route 53. Deploy across at least two AZs for availability.

**Q:** Security group vs network ACL?
**A:** A security group is stateful, attached to the instance interface, allow rules only. A network ACL is stateless, attached to the subnet, supports allow and deny with numbered rules. Use SGs by default and NACLs as an extra layer.

**Q:** What makes a subnet public?
**A:** A route in its route table sending `0.0.0.0/0` to an internet gateway (and instances with public IPs). A private subnet has no such route; outbound access, if needed, goes through a NAT gateway.

**Q:** IAM user vs role?
**A:** A user has long-term credentials and represents a person or app; a role has no permanent credentials and is assumed temporarily through STS. Prefer roles for services, CI and cross-account access.

**Q:** An app on EC2 needs to read from S3. How do you give access safely?
**A:** Create an IAM role with a least-privilege policy for that bucket and attach it to the instance through an instance profile. The SDK picks up temporary credentials automatically, so no keys are stored.

**Q:** The app runs on EC2 but the browser times out. What do you check?
**A:** The security group inbound rule for the port, then whether the app binds to 0.0.0.0, the NACL, route table and internet gateway for that subnet, and the instance public IP. Test locally with `curl localhost:PORT` on the box first.

**Q:** Stop vs terminate an instance?
**A:** Stop halts compute charges and keeps the EBS data, so you can start it again (public IP changes, EBS still billed). Terminate deletes the instance and, by default, its root volume.

**Q:** How do you let GitHub Actions deploy to AWS without storing keys?
**A:** Create an IAM OIDC identity provider for GitHub and a role whose trust policy matches your repo and branch, then use `aws-actions/configure-aws-credentials` with `id-token: write`. The job gets short-lived credentials from STS.

**Q:** CloudWatch vs CloudTrail vs Config?
**A:** CloudWatch collects metrics, logs and alarms about running systems. CloudTrail records API calls for audit. Config tracks resource configuration changes and compliance with rules.

**Q:** EC2 vs Lambda vs Fargate?
**A:** EC2 is persistent servers you manage; Lambda runs short event-driven functions with a 15-minute limit and no servers; Fargate runs containers with no servers and no hard duration limit. Pick by workload length, control needed and cost shape.

**Q:** ECS vs EKS?
**A:** ECS is AWS's own simpler orchestrator; EKS is managed Kubernetes with a portable API and a bigger ecosystem but more to learn. If you already run Kubernetes or need multi-cloud, choose EKS.

**Q:** CloudFormation vs Terraform vs CDK?
**A:** CloudFormation is AWS-native declarative templates; CDK generates CloudFormation from real code; Terraform is cloud-neutral with a state file. Choose native tools for an AWS-only shop and Terraform for multi-cloud or mixed tooling.

**Q:** Why keep Terraform state in S3?
**A:** It gives shared access, versioning, encryption and locking so two engineers do not apply at once, and keeps state (which can hold secrets) off laptops. Use `use_lockfile` on Terraform 1.10 or newer, or a DynamoDB lock table on older versions.

**Q:** Scenario: your AWS bill doubled this month. How do you investigate?
**A:** Open Cost Explorer grouped by service, region and tag to find the jump, then list the culprit resources (NAT gateways, idle instances, unattached volumes, data transfer). Fix and tag them, add budgets and alerts, and automate cleanup.

**Q:** Scenario: how do you reach a server that has no public IP?
**A:** Use SSM Session Manager (no open port, IAM-controlled), or a bastion host in a public subnet, or a VPN or Direct Connect into the VPC. SSM is preferred because there is no inbound port or shared key to manage.

**Q:** How do you make an application highly available on AWS?
**A:** Run instances in an Auto Scaling group across at least two AZs behind an Application Load Balancer with health checks, and use a Multi-AZ database. Remove single points of failure and test failover.

## Quiz
### Which action best protects the AWS root user?
- [ ] Create access keys and store them in a password manager
- [x] Enable MFA, create no access keys, and use an IAM identity for daily work
- [ ] Share the credentials with the whole team for emergencies
- [ ] Rename the root email to something secret

> Root can do anything including closing the account, so it gets MFA and no keys, and daily work uses lesser identities.

### What makes a subnet public?
- [ ] It has a name containing the word public
- [ ] It is in the first Availability Zone
- [x] Its route table sends 0.0.0.0/0 to an internet gateway
- [ ] Its security group allows port 80

> Public versus private is decided by the route to an internet gateway, not by names or security groups.

### A security group rule needs "only the app servers may reach the database on 5432". The best source is:
- [ ] 0.0.0.0/0
- [ ] The IP address of one app server
- [x] The app tier's security group
- [ ] The database's own public IP

> Referencing a security group keeps working as instances are replaced and avoids hard-coded IPs.

### Your app runs on EC2 and listens on port 3000, but the browser times out. Most likely cause?
- [ ] The AMI is too old
- [ ] The EBS volume is full
- [x] The security group has no inbound rule for port 3000
- [ ] The instance is in the wrong region

> A listening app is unreachable until the security group allows the port from the client's source.

### Which gives GitHub Actions AWS access without storing a long-lived key?
- [ ] Put the access key in a repository variable
- [ ] Commit an encrypted key file
- [x] An IAM OIDC provider and a role it can assume, used with configure-aws-credentials
- [ ] Use the root user's console password

> OIDC federation lets the job exchange a GitHub token for short-lived STS credentials, so nothing permanent is stored.

### Which service records who made which AWS API call?
- [ ] CloudWatch
- [x] CloudTrail
- [ ] AWS Config
- [ ] Route 53

> CloudTrail is the API audit log; CloudWatch monitors metrics and logs, and Config tracks configuration state.

### In IAM, an explicit Deny and an Allow both match a request. What happens?
- [ ] Allow wins because it is more specific
- [ ] The most recently created policy wins
- [x] The request is denied
- [ ] AWS asks the account owner

> Everything is denied by default and an explicit Deny overrides any Allow.

### You stop an EC2 instance overnight. What do you still pay for?
- [ ] Nothing at all
- [ ] The full instance price
- [x] The attached EBS storage (and any associated Elastic IP)
- [ ] Only data transfer

> Stopping ends compute charges, but disks and Elastic IPs still bill; terminating removes the instance.

### Which choice is cheapest and simplest for a static website with no server?
- [ ] A large EC2 instance with Apache
- [x] An S3 bucket, ideally behind CloudFront
- [ ] An EKS cluster with Ingress
- [ ] An RDS instance

> S3 hosts static files with no servers to patch, and CloudFront adds HTTPS and caching.

### Why is IMDSv2 (HttpTokens=required) recommended on EC2?
- [ ] It makes instances boot faster
- [ ] It removes the need for security groups
- [x] It requires a session token, which blocks simple SSRF theft of instance role credentials
- [ ] It encrypts the root volume

> IMDSv2 needs a PUT-obtained token, so a basic request-forgery bug cannot read the role credentials.

### What is the main reason to avoid leaving a NAT gateway running after a lab?
- [ ] It deletes your routes
- [x] It is billed hourly plus per GB processed
- [ ] It opens port 22 to the internet
- [ ] It disables the internet gateway

> NAT gateways are a frequent surprise cost because they bill every hour they exist.

### Recall (Networking Essentials): what does a /32 mean in CIDR?
- [ ] A whole region
- [ ] A subnet of 256
- [ ] Any address
- [x] Exactly one IP address
> A /32 has no host bits, so it names one address.

### Recall (Container Security): why prefer short-lived credentials?
- [ ] They are faster
- [ ] They cost less
- [x] A leaked one stops working soon
- [ ] They need no MFA
> Expiry limits the damage of a leak.

### Recall (CI/CD): what does OIDC give a pipeline?
- [ ] Faster builds
- [ ] More runners
- [ ] Free storage
- [x] Short-lived cloud credentials with no stored key
> The job exchanges a signed token for temporary access.

### A function writes thumbnails into the same S3 prefix that triggers it. What happens?
- [ ] Nothing, S3 ignores its own writes
- [x] It triggers itself repeatedly, a loop that can run up the bill
- [ ] The bucket becomes read only
- [ ] The function loses its role
> Output written under the trigger prefix creates new events. Use a separate prefix or bucket.

### Your new AWS account sends contact-form email through SES, but only some messages arrive. Most likely cause?
- [x] SES is in the sandbox and only sends to verified addresses
- [ ] Lambda cannot call SES
- [ ] API Gateway blocks email
- [ ] CloudFront caches the email
> New SES accounts start in a sandbox until you request production access.

### Which pair of numbers should you write down before a multi-region disaster recovery drill?
- [ ] CPU and memory
- [x] Recovery point objective and recovery time objective
- [ ] Region count and zone count
- [ ] Bandwidth and latency
> RPO is how much data you can lose; RTO is how long recovery may take.

### For S3 cross-region replication, what must be enabled on the buckets?
- [ ] Public access
- [x] Versioning
- [ ] Static website hosting
- [ ] Transfer acceleration
> Replication requires versioning on the source and destination buckets.

## Cheat sheet
| Command / term | What it does |
|---|---|
| `aws sts get-caller-identity` | Shows which account and identity your CLI is using |
| `aws configure sso` / `aws sso login` | Sets up and refreshes short-lived SSO credentials |
| `aws configure --profile NAME` | Stores a named key profile in `~/.aws` |
| `--query` / `--output table` | JMESPath filter and readable output for any CLI call |
| `aws ec2 run-instances` | Launches EC2 instances from an AMI |
| `aws ec2 stop-instances` / `terminate-instances` | Pause compute vs delete permanently |
| `aws ssm start-session --target ID` | Shell on an instance with no SSH port or key |
| `aws ssm get-parameter --name PATH` | Reads a parameter, including public AMI ID paths |
| `aws s3 sync DIR s3://B` | Makes a bucket match a local folder |
| `aws s3 presign` | Creates a temporary private download link |
| `aws ecr get-login-password` | Gives the token for `docker login` to ECR |
| `aws eks update-kubeconfig` | Writes kubeconfig for an EKS cluster |
| `aws cloudformation deploy` | Creates or updates a stack from a template |
| `aws cloudwatch put-metric-alarm` | Creates an alarm that can notify via SNS |
| Region / AZ | Geographic area / isolated data centres inside it |
| VPC / subnet / CIDR | Private network / slice in one AZ / address range such as 10.0.0.0/16 |
| Internet gateway | Gives a VPC a route to the internet |
| NAT gateway | Outbound-only internet for private subnets (billed hourly) |
| Security group | Stateful allow-only firewall on the instance interface |
| Network ACL | Stateless allow/deny rules on a subnet |
| IAM user / group / role / policy | Identity / set of users / assumable identity / JSON permissions |
| Instance profile | Container that attaches an IAM role to EC2 |
| STS AssumeRole | Returns temporary credentials for a role |
| OIDC federation | Lets external systems like GitHub get STS credentials with no stored key |
| AMI | Image used to boot an instance |
| EBS / EFS / S3 | Block disk / shared file system / object storage |
| User data | Script that runs once at first boot |
| ECR / ECS / Fargate / EKS | Registry / AWS orchestrator / serverless containers / managed Kubernetes |
| CloudWatch / CloudTrail / Config | Metrics and logs / API audit log / config compliance |
| KMS / Secrets Manager / SSM Parameter Store | Encryption keys / rotating secrets / config and secure strings |
| `terraform init/plan/apply/destroy` | Download providers / preview / create / remove infrastructure |
| Budget | Spend alert that emails you before the bill surprises you |

## Go deeper
- Effective DevOps with AWS (Nathaniel Felsen) — one app taken through EC2, CloudFormation, CodeDeploy, ECS, autoscaling and CloudWatch.
- Securing DevOps: Security in the Cloud (Julien Vehent) — security groups per tier, bastions, least-privilege databases, secrets and a hardened AWS pipeline.
- Abhishek Veeramalla, DevOps Zero to Hero (Days 4, 5, 7, 12, 13) — launching and connecting to EC2, the AWS CLI, a resource tracker script, and the list of DevOps-relevant AWS services.
- Abhishek Veeramalla, DevSecOps Zero to Hero (Terraform, EKS Auto Mode, Checkov, Trivy, Argo CD) — Terraform on AWS and securing the pipeline.
- AWS Certified Cloud Practitioner and Developer Associate course notes — regions and AZs, VPC, IAM, STS, KMS, SQS and DynamoDB reference.
- AWS CDK crash course and the Terraform AWS dev-environment project — IaC on AWS in code and in HCL.
- AWS documentation: https://docs.aws.amazon.com/
- AWS CLI reference: https://docs.aws.amazon.com/cli/
- Terraform AWS provider docs: https://registry.terraform.io/providers/hashicorp/aws/latest/docs
- AWS Well-Architected Framework: https://aws.amazon.com/architecture/well-architected/
