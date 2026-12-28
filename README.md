# Digital Study Hub

**Learn DevOps, DevSecOps and AI-native security the W3Schools way: short pages, animated diagrams, a task at the end of every page.**

Free, open source, no sign-up, no tracking. Your progress is saved in your own browser.

**Live site:** https://thesavvybyjude.github.io/devops-study-hub/

| Light | Dark |
|---|---|
| ![Home, light](docs/home.jpg) | ![Home, dark](docs/home-dark.jpg) |

| Animated lesson | Exercise on every page |
|---|---|
| ![Animated diagram](docs/lesson-motion.jpg) | ![Exercise](docs/exercise.jpg) |

| Exams and certificates | Share your progress | On your phone |
|---|---|---|
| ![Exams](docs/exams.jpg) | ![Share](docs/share.jpg) | ![Mobile](docs/mobile.jpg) |

## Pick a path

The home page opens on a path chooser. Every path has modules, tasks (an exercise on every page), labs, sandbox simulators, module exams and certificates, and shares one progress tracker in your browser.

| Path | Modules | Certificates |
|---|---|---|
| **DevOps Engineer** | Linux, networking, Git, Docker, CI/CD, cloud, infrastructure as code, Kubernetes, operations, secure delivery, platform engineering, AI for DevOps | Foundations; CI/CD, Cloud and Kubernetes |
| **Network Engineer** | Network+ aligned: devices and Ethernet, switching and VLANs, subnetting, DHCP and NAT, routing and WAN, TCP, services, monitoring, security, then automation and cloud networks | Module exams only (no certificate of its own yet) |
| **DevSecOps Engineer** | Security core, pipeline security, platform security, incidents and the capstone | Foundations; DevSecOps |
| **AI Engineer** | Maths and Python, machine learning, LLMs, RAG, agents, evaluation, production AI | AI Foundations; Applied AI |
| **Individual tracks** | System design, backend engineering, spec-driven development, AI-native security, containers and Kubernetes, cloud and IaC, SRE, projects and career | Engineering Design (now includes backend engineering); AI-Native Security; module exams |
| **The Ultimate Path** | All 76 modules in 13 phases | All eight, ending with the AI-Native DevSecOps Engineer capstone |

Paths are defined in `content/paths.json`. `tools/build.py` checks that every module and certificate named there exists and that the ultimate path contains each module exactly once. Certificates are self-assessed completion records, not accredited qualifications.

## What you get

