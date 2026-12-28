# The 2027 DevOps skills check

> **Freshness check, 28 December 2026.** GitHub Actions, Node, Go, Nginx and Alpine images, Kubernetes, Terraform provider versions and the Cosign and Gitleaks commands in the lessons were brought up to date. Run `python3 tools/check_versions.py` to see which actions have fallen behind.

Checked on 28 December 2026 against a popular public "DevOps Roadmap 2027" checklist (shared by @devops_nk) of 12 areas. Every topic on it has a home in the hub. **Added** means a new lesson was written for it on that day, **updated** means an existing lesson was corrected, and **had** means it was already covered.

| Topic | Where to learn it | Status |
|---|---|---|
| **Foundations** | | |
| Linux & troubleshooting | [Linux for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/linux/), [Troubleshooting method](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/troubleshooting-method.html), [Network Troubleshooting: ARP, DHCP and the Path of a URL](https://thesavvybyjude.github.io/devops-study-hub/learn/network-troubleshooting/) | had |
| Networking (DNS, TCP, TLS) | [Networking Essentials](https://thesavvybyjude.github.io/devops-study-hub/learn/networking/), [Network Troubleshooting: ARP, DHCP and the Path of a URL](https://thesavvybyjude.github.io/devops-study-hub/learn/network-troubleshooting/), [Error Detection, Flow Control, Media Access and TCP](https://thesavvybyjude.github.io/devops-study-hub/learn/reliable-delivery-tcp/) | had |
| Git & version control | [Git & GitHub](https://thesavvybyjude.github.io/devops-study-hub/learn/git/) | had |
| Python & Bash scripting | [Shell Scripting & Automation](https://thesavvybyjude.github.io/devops-study-hub/learn/scripting/), [Python for ops scripts](https://thesavvybyjude.github.io/devops-study-hub/learn/scripting/python-for-ops-scripts.html) | added |
| YAML / JSON basics | [YAML and JSON](https://thesavvybyjude.github.io/devops-study-hub/learn/scripting/yaml-and-json.html), [curl and jq](https://thesavvybyjude.github.io/devops-study-hub/learn/scripting/curl-and-jq.html) | added |
| **CI/CD** | | |
| GitHub Actions / GitLab CI | [CI/CD & GitHub Actions](https://thesavvybyjude.github.io/devops-study-hub/learn/cicd/), [GitLab CI & Other Pipelines](https://thesavvybyjude.github.io/devops-study-hub/learn/gitlab/) | had |
| Jenkins | [Jenkins](https://thesavvybyjude.github.io/devops-study-hub/learn/jenkins/) | had |
| Pipeline design | [Pipeline design](https://thesavvybyjude.github.io/devops-study-hub/learn/cicd/pipeline-design.html) | added |
| Artifact management | [Artifact repositories: Nexus and Artifactory](https://thesavvybyjude.github.io/devops-study-hub/learn/gitlab/artifact-repositories-nexus-and-artifactory.html) | had |
| Canary & blue-green deployments | [Release Strategies & GitOps](https://thesavvybyjude.github.io/devops-study-hub/learn/releases-gitops/) | had |
| **Containers** | | |
| Docker basics | [Docker & Compose](https://thesavvybyjude.github.io/devops-study-hub/learn/docker/) | had |
| Dockerfile best practices | [Docker & Compose](https://thesavvybyjude.github.io/devops-study-hub/learn/docker/), [Container Security](https://thesavvybyjude.github.io/devops-study-hub/learn/container-security/) | had |
| Multi-stage builds | [Docker & Compose](https://thesavvybyjude.github.io/devops-study-hub/learn/docker/), [Container Security](https://thesavvybyjude.github.io/devops-study-hub/learn/container-security/) | had |
| Docker networking & volumes | [Docker & Compose](https://thesavvybyjude.github.io/devops-study-hub/learn/docker/), [Networking Essentials](https://thesavvybyjude.github.io/devops-study-hub/learn/networking/) | had |
| Image scanning | [Container Security](https://thesavvybyjude.github.io/devops-study-hub/learn/container-security/), [Software Supply Chain Security](https://thesavvybyjude.github.io/devops-study-hub/learn/supply-chain/) | had |
| **Kubernetes** | | |
| Pods & Deployments | [Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/) | had |
| Services, Ingress & Gateway API | [Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/), [Microservices, APIs & Edge](https://thesavvybyjude.github.io/devops-study-hub/learn/architecture/) | updated |
| ConfigMaps & Secrets | [Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/), [Secrets Management & Zero Trust](https://thesavvybyjude.github.io/devops-study-hub/learn/secrets-mgmt/) | had |
| Autoscaling (HPA, KEDA, Karpenter) | [Autoscaling](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/autoscaling.html), [KEDA](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/keda.html), [Karpenter and node autoscaling](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/karpenter-and-node-autoscaling.html) | added |
| Helm | [Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/), [Kubernetes by Hand: kubeadm, etcd and Upgrades](https://thesavvybyjude.github.io/devops-study-hub/learn/k8s-by-hand/) | had |
| Troubleshooting Kubernetes | [Failure signatures](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/failure-signatures.html), [Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/kubernetes/), [Kubernetes by Hand: kubeadm, etcd and Upgrades](https://thesavvybyjude.github.io/devops-study-hub/learn/k8s-by-hand/) | had |
| **Cloud (AWS, Azure, GCP)** | | |
| Compute (EC2, VM) | [AWS for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/aws/), [Azure, GCP & Serverless](https://thesavvybyjude.github.io/devops-study-hub/learn/cloud-other/) | had |
| Networking (VPC, subnets, load balancers) | [AWS for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/aws/), [Cloud load balancers](https://thesavvybyjude.github.io/devops-study-hub/learn/cloud-other/cloud-load-balancers.html) | added |
| Storage (S3, Blob) | [AWS for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/aws/), [Service mapping](https://thesavvybyjude.github.io/devops-study-hub/learn/cloud-other/service-mapping.html) | had |
| IAM & workload identity | [AWS for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/aws/), [Azure, GCP & Serverless](https://thesavvybyjude.github.io/devops-study-hub/learn/cloud-other/), [Kubernetes Security](https://thesavvybyjude.github.io/devops-study-hub/learn/k8s-security/) | had |
| Managed Kubernetes (EKS, AKS, GKE) | [EKS, AKS and GKE](https://thesavvybyjude.github.io/devops-study-hub/learn/cloud-other/eks-aks-and-gke.html) | added |
| **Infrastructure as code** | | |
| Terraform / OpenTofu | [Terraform & Infrastructure as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/terraform/) | had |
| Modules & variables | [Terraform & Infrastructure as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/terraform/) | had |
| Remote state & locking | [Terraform & Infrastructure as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/terraform/) | had |
| Drift detection | [Terraform & Infrastructure as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/terraform/), [IaC Security & Policy as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/policy-as-code/) | had |
| Ansible basics | [Ansible & Configuration Management](https://thesavvybyjude.github.io/devops-study-hub/learn/ansible/) | had |
| **Observability** | | |
| Prometheus & Grafana | [Monitoring, Logging & Observability](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/), [Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces](https://thesavvybyjude.github.io/devops-study-hub/learn/monitoring-deep/) | had |
| OpenTelemetry | [Tracing and OTel](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/tracing-and-otel.html), [OpenTelemetry Collector](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/opentelemetry-collector.html) | added |
| Logs, metrics & traces | [Monitoring, Logging & Observability](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/), [Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces](https://thesavvybyjude.github.io/devops-study-hub/learn/monitoring-deep/) | had |
| SLIs, SLOs, error budgets | [Monitoring, Logging & Observability](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/), [SRE, Incidents & Troubleshooting](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/) | had |
| Alerting without noise | [Monitoring, Logging & Observability](https://thesavvybyjude.github.io/devops-study-hub/learn/observability/), [Monitoring Deep Dive: PromQL, Alertmanager, LogQL and Traces](https://thesavvybyjude.github.io/devops-study-hub/learn/monitoring-deep/) | had |
| **DevSecOps** | | |
| Secrets management | [Secrets Management & Zero Trust](https://thesavvybyjude.github.io/devops-study-hub/learn/secrets-mgmt/) | had |
| Security scanning in CI/CD | [DevSecOps Pipeline](https://thesavvybyjude.github.io/devops-study-hub/learn/devsecops/), [Secure Coding, SAST & SCA](https://thesavvybyjude.github.io/devops-study-hub/learn/secure-code/), [DAST & API Security](https://thesavvybyjude.github.io/devops-study-hub/learn/dast/) | had |
| Policy as code (OPA, Kyverno) | [IaC Security & Policy as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/policy-as-code/) | had |
| Supply chain security (SBOM) | [Software Supply Chain Security](https://thesavvybyjude.github.io/devops-study-hub/learn/supply-chain/) | had |
| Least privilege access | [AWS for DevOps](https://thesavvybyjude.github.io/devops-study-hub/learn/aws/), [Kubernetes Security](https://thesavvybyjude.github.io/devops-study-hub/learn/k8s-security/), [Security Foundations (Security+)](https://thesavvybyjude.github.io/devops-study-hub/learn/security-foundations/) | had |
| **Platform engineering** | | |
| GitOps (Argo CD, Flux) | [Release Strategies & GitOps](https://thesavvybyjude.github.io/devops-study-hub/learn/releases-gitops/), [Project: A Cluster with Terraform and Ansible](https://thesavvybyjude.github.io/devops-study-hub/learn/iac-cluster/) | had |
| Internal developer platforms | [Enterprise DevOps, ITIL & Metrics](https://thesavvybyjude.github.io/devops-study-hub/learn/enterprise/) | had |
| Backstage | [A service catalogue with Backstage](https://thesavvybyjude.github.io/devops-study-hub/learn/enterprise/a-service-catalogue-with-backstage.html) | had |
| Golden paths & self-service | [Enterprise DevOps, ITIL & Metrics](https://thesavvybyjude.github.io/devops-study-hub/learn/enterprise/) | had |
| FinOps & cost optimization | [FinOps and cloud cost](https://thesavvybyjude.github.io/devops-study-hub/learn/enterprise/finops-and-cloud-cost.html) | added |
| **AI for DevOps** | | |
| AI coding tools | [AI coding tools](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-devops/ai-coding-tools.html) | added |
| MCP & AI agents | [AI, MLOps & AIOps](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-devops/), [AI Agents: Tools, Loops, Memory, MCP, Guardrails and Evaluation](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-agents/) | had |
| Running LLMs on Kubernetes | [Running LLMs on Kubernetes](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-devops/running-llms-on-kubernetes.html), [AI Infrastructure: GPUs, Serving, Batching, Quantization, Distributed Training and Cost](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-infrastructure/) | added |
| GPU scheduling basics | [GPU scheduling basics](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-devops/gpu-scheduling-basics.html) | added |
| Agent security & guardrails | [Guardrails](https://thesavvybyjude.github.io/devops-study-hub/learn/ai-devops/guardrails.html), [LLM & AI Application Security](https://thesavvybyjude.github.io/devops-study-hub/learn/llm-security/) | had |
| **Production readiness** | | |
| Incident management | [SRE, Incidents & Troubleshooting](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/), [On-Call Shift and Final Practical](https://thesavvybyjude.github.io/devops-study-hub/learn/oncall-final/), [Incident Response & Compliance as Code](https://thesavvybyjude.github.io/devops-study-hub/learn/incident-compliance/) | had |
| Root cause analysis | [Postmortems](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/postmortems.html), [On-Call Shift and Final Practical](https://thesavvybyjude.github.io/devops-study-hub/learn/oncall-final/) | had |
| High availability & DR | [High availability](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/high-availability.html), [Disaster recovery](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/disaster-recovery.html) | added |
| Scaling strategies | [Scaling strategies](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/scaling-strategies.html) | added |
| Reliability engineering | [SRE, Incidents & Troubleshooting](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/) | had |
| **Interview preparation** | | |
| Real-world scenarios | [Interview Prep](https://thesavvybyjude.github.io/devops-study-hub/learn/interview/), [On-Call Shift and Final Practical](https://thesavvybyjude.github.io/devops-study-hub/learn/oncall-final/) | had |
| System design for DevOps | [Interview Prep](https://thesavvybyjude.github.io/devops-study-hub/learn/interview/), [System Design, Project by Project](https://thesavvybyjude.github.io/devops-study-hub/learn/system-design/) | had |
| Troubleshooting questions | [Interview Prep](https://thesavvybyjude.github.io/devops-study-hub/learn/interview/), [SRE, Incidents & Troubleshooting](https://thesavvybyjude.github.io/devops-study-hub/learn/sre/) | had |
| Resume projects | [Projects & Capstones](https://thesavvybyjude.github.io/devops-study-hub/learn/projects/), [Ten Pet Projects on Real Machines](https://thesavvybyjude.github.io/devops-study-hub/learn/pet-projects/), [Career: Interviews, CV and the Job Hunt](https://thesavvybyjude.github.io/devops-study-hub/learn/career/) | had |
| Mock interviews | [Mock interviews](https://thesavvybyjude.github.io/devops-study-hub/learn/interview/mock-interviews.html) | added |