- **76 modules** from Linux and Git through Docker, CI/CD, cloud, Kubernetes, observability, a full DevSecOps track and AI-native security, plus bonus engineering modules: system design, spec-driven development, containers from scratch, Kubernetes by hand, a Terraform and Ansible cluster, network troubleshooting, a six-module Network Engineering group (Network+ aligned), a monitoring deep dive, an on-call shift with a final practical, career and interviews, ten pet projects, and an AI Engineering group (maths and Python through machine learning, LLMs, RAG, agents, serving, MLOps, AI security, shipped projects and agent evaluation)
- **1012 short pages**, one idea each, in the W3Schools style
- **CLEAR lessons**: every module has prerequisites and outcomes, three stacked explanation levels on each concept (plain words, standard, under the hood), Predict before you run, Trace and rebuild steps on the examples, and Recall questions in the quiz. See [docs/LESSON-STANDARD.md](docs/LESSON-STANDARD.md). Predictions for examples that cannot run in a sandbox are labelled `Not run here`.
- **Study aids on every concept page**: an at-a-glance box (summary, reading time, 2-4 objectives), a *Check your understanding* question with a reason for every option, key terms linked to a site-wide [glossary](learn/glossary/) of 982 terms, and Previous/Next links showing each page's title and minutes. The content lives in `content/mlcc/<module>.json` and `content/glossary.json`, and `tools/build.py` rejects a page whose question has no single correct option or whose reasons are filler. See [docs/LESSON-STANDARD.md](docs/LESSON-STANDARD.md)
- **Exams and certificates**: a timed exam for every module and eight certificate exams (DevOps Foundations, CI/CD Cloud and Kubernetes, DevSecOps, AI-Native Security, Engineering Design, AI Engineering Foundations, Applied AI Engineering, and the AI-Native DevSecOps Engineer capstone), drawn from a bank of 1574 questions. Every module also has an 8-question placement check that suggests where to start. Results, a weak-module report and downloadable certificates all stay in your browser. Certificates are self-assessed completion records, not accredited credentials.
- **Light and dark themes** in the colours of the DevSecOps infinity loop (navy, teal, bright blue), responsive from phone to desktop, with large tap targets and WCAG A/AA accessibility checked in CI
- **Sandbox simulators** that run in the page with nothing to install: a toy Linux shell, Docker, Kubernetes with kubectl and Helm, a network with hidden faults to diagnose, Git with merge conflicts and a CI pipeline, a Kanban flow lab, an editor-keys drill, a spaced-repetition review queue and built-in docs. They are simplified on purpose and are not real machines
- **Real machines, for free**: a Real machines tab in the Sandbox, and matching drills on eleven module Labs pages, that open free sandboxes on other sites (OverTheWire Bandit, SadServers, Killercoda, iximiuz Labs, AWS Cloud Quest). The list is in `content/realboxes.json`
- **Twelve agentic AI projects** in the Real-World AI Projects module, each with build steps, a way to prove it works and the common traps; eleven come with a small program that runs offline without a model
- **Readable without JavaScript**: every module and page is also pre-rendered as plain HTML under [`learn/`](learn/) with a sitemap, canonical URLs, structured data, `robots.txt` and `llms.txt`, so search engines and AI assistants can read and cite the lessons. The interactive site links to and from them
- **Animated diagrams** that show how things flow (a request through Kubernetes, a pipeline gate failing a build)
- **A fill-in-the-blank exercise on every page**, checked instantly
- **Labs with a Verify step** so you know it worked, plus a quiz, interview questions and a cheat sheet per module
- **A toolbox installer** (`setup/`) that installs the free tools you need, including a Python environment with NumPy, pandas and scikit-learn for the maths, ML and NLP modules, and a verify script that checks them
- **A local monitoring playground** (Prometheus, Grafana) in `setup/playground/`
- **A video script for every module and every lesson** (76 covers, 1012 lessons): a hook, one question held open to the end, and a pointer to the exercise below. No characters, just a board drawn while the voice explains. See [docs/VIDEO-SCRIPTS.md](docs/VIDEO-SCRIPTS.md). The videos for the first 12 modules are made (161 so far); a lesson page shows its video as soon as its YouTube ID is in `content/videos.json`
- **An hour-by-hour curriculum for every path** (`#plan`): modules, lessons, labs and exams in one-hour blocks, with your own weekly hours and start date. Print it or download it as a spreadsheet
- **A demo CV at the end of every path** (`#cv`): one page, editable in the browser, with blanks for your own numbers and links to the labs that give you the proof
- **Made for paper too**: diagrams print as numbered pictures with every step written out, answers go to the end, and pages are numbered
- **Print a lesson, a module or the whole book**: a print button on every lesson and module, and a picker that builds one document with a cover and contents
- **Works offline** once opened (installable as an app), and loads fast: home page about 190 KB, diagrams load only when a page needs them
- **Feedback on every lesson**: 👍/👎, report a problem, suggest an improvement, flag wrong content, or edit the lesson on GitHub. Anything that breaks is captured and can be reported in one click. See [docs/FEEDBACK_SETUP.md](docs/FEEDBACK_SETUP.md)
- **Free AI engineering resource map**: twelve topics, a link for each resource and a build to do alongside. See [docs/AI-ENGINEERING-RESOURCES.md](docs/AI-ENGINEERING-RESOURCES.md)
- **Progress that survives a cleared browser**: no accounts, so everything lives in your browser; the Share page has a **Keep your progress safe** card that saves it to one JSON file and restores it on any device
- **Share your progress**: a daily tracker with streaks, post drafts for X and LinkedIn, and a checker that flags AI-sounding filler and leaked secrets before you post

## Adding a track (Markdown first)

Every lesson is a plain `.md` file in `content/lessons/`, so the course reads fine on GitHub without the site. To add a track such as Oracle Cloud, drop new numbered `.md` files there with the frontmatter and section layout of an existing lesson, then run `python3 tools/build.py`. The site, exercises, quiz data, search index and pre-rendered pages are generated from those files.

## The curriculum

| Group | Modules |
|---|---|
| Start here | DevOps Introduction & Culture, Roadmap & Career Path |
| Foundations | Linux for DevOps, Networking Essentials, Shell Scripting & Automation, Git & GitHub, Network Troubleshooting (ARP, DHCP and the path of a URL) |
| Network Engineering | Devices, Cabling and Ethernet; Switching, VLANs and Wireless; Subnetting, IPv6, DHCP and NAT; Routing, Delay and WAN; Error Detection, Flow Control, Media Access and TCP; Services, Monitoring, Virtual Networks, Security and Operations |
| Containers | Docker & Compose, Container Security, Containers from Scratch (namespaces, cgroups, layers) |
| CI/CD | CI/CD & GitHub Actions, Jenkins, GitLab CI & Other Pipelines, Release Strategies & GitOps |
| Cloud & IaC | AWS for DevOps, Azure, GCP & Serverless, Terraform & Infrastructure as Code, Ansible & Configuration Management, Project: A Cluster with Terraform and Ansible |
| Kubernetes | Kubernetes, Kubernetes Security, Kubernetes by Hand (kubeadm, etcd, upgrades) |
| Operate | Monitoring, Logging & Observability, SRE, Incidents & Troubleshooting, Monitoring Deep Dive (PromQL, Alertmanager, LogQL, traces), On-Call Shift and Final Practical |
| Scale | Enterprise DevOps, ITIL & Metrics, Microservices, APIs & Edge |
| DevSecOps Track | DevSecOps Pipeline, Security Foundations (Security+), Threat Modeling & Security Requirements, Secure Coding, SAST & SCA, Secrets Management & Zero Trust, Software Supply Chain Security, DAST & API Security, IaC Security & Policy as Code, Runtime Security, Detection & SOC, Incident Response & Compliance as Code, "Capstone: Secure Pipeline to Kubernetes" |
| AI-Native | AI, MLOps & AIOps, LLM & AI Application Security, The AI-Native DevSecOps Engineer |
| Practice | Projects & Capstones, Interview Prep, Career: Interviews, CV and the Job Hunt, Ten Pet Projects on Real Machines |
| Bonus Engineering | System Design (project: Savvy Links; patterns, distributed systems, messaging, latency budgets, bulkheads, feed, chat, video, delivery, file sync, payments ledger and search case studies, disaster recovery, AI system design), Spec-Driven Development with AI Agents |
| AI Engineering | Roadmap from math to shipped projects (maths, Python, data, ML, deep learning, NLP, LLMs, generative AI, RAG, agents, frameworks, vector databases, backends, MLOps, infrastructure, security, projects, agent evaluation) |

## Run it locally

```bash
git clone https://github.com/thesavvybyjude/devops-study-hub.git
cd devops-study-hub
python3 -m http.server 8000
```
Open http://localhost:8000. It must be served; opening `index.html` as a file will not work.

Install the tools used in the labs:
```bash
bash setup/install-devops-toolbox.sh --help
bash setup/verify-toolbox.sh
```

## Be honest about what this is

- It is a **study hub compiled with AI** from books and YouTube course transcripts, then rewritten as original lessons. It is not a replacement for official docs.
- **The commands have not all been run.** Tool versions, flags and action pins change. Where a lesson is unsure it says "check the docs". If something is wrong, please open an issue.
- Some source videos had no captions, so they could not be read. The DevSecOps track was built from the course syllabus, the other notes and general knowledge, not from those videos.
- Security content is **defensive only**. Scan only what you own.

## Publishing (automated)

Push to `main` and GitHub Actions does the rest: rebuilds the data, checks every code block in the lessons, runs an accessibility check in light and dark, opens every route in a headless browser, runs an end-to-end test of the exam and certificate flow, drives every sandbox simulator, validates the 1574-question bank, rebuilds the static pages and fails on any difference or broken link, then deploys to GitHub Pages. A health check then opens a sample of live pages every 6 hours and raises an issue if the site breaks. A pull request runs the same checks without deploying.

```bash
tools/publish.sh "what changed"     # build data + static pages, check, commit, push in one command
python3 tools/build.py && python3 tools/prerender.py   # needs: pip install pyyaml markdown==3.11
```
One-time setup: in the repo go to Settings → Pages → Source: GitHub Actions.

## Contribute

Fixes to lessons are the most useful thing you can send. See [CONTRIBUTING.md](CONTRIBUTING.md). If this helps you, a star helps other learners find it.

## Licence

Code: MIT. Course content: CC BY 4.0. See [LICENSE](LICENSE).
