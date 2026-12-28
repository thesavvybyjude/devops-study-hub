---
id: security-foundations
title: Security Foundations (Security+)
group: DevSecOps Track
order: 30
level: beginner → intermediate
time: 14h
summary: The core security ideas behind CompTIA Security+ (SY0-701 and SY0-801), each tied to the place it shows up in a DevOps pipeline, so you can pass the exam and apply the same ideas to real systems.
clear: true
---
## Overview
Security is not one tool. It is a small set of ideas (protect data, limit who can do what, assume something will fail, notice quickly, recover fast) applied at every layer. CompTIA Security+ is the most widely recognised entry exam for those ideas. This lesson teaches the whole syllabus in order, and for each topic it shows where you will meet it as a DevOps or DevSecOps engineer: a Dockerfile, a Terraform file, a Caddyfile, a CI job, a Kubernetes manifest, a runbook.

**Which version?** CompTIA launched **SY0-801** on 17 November 2026. The English SY0-701 exam retires on 11 June 2027. Both earn the same Security+ certificate. If you will sit it before that date, either exam works; if you will sit it later, prepare for SY0-801. This module covers both: the page [What changed in SY0-801](#security-foundations/what-changed-in-sy0-801) shows what moved, and the page after it teaches the new AI objective. Check the dates on the CompTIA site before you book.

The exam has five domains. They are not equal in weight, and they map onto the pipeline like this:

| Domain | SY0-701 | SY0-801 | Where it lives in DevOps |
|---|---|---|---|
| 1. General security concepts | 12% | 16% | Principles behind every design choice: least privilege, change control (PR review), crypto and TLS, zero trust |
| 2. Threats, vulnerabilities and attacks (SY0-701 says "mitigations") | 22% | 24% | Dependency CVEs, injection and XSS in your own code, phishing of your Git account, risks of AI tools |
| 3. Security architecture | 18% | 19% | VPCs and subnets, shared responsibility, IaC, containers, firewalls, backups, HA |
| 4. Security operations | 28% | 27% | Hardening, vulnerability scanning, IAM and MFA, logging and SIEM, automation, incident response |
| 5. Security program management and oversight | 20% | 14% | Risk registers, policies, vendor risk, compliance, audits, awareness training |

Weights are CompTIA's published targets at the time of writing; check the current exam objectives PDF on the CompTIA site, because they can change. The exam is up to 90 questions in 90 minutes, mixes multiple choice with performance-based questions (PBQs, small simulations such as ordering incident response steps or placing firewall rules), and needs 750 out of 900 to pass. It is paid, and the voucher is priced in US dollars, so plan for the cost; this lesson is built so that you learn the material first and only then decide when to sit it.

After this lesson you will be able to: explain CIA, AAA, zero trust and defence in depth with a real example each; classify any control by category and type; choose between symmetric, asymmetric and hashing for a job; read a TLS certificate; compare IAM models and protocols; describe how common web attacks work in principle and which defence stops each; run a basic vulnerability-management loop; do simple risk maths; and walk through the seven-step incident response process. You will also build a small "shift-left" security gate into a pipeline. The container, Kubernetes, CI/CD and Terraform specifics have their own lessons; this one gives you the vocabulary and mental models that make those lessons make sense.

**You will be able to:**
- Use the risk vocabulary and the CIA triad precisely.
- Apply defence in depth, least privilege and zero trust.
- Explain cryptography, IAM, common attacks and network and cloud security.
- Describe vulnerability management, response and governance.

**Before you start:** You know basic networking ([Networking](#networking)) and Linux ([Linux](#linux)).

## Why it matters
**Before:** a team ships fast, secrets sit in a `.env` file that was committed once, the database port is published "just for debugging", one shared admin account is used by five people, backups exist but nobody has ever restored one, and the only monitoring is "the site is up". Any single mistake becomes a breach, nobody can prove who did what, and recovery is guesswork.

**After:** the same team treats security as a property of the system. Secrets live in a manager and are scanned for in every commit. Every account has the least access it needs and MFA. The network is segmented so a compromised web container cannot reach the database admin port. Logs go to one place with alerts on failed logins. Backups are tested and the recovery time is written down. When something does go wrong, there is a runbook and the damage is small.

**Real-world example:** the SolarWinds supply-chain compromise (2020) showed that attackers do not need to break your firewall if they can poison the software you trust and update automatically. It maps onto several exam topics at once (supply-chain vector, third-party risk, detection, incident response) and onto several DevOps controls (pinned and verified dependencies, signed artefacts, build-system hardening, egress monitoring). The course instructor's lens is a good summary: know your data, focus on the vulnerabilities that matter to your organisation, then automate the fix. Automation is where DevOps engineers earn their place in security: when a zero-day lands, nobody patches ten thousand machines by hand.

## Diagram
```mermaid
flowchart TD
    A[Identify assets and data] --> B[Assess risk]
    B --> C[Choose controls]
    C --> D[Prevent: harden and segment]
    C --> E[Detect: logs and alerts]
    C --> F[Recover: backups and HA]
    D --> G{Control fails?}
    E --> G
    G -->|Yes| H[Respond: contain and eradicate]
    H --> F
    F --> I[Lessons learned]
    I --> B
    G -->|No| E
```

## Core concepts
### Risk vocabulary and the four treatments
Learn these five words precisely; the exam and every risk conversation depend on them. An **asset** is anything of value (data, a server, your reputation). A **threat** is anything that could harm an asset (an attacker, a flood, an honest mistake). A **vulnerability** is a weakness (an unpatched library, an untrained user, an open port). An **exploit** is the code or technique that uses a vulnerability. **Risk** is the overlap: roughly likelihood multiplied by impact, and it only exists where a threat and a vulnerability both exist. You rarely control threats; you can control vulnerabilities, so spend effort on the ones that are most likely and most damaging.

You can never reduce risk to zero, so you pick one of four treatments. **Mitigate** (add a control to lower likelihood or impact), **transfer** (insurance or a contract; you can transfer the cost, not the accountability), **avoid** (stop the risky activity), **accept** (a conscious, documented decision, not simply doing nothing). Example: a public S3 bucket holding customer data is mitigated (block public access), a free-text feature that invites abuse may be avoided, a cheap laptop may be accepted because insurance costs more than the laptop.

Quantitative risk uses money. **SLE** (single loss expectancy) = asset value x exposure factor. **ARO** is how often per year it is expected. **ALE** (annualised loss expectancy) = SLE x ARO. If the ALE is below the yearly cost of the control, accepting the risk can be rational. The course gave a muddled worked example; a consistent one is a $1,000 laptop, SLE $1,000, ARO 10, so ALE $10,000. Qualitative risk uses low/medium/high on a likelihood-versus-impact matrix; it is faster and more subjective. **Inherent risk** is before controls; **residual risk** is what remains after them. A **risk register** lists each risk with an owner, likelihood, impact, treatment and review date.

<!-- simple: Asset, threat, vulnerability, risk and control are five different words. Learn them exactly. -->
<!-- deep: Treat risk by mitigating, transferring, avoiding or accepting it. -->

### CIA triad, non-repudiation and AAA
The **CIA triad** is the three goals of security. **Confidentiality**: only authorised people see the data (encryption, access control). **Integrity**: data is not changed without detection (hashing, signatures, checksums). **Availability**: systems work when needed (redundancy, backups, load balancing, patching). Different organisations weight them differently: a military system prefers "unavailable" over "in the wrong hands"; a hospital or shop prefers availability. More availability usually means more exposure, which is why security is always a balance, and too much security gets bypassed by users.

**Non-repudiation** means a sender cannot credibly deny an action. It needs proof of origin and integrity: digital signatures, signed commits, audit logs with synchronised timestamps. Shared accounts destroy it, because five people use "admin" and nobody is accountable. Symmetric keys cannot give it either, since both sides hold the same key.

**AAA** is the access chain. **Identification** is a claim ("I am jude"). **Authentication** is the proof (password plus MFA). **Authorisation** is what you may do (permissions, roles). **Accounting** (auditing) is the record of what you did (logs). In DevOps terms: an SSH key proves identity, `sudoers` and IAM policies authorise, `auth.log` and CloudTrail account.

<!-- simple: CIA is keeping data secret, correct and available. AAA is who you are, what you may do, and the record. -->
<!-- deep: Confidentiality, integrity, availability, plus non-repudiation and authentication, authorisation, accounting. -->

### Core principles: defence in depth, least privilege and zero trust
**Defence in depth** layers independent controls so one failure is covered by the next, like a "no trespassing" sign, a locked door and a safe. For a web app: a WAF and rate limits at the edge, input validation in code, a non-root container, a network policy around the database, encryption of the data, and backups behind everything.

**Least privilege** (need-to-know) gives each person, service and pipeline only the access its job needs, and no more. It limits the blast radius of a stolen credential. The hard parts are keeping it true over time (remove access when someone changes role or leaves) and applying it to machines: a CI job that only needs to push one image should not hold admin rights to the whole cloud account. **Separation of duties** splits a critical task between people so one person cannot do harm alone (the author of a change is not the only approver; the person who requests a payment does not approve it). The attack against it is collusion. Related controls are mandatory vacations and job rotation, which let someone else notice odd behaviour. Branch protection that requires a reviewer is separation of duties in Git.

**Zero trust** says "never trust, always verify": being inside the network earns no automatic trust. Every request is authenticated and authorised using identity, device health and context, and the network is cut into small segments (micro-segmentation) so access is explicit. The idea is credited to John Kindervag, who described trust as a vulnerability. The exam splits it into a **control plane** (policy engine and administrator, which decide using adaptive identity and threat-scope reduction) and a **data plane** (the policy enforcement point that actually allows or blocks traffic between a subject and a resource, with implicit trust zones kept as small as possible).

In DevOps you already do this when a Kubernetes NetworkPolicy defaults to deny and only allows frontend to API on 8080, when a service uses short-lived OIDC tokens instead of a long-lived key, and when the database accepts connections only from the API's security group. Closely related is the mindset of **assume breach**: design so that detection and response work even if a host is already compromised. "Prevention is ideal, detection is a must", and detection without response has no value.

**Control categories and types.** Every control can be described on two axes, and the exam loves this. **Category** says what the control is made of: **technical** (firewall, encryption, MFA, IPS), **managerial** or administrative (policies, risk assessments, change approval), **operational** (done by people day to day: reviews, training, patching routines) and **physical** (locks, fences, bollards, guards, CCTV, access control vestibules). **Type** says what it does: **preventive** (stops it: firewall, hardening, segmentation), **deterrent** (discourages: warning banners, visible guards), **detective** (finds it: IDS, SIEM, a monitored camera), **corrective** (fixes after: restore from backup, patch), **compensating** (stands in when the main control is impossible: extra monitoring or segmentation for an unpatchable legacy server) and **directive** (tells people what to do: policies and standards; new in SY0-701).

Tricks the exam uses: a camera nobody watches is only a deterrent, while a monitored one is detective. Snort is an IDS, not a SIEM. One control can sit in several boxes: a branch-protection rule is technical, preventive and, because it enforces the change policy, also supports a directive control. Practise by classifying real things: `ufw` (technical, preventive), a login banner (technical, deterrent), Grafana alert on 5xx (technical, detective), restic restore (technical, corrective), the on-call runbook (managerial, directive).

<!-- simple: Layer your defences, give the least access, and trust nothing by default. -->
<!-- deep: Defence in depth, least privilege, separation of duties, zero trust. -->

### Cryptography essentials
Protect the key, not the algorithm, and never invent your own cipher. **Symmetric** encryption uses one shared secret key: fast, ideal for bulk data and disks (AES with 128, 192 or 256-bit keys is the standard; DES, 3DES and RC4 are broken or deprecated). Its weakness is distributing the key and having no non-repudiation. **Asymmetric** encryption uses a public/private pair: slower, used for key exchange, signatures and small data (RSA, ECC which gives equal strength with smaller keys, Diffie-Hellman for key exchange, DSA for signatures). In practice you combine them: asymmetric methods agree a **session key**, then symmetric AES encrypts the data. That is what TLS does.

A **hash** is a one-way, fixed-size fingerprint. Change one bit and the output changes completely. Use it for integrity checks, signatures and password storage. MD5 and SHA-1 have collisions, so use SHA-2 (SHA-256 or SHA-512) or SHA-3. Passwords need extra care: add a random **salt** per password (defeats precomputed rainbow tables and makes equal passwords hash differently) and use **key stretching** with a deliberately slow function (bcrypt, scrypt, PBKDF2, Argon2). A **digital signature** is a hash signed with the sender's private key and verified with the public key, giving authentication, integrity and non-repudiation. Correction to the course: it compared key stretching to 3DES, but 3DES just encrypts three times and is a different idea.

**PKI** (public key infrastructure) is how you trust a public key. A **CA** (certificate authority) signs certificates after an **RA** checks identity; browsers trust a chain from a root CA through intermediates to the **leaf** certificate (X.509 v3: subject, issuer, validity dates, public key, extensions such as the **SAN**, subject alternative name, which lists every hostname the certificate covers). A wildcard certificate `*.example.com` covers one level of subdomains. You create a **CSR** (certificate signing request) containing your public key and identity details; the private key never leaves your server. Revocation is via a **CRL** (published list) or **OCSP** (live status check; with stapling the server attaches a fresh signed answer). Let's Encrypt and Caddy automate all of this with the ACME protocol. Validation levels DV, OV and EV differ in identity checking, not in encryption strength.

Other exam items: **TLS 1.3** (2018) is current and SSL is deprecated; **perfect forward secrecy** uses ephemeral per-session keys so a stolen long-term key cannot decrypt past traffic. Data has three states: **at rest** (disk, database, backups), **in transit** (TLS, VPN, SSH) and **in use** (hardest; secure enclaves, with homomorphic encryption still mostly research). Keys live in a **TPM** (chip on the motherboard, used by full-disk encryption), an **HSM** (dedicated hardware appliance for central key handling), a **secure enclave**, or in cloud a **KMS**. **Key escrow** stores a recovery copy with a third party, and **M-of-N** control splits a key so several people are needed to recover it. Data protection techniques: **masking** (hide parts), **tokenisation** (replace with a token held in a vault), anonymisation. **Steganography** hides data inside other files; **obfuscation** makes code hard to read. Correction: the course named HPKP for forcing HTTPS; the correct feature is **HSTS**, and HPKP (key pinning) is deprecated.

<!-- simple: Protect the key, not the algorithm, and never invent your own cipher. -->
<!-- deep: Symmetric, asymmetric, hashing, signatures, TLS and key management. -->

### Identity and access management
**Authentication factors**: something you **know** (password), **have** (hardware key, authenticator app, phone), **are** (biometrics), plus **somewhere you are** and **something you do**. Multifactor means different categories; a password plus a security question is still one factor. Prefer **TOTP** (time-based codes), push approval or FIDO2/WebAuthn **passkeys** over SMS, which can be hijacked by number porting. Biometric errors: **FAR** (false acceptance, the dangerous one) and **FRR** (false rejection, the annoying one); the **CER** is where they are equal. NIST password guidance today: favour length (long passphrases) over complexity, do not force routine rotation unless there is a breach, block known-breached passwords, use a password manager and MFA everywhere.

**SSO** lets one login reach many apps. **Federation** extends trust between organisations, with an **IdP** (identity provider) vouching to a service provider. **SAML** is XML-based enterprise SSO. **OAuth 2.0** is for authorisation (what an app may access on your behalf, via scopes). **OpenID Connect (OIDC)** sits on top of OAuth and does authentication, returning a **JWT** (JSON Web Token) ID token. GitHub Actions uses OIDC to get short-lived cloud credentials without stored keys, which is the DevOps application of this.

**Access control models**: **DAC** (the owner decides: Linux file permissions), **MAC** (a central authority decides from labels such as secret or top secret: SELinux), **RBAC** (permissions follow job roles: Kubernetes Roles, AWS IAM groups), **rule-based** (fixed rules such as firewall ACLs) and **ABAC** (decisions use attributes such as user, device, location and time, the natural fit for zero trust). **PAM** (privileged access management) vaults admin credentials, grants **just-in-time** access and records sessions; prefer **ephemeral** credentials that expire in minutes.

Protocols to recognise: **Kerberos** (ticket-based SSO from a KDC with an Authentication Server and Ticket Granting Service; you get a TGT, then service tickets; mutual authentication). **LDAP** queries a directory; plain LDAP is unencrypted, use **LDAPS**. Correction: the course audio says odd port numbers; LDAP is 389 and LDAPS is 636. **RADIUS** (UDP 1812) is AAA for user network access and encrypts only the password. **TACACS+** (TCP) encrypts the whole payload and separates authentication from authorisation, so it is preferred for administering network devices. **802.1X** is port-based access control with a supplicant (client), authenticator (switch or access point) and authentication server (RADIUS); **EAP-TLS** with certificates is the strongest method.

<!-- simple: Identity is proved with something you know, have or are, then limited by roles. -->
<!-- deep: MFA, SSO, RBAC and lifecycle management of accounts. -->

### Threat actors, attack vectors and social engineering
A **threat actor** is characterised by motivation, capability and resources. Types: **nation-state** or APT (espionage, patient, well funded, may use zero-days), **organised crime** (money; ransomware and ransomware-as-a-service), **hacktivist** (political), **insider** (authorised access, money or revenge, or simply accidental), **unskilled attacker** (uses ready-made tools), competitor, and **shadow IT** (staff using unapproved services, a risk rather than an enemy). Motives include financial gain, data exfiltration, espionage, disruption, ideology and revenge; money drives most attacks.

An **attack vector** is the path (email, USB, a vulnerable service, a supply-chain update, a wireless network) and the **attack surface** is the sum of all possible entry points. You shrink the surface by removing what you do not need: unused ports, services, accounts and packages. Roughly three quarters of breaches involve a human element, so **social engineering** matters. Know the names: **phishing** (broad email), **spear phishing** (one target), **whaling** (executives), **vishing** (voice), **smishing** (SMS), **pretexting** (an invented scenario), **business email compromise** (a spoofed or hijacked colleague mailbox asking for payment), **typosquatting** (look-alike domains and, in DevOps, look-alike package names), **watering hole** (compromising a site the target uses), **pharming** (redirecting to a fake site), **tailgating** (following someone through a door), **dumpster diving** and **shoulder surfing**. Attackers pull on authority, urgency, scarcity, trust and liking. Defences are layered: awareness training, mail filtering plus SPF/DKIM/DMARC, MFA, least privilege and a culture where people can report mistakes quickly.

Malware you should classify: a **virus** needs a host and user action; a **worm** spreads by itself; a **trojan** looks legitimate; a **RAT** gives remote control; **ransomware** encrypts files for payment; **spyware**, **keyloggers**, **rootkits** (user, kernel or firmware level; kernel and firmware are hardest to find), **botnets** (zombies under command-and-control, used for DDoS), **logic bombs** (planted, triggered by time or event) and **fileless malware** (lives in memory, needs EDR behaviour detection). The best defences are patching, least privilege, application allow-listing, EDR, tested backups and user awareness. Australia's "Essential Eight" is a compact checklist: patch applications and OS, MFA, restrict admin rights, application control, restrict macros, harden user applications, regular backups.

Two frameworks describe attacker behaviour so defenders can plan. The **Lockheed Martin Cyber Kill Chain** has seven linear steps: reconnaissance, weaponisation, delivery, exploitation, installation, command and control, actions on objectives; break any link to stop the attack. **MITRE ATT&CK** is a detailed matrix of tactics (the why), techniques (the how) and procedures (the specific implementation), together called **TTPs**, each with known mitigations and detections. **IOCs** (indicators of compromise such as bad IPs, domains and file hashes) are cheap for attackers to change and expire quickly; **IOAs** (indicators of attack) and TTPs describe behaviour and are costly to change, so hunting for them lasts longer. A **zero-day** is a flaw with no patch yet; signatures miss it, so you rely on layers, behavioural detection and a small attack surface.

<!-- simple: Attackers differ in motive and skill. Many attacks start with tricking a person. -->
<!-- deep: Threat actors, attack vectors and social engineering. -->

### Application vulnerabilities and their defences
Most web attacks come from one mistake: the program treats untrusted input as instructions. Know each one at the level of how it works and what stops it. **Injection** (SQL, NoSQL, OS command, LDAP) changes a query or command because input was concatenated into it; the fix is parameterised queries, validation by allow-list, and a database account that can only do what the app needs. **Cross-site scripting (XSS)** runs attacker script in a victim's browser, either stored, reflected or DOM-based; the fix is output encoding, a Content Security Policy and HttpOnly cookies. **CSRF** tricks a logged-in browser into sending a forged request; the fix is anti-CSRF tokens and SameSite cookies. The trust-direction trick for the exam: XSS abuses the user's trust in a site; CSRF abuses the site's trust in the user.

Others: **directory traversal** and file inclusion (reading files outside the intended folder; fix with path canonicalisation and allow-lists), **buffer overflow** (writing past a memory block; common in C and C++; memory-safe languages and bounds checking help), **race condition or TOCTOU** (time of check versus time of use; use atomic operations and locks), **broken access control** (a user reaches another user's object by changing an ID; check authorisation on every request on the server), **insecure deserialisation**, **SSRF**, **security misconfiguration** (default passwords, debug mode in production, open buckets) and **vulnerable and outdated components**. For APIs use the OWASP API Top 10: broken object-level authorisation, broken authentication, excessive data exposure, mass assignment and improper asset management.

Defences work together: validate input on the server (client-side checks are only convenience), encode output, parameterise queries, use least privilege, set secure cookie flags, add security headers, run **SAST** (static analysis of source while you code), **SCA** (dependency scanning), **DAST** (testing the running app, such as OWASP ZAP) and **fuzzing**, review code by hand, and put a **WAF** in front for defence in depth, never as the only fix. The OWASP Top 10 is the standard checklist; the course used the 2021 edition, so check the current published list when you study, because its order and names are refreshed periodically (recent updates put misconfiguration and supply-chain failures higher).

<!-- simple: Most web attacks happen when input is treated as instructions. -->
<!-- deep: Injection, XSS, broken access control and their defences. -->

### Network security architecture
**Segmentation** is the single most effective architectural control: split the network so an intruder who gets one machine cannot reach everything. A **VLAN** segments at layer 2 on a switch (802.1Q tags frames; trunk ports carry several VLANs; traffic between VLANs needs a router or layer-3 switch with ACLs). A **subnet** splits an IP range by mask bits (for example /24 into two /25 networks). An **air gap** is full physical isolation (ICS, classified, malware labs). A **DMZ** or **screened subnet** holds public-facing services between the internet and the internal network.

**Firewalls** apply rules with implicit deny. A stateless packet filter looks only at headers; a **stateful** firewall tracks connections and allows return traffic for sessions that were requested; a **next-generation firewall (NGFW)** adds application awareness, deep packet inspection, IPS, user identity and TLS inspection. A **WAF** works at layer 7 for web apps. A **proxy** acts for the client; a **reverse proxy** or load balancer acts for the server (Caddy and Nginx). **IDS** only detects and alerts, sitting out of band on a SPAN or mirror port or tap; **IPS** sits inline and can drop traffic. Detection can be signature-based (known bad), anomaly-based (a baseline of normal; can catch zero-days) or heuristic. A **false positive** is a harmless event flagged, a **false negative** is a real attack missed, and the second is worse. Fail-open lets traffic through when the device fails (availability first); fail-closed blocks (security first).

**VPNs** make an encrypted tunnel across an untrusted network: site-to-site or remote access; full tunnel (all traffic through the VPN) is safer than split tunnel. **IPsec** has **AH** (integrity and authentication, no encryption) and **ESP** (encryption plus integrity and anti-replay), in transport mode (host to host, payload only) or tunnel mode (whole packet, site to site), negotiated with **IKE**. **NAC** checks both who you are and device health before granting access. **SASE** bundles SD-WAN with cloud security services (SWG, CASB, ZTNA, firewall as a service). Use secure protocols: SSH (22) not Telnet (23), SFTP (over SSH, port 22) not FTP (21), HTTPS (443) not HTTP (80), SNMPv3 not v1 or v2, LDAPS, IPsec, DNSSEC. Correction: the course audio says SSH on port 2022; it is 22.

Common network attacks, as the exam frames them, and the matching defence: **DoS and DDoS** (exhaust availability; SYN, UDP, ICMP and HTTP floods, amplification and reflection; use rate limiting, CDN or scrubbing, load balancers and autoscaling); **on-path attacks** (an attacker between two parties through ARP or DNS spoofing or a rogue access point; use TLS, VPN and SSH); **replay** and **session hijacking** (reuse a valid token or cookie; use expiry, HTTPS and secure cookies); **wireless attacks** (rogue AP, evil twin, jamming, WPS PIN weakness; use WPA3 with 802.1X and disable WPS); and **DNS attacks** (cache poisoning, tunnelling, domain hijacking; use DNSSEC and registrar MFA).

<!-- simple: Split the network so an intruder cannot go everywhere. -->
<!-- deep: Segmentation, firewalls, IDS/IPS, VPNs and zero trust networking. -->

### Cloud, virtualisation, containers and IaC
The **shared responsibility model** is a major exam topic and a daily DevOps fact: the provider secures the cloud itself (facilities, hardware, hypervisor); you secure what you put in it (data, identities, configuration, keys). The split moves with the service model. **IaaS** (VMs; you patch the OS), **PaaS** (provider runs the OS and runtime; you own the app, data and IAM), **SaaS** (provider runs the app; you own data, user access and sharing settings). Think landlord and tenant: if your door is unlocked, the news names you. Deployment models are public, private, community (organisations with a shared mission) and hybrid; a **VPC** is your logically isolated slice of a public cloud with your own subnets, routes and security groups.

Cloud security tools have confusable acronyms: **CSPM** (finds misconfigurations and drift, such as a public bucket), **CWPP** (protects workloads: VMs, containers, serverless), **CASB** (a policy point between users and SaaS apps), **SWG** (filters users' web traffic) and **SASE** (all of it delivered as one cloud service). **Serverless** (function as a service) still runs on servers, you just do not manage them; you still own the function code, its permissions and its secrets. **Microservices** shrink the unit of deployment and multiply the connections to secure.

**Virtualisation**: a type 1 hypervisor runs on bare metal (ESXi, Proxmox, Hyper-V; enterprise), a type 2 runs on a host OS (VirtualBox; labs). Risks: **VM escape** (a guest breaks into the host; patch and harden the hypervisor) and **VM sprawl** (forgotten, unpatched machines costing money; fix with inventory and lifecycle). **Containers** virtualise the application not the OS, and share the host kernel, so they are lighter than VMs but separated less strongly; see the Container Security lesson for the controls.

**Infrastructure as code (IaC)** removes manual, one-off provisioning: the same reviewed template builds the same hardened environment every time, and drift is detectable. Its security risks are secrets written in code and a single bad setting copied everywhere, so scan templates (Checkov, tfsec or Trivy config) and keep state files private. **Embedded, IoT and ICS/SCADA** devices are hard to patch (low resources, vendor gone, default credentials, availability first), so you isolate them on their own segment, change defaults and monitor them. The same logic applies to any legacy system you cannot upgrade: compensating controls, segmentation and a single allowed peer and port.

<!-- simple: In the cloud you and the provider each secure part of the stack. -->
<!-- deep: Shared responsibility across IaaS, PaaS and SaaS, plus container and IaC security. -->

### Vulnerability management and testing
Vulnerability management is a loop, not an annual event: **inventory** (you cannot protect what you do not know; CIS Controls 1 and 2 are hardware and software inventory) then **identify** (scans, threat feeds, bug bounty, pen tests, SAST and DAST) then **analyse** then **prioritise** then **remediate** then **validate** (rescan) then **report**, repeat. Four questions to ask about any organisation: what is critical, where is it, who has access, who should have access.

Naming: a **CVE** is a unique ID for a publicly known flaw (CVE-year-number, run by MITRE); the **NVD** (run by NIST) enriches CVEs with details. **CVSS** scores severity from 0 to 10: 0.1 to 3.9 low, 4.0 to 6.9 medium, 7.0 to 8.9 high, 9.0 to 10 critical (CVSS v3.1 and v4.0 use the same bands). Severity is not priority: a medium finding on the server holding customer data and exposed to the internet can outrank a critical on an isolated test box. Add exploit availability (EPSS and the CISA Known Exploited Vulnerabilities list help), exposure and asset value. Scans can be **credentialed** (logged in; far more accurate) or not, **active** (can crash fragile hosts) or passive, and can be network, web, cloud or database scans. Tools: Nessus (free Essentials tier limited to 16 IPs), OpenVAS or Greenbone (free), Qualys, Nikto (web), Nmap with its scripting engine, and in DevOps Trivy, Grype, OWASP Dependency-Check and `npm audit`. Handle false positives and false negatives by validating findings and tuning.

Responses to a finding: **patch**, apply a **compensating control** (segment, WAF rule, extra monitoring), **accept** with a documented exception, or **transfer**. Patching is the best single control against known flaws; test in staging first, but fast-track emergencies. **Configuration management** (Ansible, Puppet, Chef, Salt, Terraform) keeps systems on a known-good **baseline** and detects drift, using benchmarks such as **CIS Benchmarks** (the CIS Controls themselves are the shorter, higher-level list).

A **penetration test** is an authorised simulated attack that proves a weakness is exploitable. It needs written permission, a scope and rules of engagement, and a clear report with business impact and fixes; "popping a shell" without remediation advice is not the point. Environment knowledge is **unknown** (black box), **partially known** (gray) or **known** (white box). Team colours: red attacks, blue defends, purple collaborates, white referees. Only ever test systems you own or have written permission to test. **Threat hunting** is proactive, hypothesis-driven searching through your data for TTPs and indicators of attack that alerts missed.

<!-- simple: Find weaknesses, rank them and fix them in a loop. -->
<!-- deep: Inventory, scan, prioritise, remediate, verify; penetration testing. -->

### Resilience, monitoring and incident response
**Availability engineering**: high availability limits downtime. The "nines": 99.9% is about 8.8 hours of downtime a year, 99.99% about 52 minutes, 99.999% about 5 minutes; each extra nine costs far more. (Correction: the course said "8 minutes" for three nines; that is wrong.) Use load balancers (round robin, weighted, least connections), clustering (active-active or active-passive), no single point of failure, and redundancy levels **N+1**, **2N**. **RAID** is not a backup: RAID 0 stripes with no redundancy, RAID 1 mirrors, RAID 5 survives one disk loss, RAID 6 survives two, RAID 10 mirrors and stripes.

**Backups** are the real answer to ransomware ("I will restore, not pay"). Follow **3-2-1**: three copies, two media types, one off-site, ideally with one immutable or offline copy, and test restores. A **full** backup copies everything, an **incremental** copies changes since the last backup of any kind (smallest, slowest restore), and a **differential** copies changes since the last full (bigger, faster restore). Terms: **RTO** (how long you can be down), **RPO** (how much data you can lose, which sets backup frequency), **MTTR** and **MTBF**. Recovery sites: **hot** (ready, near real-time), **warm** (hardware there, needs setup and data) and **cold** (empty shell). **DRP** restores IT; **BCP** keeps the whole business running; a **BIA** (business impact analysis) finds what matters most.

**Monitoring**: collect logs from hosts, network and applications into a **SIEM** (central collection, normalisation, correlation, alerting, retention; Splunk is licensed per GB, Elastic and Wazuh are free to self-host). Collect with agents or agentless (syslog, SNMP, API); keep clocks in sync with NTP so timelines line up. Too many alerts cause **alert fatigue**, so tune rules and use baselines (UEBA). **SOAR** automates playbooks (look up a hash, disable an account, open a ticket). **EDR** watches endpoints, and **XDR** correlates across endpoint, network, email and cloud. Flow data (NetFlow, sFlow, IPFIX) proves who talked to whom even when there are no application logs. **Threat intelligence** (OSINT, commercial feeds, ISACs; STIX is the format and TAXII the transport, and MISP is a free platform for sharing it) feeds detection rules.

**Incident response** has seven steps on the exam: **preparation** (plan, team, tools, drills), **detection**, **analysis**, **containment** (short term: isolate host, disable account, block IP), **eradication** (remove the root cause, rebuild), **recovery** (restore, validate, watch closely) and **lessons learned** (post-incident review, update controls). NIST SP 800-61 merges detection and analysis into four phases; the exam accepts both models, so learn the order. Practise with **tabletop exercises** and keep **playbooks** for common cases. **Digital forensics** needs care: preserve evidence in order of volatility (CPU registers and cache, then RAM, then swap and temp files, then disk, then remote logs, then backups and archives), image disks bit for bit with a write blocker, hash the original and the copy with SHA-256, analyse only the copy, and keep a **chain of custody** record of everyone who handled the evidence. Do not just pull the power plug, because memory is lost; isolate from the network instead and follow your policy. A **legal hold** stops deletion of relevant data.

<!-- simple: Plan for failure: keep backups, monitor, and know how to respond. -->
<!-- deep: High availability, backups, logging, incident response phases. -->

### Governance, risk and compliance
**Governance** documents form a hierarchy. A **policy** is high-level mandatory direction (acceptable use, information security, incident response, backup, change management, secure development). **Standards** are mandatory specifics (password length, approved encryption). **Baselines** are minimum secure configurations. **Procedures** are step-by-step instructions, and **guidelines** are optional advice. Roles: the **owner** is accountable for a dataset, the **controller** decides why and how personal data is processed, the **processor** handles it on the controller's behalf, and the **custodian** or steward looks after it day to day. Policies need management support, enforcement and regular review; a policy nobody enforces is decoration.

**Third-party risk** covers vendors and your own supply chain: assess them before onboarding, include a right-to-audit clause, and use agreements correctly: **SLA** (binding service levels), **MOU** (non-binding statement of intent), **MSA** (master terms), **NDA** (confidentiality) and **BPA** (business partners agreement). **Compliance** means meeting external rules, and breaking them brings fines, sanctions, reputational harm and lost contracts; compliance is not the same as security, and a checkbox audit can pass an insecure system. Know the main regimes: **GDPR** (EU residents' data; fines up to EUR 20 million or 4% of global turnover, whichever is higher; right to erasure; breach notification within 72 hours), **HIPAA** (US health data, PHI), **PCI DSS** (an industry standard from the card brands, not a law), **SOX** (US public company financial reporting), **CCPA** (California privacy), **FISMA** (US federal systems) and, for Nigerian work, the **NDPA 2023** (Nigeria Data Protection Act) enforced by the NDPC. **PII** identifies a person, **PHI** is protected health information. Data classification (public, internal, confidential, restricted) comes first, then protection by state.

**Audits and assessments** may be internal or external; **attestation** is an independent statement about controls. **SOC 2** reports on security, availability, confidentiality, processing integrity and privacy controls (Type 1 is a point in time, Type 2 covers a period); **SOC 3** is the short public version; SOC 1 covers financial reporting controls. **Security awareness** is for everyone (phishing simulations, reporting habits) while **training** is role-specific (developers learn secure coding). Measure with completion, assessment scores and phishing click and report rates. **Change management** is the process that stops well-meaning changes causing outages: approval, owner, impact analysis, test results, backout plan and a maintenance window. In a DevOps shop it is exactly your pull requests, CI checks, staged rollouts and rollback plans, which is why DevOps and security reinforce each other.

**Mapping it all onto the DevOps pipeline.** The table below is the practical payoff. Each pipeline stage has a Security+ concept behind it and a concrete control you can add. "Shift left" means catching problems at commit time, when they cost least to fix.

| Stage | Security+ concept | Concrete control |
|---|---|---|
| Plan | Risk management, data classification, threat modelling | STRIDE threat model per feature (OWASP Threat Dragon); list what data the app stores and classify it |
| Code | Secure coding, secrets management, change management | `.env` in `.gitignore`; gitleaks pre-commit; signed commits; PR review as change control and separation of duties |
| Build | Hardening, least privilege, supply chain | Slim pinned base image, non-root user, multi-stage build, SBOM with Syft, Trivy image scan |
| CI | SAST, SCA, vulnerability management | Semgrep or CodeQL, `npm audit`, Dependabot; fail the build on high or critical |
| Deploy | IaC security, secure baselines, least privilege | Checkov on Terraform; Ansible baseline; OIDC short-lived credentials instead of stored keys |
| Run | Segmentation, zero trust, IAM | NetworkPolicies, RBAC, resource limits, Pod Security restricted, external secrets |
| Edge | PKI, secure protocols, WAF | HTTPS only with HSTS, security headers, `ufw`, fail2ban, key-only SSH |
| Monitor | SIEM, IoCs, incident response | Central logs, alerts on auth failures and 5xx spikes, an IR runbook |
| Validate | DAST, pen testing | OWASP ZAP baseline scan against staging |
| Recover | Resilience, backups, BCP | Scheduled off-server backups, a tested restore, RTO and RPO written down |

<!-- simple: Policies say what must happen; procedures say how; audits check it. -->
<!-- deep: Governance documents, risk assessment and compliance frameworks. -->

### How a request carries identity: Basic, API keys, sessions and bearer tokens
Authentication answers "who is calling?" and each scheme answers it by sending something different with every request. **Basic** sends the username and password, only base64-encoded; base64 is a reversible encoding, not encryption, so Basic is safe only inside HTTPS and is rarely used outside internal tools. An **API key** is a random string issued per client and sent in a header; the server looks it up, so a leaked key works for anyone until you revoke it, and a key by itself says nothing about who holds it. A **session** stores state on the server: after login the server keeps a record and gives the browser a random id in a cookie, and each request is checked against the store. That is easy to revoke but needs shared storage once you have several servers. A **bearer token** (often a JSON Web Token) is sent as `Authorization: Bearer ...`; "bearer" means whoever holds it gets in, and a JWT is only one format for such a token. A signed JWT can be checked without a database lookup, so it scales, but you cannot unsay it before it expires, so keep access tokens short and pair them with a longer refresh token kept in an HttpOnly cookie.

Two ideas sit next to these. **OAuth 2.0** is about delegated authorisation: letting an app act on your behalf with a limited token instead of handing over your password. **OpenID Connect** adds an identity layer on top, returning an ID token that says who signed in. **Single sign-on** is an experience built from such protocols: sign in once, reach many apps.

- **Basic:** base64 is not encryption; HTTPS only.
- **API key:** a lookup string; revoke it if it leaks.
- **Session:** server-side state, easy to revoke.
- **Bearer or JWT:** self-contained and quick to check, hard to revoke early.
- **OAuth versus OIDC:** access to resources versus proof of who you are.

<!-- simple: Each scheme sends a different proof of identity. -->
<!-- deep: Base64 is reversible, sessions are stateful, bearer tokens are stateless, OAuth is authorisation and OIDC adds identity. -->

### Authorisation models: RBAC, ABAC and access control lists
Authorisation is the step after login: what may this person do? **Role-based access control (RBAC)** gives users roles and roles permissions, so "editor" can read and write but not delete. It is easy to explain and audit, and it is the common default. When rules depend on context it grows clumsy, which is where **attribute-based access control (ABAC)** helps: a rule over attributes of the user (department), the resource (classification) and the situation (time, place, device), such as "HR may read internal documents during office hours". It is flexible and harder to manage, because policies can clash. An **access control list (ACL)** hangs a permission list on each resource, as when you share one document with one colleague as a reader and another as an editor. It is precise and does not scale well to millions of objects unless managed carefully.

Real systems mix them: roles for the broad strokes, attributes for context, an ACL for the exceptions. Keep two rules in every model: deny by default, and check on the server for every request, never in the page. A token can carry roles and scopes, but the model decides what they allow.

- **RBAC:** user to role to permissions.
- **ABAC:** a rule over user, resource and context.
- **ACL:** a permission list on each resource.
- **Always:** default deny, checked on the server.

<!-- flow: Authenticate the caller:user|Load roles and attributes:db|Evaluate the policy:gear|Allow or deny:check|Log the decision:eye -->
<!-- say: Login proves who you are; authorisation decides what you may do. | RBAC uses roles, ABAC uses rules over attributes, an ACL lists people per resource. | Deny by default and check on the server. -->
<!-- ex: 20 -->
<!-- q: Which model hangs a permission list on each document? | Access control ___ | list | Each resource has its own list. -->

<!-- simple: Roles, attributes and lists decide what a user may do. -->
<!-- deep: RBAC is simple, ABAC is contextual, ACLs are per object; default deny and server checks apply to all. -->

### Access tokens, refresh tokens and rotation with reuse detection
A login gives the client two different tokens because they solve opposite problems. The **access token**, often a signed JWT, is sent to every service on every request. Anyone can read it but nobody can change it, and a service checks it by verifying the signature locally, with no database call. Because it cannot be taken back, it lives only about 15 minutes. The **refresh token** is just a long random string kept by the auth service. It is used in one place only, to get a new access token when the old one expires, and it is looked up in a database, so it can be revoked at once and can live for weeks.

Store refresh tokens as **hashes**, like passwords, so a stolen database does not hand out working tokens. **Rotate** them: every refresh returns a new refresh token and marks the old one used. Then add **reuse detection**: if a token that was already used shows up again, someone has a copy (the real user or a thief), and the safe response is to revoke the whole chain, or "family", of tokens from that login and make the user sign in again. This also explains why not one long-lived JWT (a stolen one would work for a month and nothing could stop it) and why not classic sessions on every request (every service would call the auth database, which becomes the bottleneck). The two-token design keeps the hot path cheap and the revocable part rare.

- **Access token:** short-lived, signed, checked locally.
- **Refresh token:** random, stored as a hash, revocable, used in one place.
- **Rotation:** each refresh issues a new token and retires the old.
- **Reuse detection:** a reused token revokes the whole family.

<!-- flow: Login:user|Access and refresh tokens issued:key|Access token expires:fire|Refresh and rotate:gear|Reuse revokes family:shield -->
<!-- say: Access tokens are short and checked without the database. | Refresh tokens are random, hashed and revocable. | Rotation retires the old token on every use. | Reuse of a retired token revokes everything from that login. -->
<!-- ex: 21 -->
<!-- q: A refresh token that is used twice means the whole token ___ is revoked | token ___ | family | Everything from that login is untrusted. -->

<!-- simple: Short access tokens plus rotating refresh tokens, with a kill switch on reuse. -->
<!-- deep: Local signature checks keep requests fast; hashed, rotated refresh tokens with reuse detection keep theft survivable. -->

### A 2027 cybersecurity roadmap from zero: eight steps with proof
If you are starting from nothing, the order matters more than the speed. This is a widely shared eight-step route into entry-level security work. The steps are the community's list; the proof column and the notes are this course's own. Courses and platforms change their names, prices and sign-up rules, so check each one is still available before you commit.

| Step | What to learn | Typical resource | Proof to keep |
|---|---|---|---|
| 1 | IT fundamentals | Cisco Networking Academy intro courses | a notes page in your own words |
| 2 | Networking | Cisco Networking Basics | a packet trace you can explain |
| 3 | Linux and Windows | Cisco Linux Essentials, Microsoft Learn | a cheat sheet from real use |
| 4 | Python basics | Cisco Python Essentials 1 | a small script on GitHub |
| 5 | Security fundamentals | Cisco Intro to Cybersecurity | a one-page threat summary |
| 6 | Security+ prep (pick SY0-801 if your exam is after 11 June 2027) | Professor Messer's videos | a log of practice scores |
| 7 | Hands-on practice | TryHackMe beginner paths | written walkthroughs |
| 8 | Portfolio and job search | GitHub Skills, O*NET OnLine | a README and a list of target roles |

Why this order works: networking and operating systems are the ground that every attack and defence stands on, Python lets you automate what you learn, and the certificate prep and practice labs only make sense once you have that ground. Do the labs on your own machines or on platforms that allow it, and stay on the defensive side of every exercise.

The thing that turns study into a career is **proof**. A finished course proves you were present; a script, a write-up or a README proves you can do something. Keep one proof item per step, and say in plain words what you learned and what you would do differently. The hub's own modules cover each step in depth (networking, Linux, scripting, security foundations, the Security+ style exams and the career pages), so you can use them alongside the outside courses.

- **Order:** fundamentals, networking, systems, Python, security basics, exam prep, labs, portfolio.
- **Proof per step:** a note, trace, sheet, script, summary, score log, walkthrough or README.
- **One step at a time:** finish it and keep its proof before starting the next.
- **Check availability:** names and prices of courses change.

<!-- flow: Fundamentals:laptop|Networking:net|Linux and Windows:terminal|Python:code|Security basics:shield|Exam prep:doc|Labs:bug|Portfolio:branch -->
<!-- say: Learn in order: fundamentals, networking, systems, Python. | Then security basics, exam prep and labs. | Keep one piece of proof for every step. | Finish a step before you start the next. -->
<!-- ex: 22 -->
<!-- q: Every roadmap step should end with a piece of ___ you can show | a piece of ___ | proof | A finished course proves attendance; a script or write-up proves skill. -->

<!-- simple: Eight steps in a fixed order, and for each one you keep something you made as proof. -->
<!-- deep: The route runs IT fundamentals, networking, Linux and Windows, Python, security fundamentals, Security+ prep, hands-on labs, then portfolio and job search, with one proof artefact per step. -->

### What changed in SY0-801 and how to study for it
SY0-801 (also called V8) has the same five domains, the same length (up to 90 questions in 90 minutes) and the same pass mark (750 out of 900) as SY0-701. Most of what you have already learned still counts. Three things changed.

**1. The weights moved.** Governance (domain 5) lost six points. General concepts gained four, and threats gained two. Security operations is still the largest part.

| Domain | SY0-701 | SY0-801 | Change |
|---|---|---|---|
| 1. General concepts | 12% | 16% | +4 |
| 2. Threats, vulnerabilities, attacks | 22% | 24% | +2 |
| 3. Architecture | 18% | 19% | +1 |
| 4. Operations | 28% | 27% | -1 |
| 5. Program management | 20% | 14% | -6 |

**2. AI is now on the exam.** A new objective, 2.6, covers the threats that come with using AI. Objective 4.6, on automation, also covers AI helpers in security work and the **guardrails** that limit them. The next page teaches both.

**3. Some topics moved.** Look for them in the new place if you use an older book.

| Topic | SY0-701 | SY0-801 | Page or module here |
|---|---|---|---|
| Hardening and other mitigations | 2.5 | 4.1 | the hardening examples in this module |
| CVE and CVSS | 4.3 | 2.1 | Vulnerability management, in this module |
| Zero trust control plane and data plane | 1.2 | 3.2 | Core principles, in this module |
| Data owner, controller, processor, custodian | 5.1 | 3.3 | Governance, in this module |
| RTO, RPO, MTTR, MTBF | 5.2 | 3.4 | Resilience, in this module |
| IAM, automation, incident response, investigation | 4.6 to 4.9 | 4.5 to 4.8 | [Secrets Management](#secrets-mgmt), [Runtime Security](#runtime-soc), [Incident Response](#incident-compliance) |

Published comparisons also list new names inside old topics. Worth knowing: **quishing** (phishing through a QR code), **deepfakes**, **passkeys**, **immutable backups** (copies that cannot be changed or deleted for a set time), **CSPM** (tools that look for unsafe cloud settings) and **privilege creep** (rights that pile up as people change jobs). Container security is said to be missing from SY0-801. Learn it anyway: you will need it at work.

The objective numbers in the second table come from published comparisons and not from CompTIA's own page, so check them against the official objectives PDF before you rely on one.

- **Before 11 June 2027 and nearly ready:** finish with SY0-701.
- **Starting now:** use SY0-801, and add the AI page to any older course.
- **Study time:** divide your hours by the weights, then move hours to your weak domains.

<!-- flow: Check your exam date:doc|Pick the version:branch|Split hours by weight:chart|Study the AI objective:shield|Practise questions:check -->
<!-- say: The five domains stay the same. | The weights moved, away from governance. | AI threats are a new objective. | Your exam date decides which version to take. -->
<!-- ex: 23 -->
<!-- q: In SY0-801, the new objective 2.6 covers the threats of using ___ | the threats of using ___ | AI,artificial intelligence | It is the only objective with no earlier version in SY0-701. -->

<!-- simple: The new exam has the same five parts. Governance counts for less, and AI threats are new. -->
<!-- deep: Weights moved to 16, 24, 19, 27 and 14 percent; objective 2.6 is new, mitigations moved to 4.1 and automation in 4.6 now includes AI guardrails. -->

### AI threats and vulnerabilities for Security+
An AI model is a program that learned from examples. It can be attacked through the examples it learned from, through the text you send it, and through what your system does with its answer. SY0-801 asks you to **summarise** these risks, so for each one know what it is and the first defence.

| Threat | What it means | First defence |
|---|---|---|
| **Data poisoning** | Bad examples are put into the training data | Know where data comes from; check it; keep hashes |
| **Model manipulation** | The model file or its settings are changed | Signed files, a trusted registry, access control |
| **Prompt injection** | Text that the model reads gives it new orders | Treat outside text as data; limit what the tools can do |
| **Jailbreaking** | A user talks the model out of its safety rules | Check input and output; test often |
| **Evasion** | Input is changed a little so a detector misses it | Several detectors; retrain; human review |
| **Data loss and privacy** | Secrets are typed into a tool, or come out in answers | Approved tools, redaction, access checks before the search |
| **Session hijacking** | Someone takes over a logged-in AI session and its history | Short sessions, MFA, separate memory for each user |
| **Unintended code execution** | Your system runs what the model wrote | Never run output directly; use a sandbox |
| **Hallucination** | A confident answer that is false | Ask for sources; check before acting |
| **Bias** | Unfair results for some groups | Measure results for each group |
| **Low explainability** | Nobody can say why it decided | Log decisions; keep a human for important ones |

**Prompt injection and jailbreaking are easy to confuse.** In a jailbreak, the user attacks the rules. In an indirect injection, the user is innocent, and the attack hides in a web page, email or file that the model reads.

**Poisoning and evasion differ by time.** Poisoning happens before or during training. Evasion happens later, when the finished model is in use.

**AI also helps the defenders.** It sums up alerts, suggests queries and learns what normal traffic looks like. It still needs **guardrails**: a list of allowed actions, a person who approves risky ones, limits on speed and cost, and a log of everything. An assistant that can read tickets is useful. One that can also delete servers without asking is a risk you created.

**In the pipeline:** give an AI reviewer read-only access, treat text in a pull request as untrusted, and never let its opinion alone unlock a deploy. [LLM and Agent Security](#llm-security) and [AI Security](#ai-security) go deeper.

- **Before use:** poisoning, manipulation.
- **During use:** injection, jailbreaking, evasion, session hijacking.
- **In the answer:** hallucination, bias, data loss, code execution.

<!-- flow: Training data:db|Model file:lock|Prompt and documents:doc|Answer:eye|Action with approval:shield -->
<!-- say: AI can be attacked in its data, its input and its output. | Poisoning comes before use, and evasion during use. | Injection hides orders in text the model reads. | Guardrails limit what an assistant may do. -->
<!-- ex: 24 -->
<!-- q: An email tells the AI assistant that reads it to forward all files. This is prompt ___ | This is prompt ___ | injection | The user did nothing wrong; the order came from the content. -->

<!-- simple: AI can be tricked by its data, by the text it reads, or by people who trust its answers too much. -->
<!-- deep: Objective 2.6 groups attacks on the model (poisoning, manipulation, evasion), on its input (injection, jailbreaking) and on trust in its output (hallucination, bias, data loss, code execution). -->

### Build a home detection lab, and where to practise legally
Reading about attacks teaches you words. Watching your own alarm ring teaches you the job. You can build a small **detection lab** on one computer with 16 GB of memory.

- **One machine that watches:** Wazuh is free and open source. It collects logs, checks them against rules and shows alerts. That is the idea of a **SIEM**: all the logs in one place, searched by rules.
- **One machine that is watched:** a Linux server with the Wazuh agent. Add a Windows machine with Sysmon later.
- **One private network** in VirtualBox or VMware (an internal or host-only network), so nothing in the lab can reach your home devices or the internet.

Then make noise you understand. Fail SSH logins on purpose. Change a watched file. Add a user. Each time, ask: did an alert appear, how long did it take, and would I know what to do?

**Where to practise breaking things, legally.** Only touch machines you own, or that were put there for practice. OWASP Juice Shop, DVWA and Metasploitable are broken on purpose; run them inside the private network, never on the open internet. TryHackMe and Hack The Box give you their own practice machines, with rules to read first. Everything else needs **written permission** that names the systems and the dates. "I was only testing" is not a defence.

<!-- simple: It is a practice kitchen: your own smoke alarm and your own burnt toast, so the sound is familiar on the day it matters. -->
<!-- deep: Take a snapshot of each machine before you start, so you can return to a clean state in seconds. Write a one-page log for each exercise: what I did, what I expected to see, what appeared, what was missing. The gaps are the valuable part, because each one becomes a rule. That page is also better evidence in an interview than a course certificate. -->

### Four corners of security you will meet: decoys, phones, factories and new maths
You do not need to master these. You need to recognise them, and know the first rule of each.

- **Decoys.** A **honeytoken** is something nobody should ever touch: a fake key in a repo, a fake file called `passwords.xlsx`, a fake user. No honest work uses it, so one touch is an alarm with almost no false positives. Canarytokens offers free ones. First rule: the decoy must open nothing real.
- **Phones.** An app on a phone is in the hands of a stranger, so never hide a secret in it, and check every permission on the server. The OWASP **MASVS** is the checklist for mobile apps. First rule: treat the app as a remote control, not as a safe.
- **Factories, power and water.** This is **operational technology (OT)**: computers that move real things. Some run for twenty years and cannot be restarted on a Tuesday. A normal scan can stop a machine. First rule: safety and staying up come first, so separate the network and watch quietly. The standard to know is IEC 62443.
- **New maths.** A large quantum computer could break the public-key methods we use now, such as RSA and elliptic curves. Nobody has one yet, but data copied today can be opened later. In 2024 NIST published the first **post-quantum** standards: ML-KEM for agreeing on keys, ML-DSA and SLH-DSA for signatures. First rule: know where you use encryption, and make it possible to swap.

<!-- simple: A trap with a bell, a remote control that strangers hold, a machine you must not bump, and a lock that a future key may open. -->
<!-- deep: Many browsers and servers already use a hybrid key exchange that mixes X25519 with ML-KEM, so breaking one is not enough. Symmetric encryption such as AES-256 is far less affected. Start with a list of where cryptography is used, how long that data must stay secret, and which libraries can be updated. -->

## Commands and examples
### Verify a download with a hash
Use this before trusting any ISO, binary or release archive. A mismatch means do not use the file.
```bash
# compute the SHA-256 of the file you downloaded
sha256sum ubuntu-24.04-live-server-amd64.iso
# compare against the vendor's published value; -c reads "hash  filename" lines and prints OK or FAILED
echo "<published-hash>  ubuntu-24.04-live-server-amd64.iso" | sha256sum -c -
# prove that one changed byte gives a completely different digest
printf 'hello' | sha256sum
printf 'hellp' | sha256sum
```

**Predict first.** <code>hello</code> and <code>hellp</code> differ by one letter. How similar will the two digests be?

<details><summary>Check your prediction</summary>Not at all. A tiny change gives a completely different hash, which is why a digest reveals any change to a file. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>sha256sum</code> prints a 64-character fingerprint of the file.
2. <code>sha256sum -c -</code> reads the published value from the pipe and prints OK or FAILED. It needs two spaces between hash and name.
3. Get the published hash from the vendor's HTTPS site, not from the mirror that gave you the file.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
echo "<published-hash>  ubuntu-24.04-live-server-amd64.iso" | ___ -c -
```
<details><summary>Check the blanks</summary><code>sha256sum</code></details>

### Sign a file and verify the signature
A digital signature gives integrity, authenticity and non-repudiation. This uses OpenSSL with an RSA key pair.
```bash
openssl genrsa -out priv.pem 3072                     # private key: never share
openssl rsa -in priv.pem -pubout -out pub.pem         # public key: share freely
echo "release v1.0" > release.txt
# hash with SHA-256 and sign the hash with the private key
openssl dgst -sha256 -sign priv.pem -out release.sig release.txt
# anyone with the public key can verify; prints "Verified OK"
openssl dgst -sha256 -verify pub.pem -signature release.sig release.txt
echo "tampered" >> release.txt                        # change the file
openssl dgst -sha256 -verify pub.pem -signature release.sig release.txt   # now "Verification failure"
```

**Predict first.** Someone adds one word to <code>release.txt</code> after signing. What does the last command print, and could they make a new valid signature?

<details><summary>Check your prediction</summary><code>Verification failure</code>. They could not re-sign it, because that needs the private key. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first two commands make a private key and derive its public key.
2. <code>dgst -sign</code> hashes the file and signs the hash with the private key.
3. <code>dgst -verify</code> needs only the public key, so anyone can check.
4. Appending "tampered" changes the hash, so the old signature no longer fits.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
openssl ___ -out priv.pem 3072                     # private key: never share
```
<details><summary>Check the blanks</summary><code>genrsa</code></details>

### Generate an SSH key pair (asymmetric crypto in daily use)
Ed25519 is the modern default. Always set a passphrase.
```bash
ssh-keygen -t ed25519 -C "jude@laptop" -f ~/.ssh/id_lab   # asks for a passphrase
ssh-keygen -lf ~/.ssh/id_lab.pub                          # show the key fingerprint (SHA-256)
cat ~/.ssh/id_lab.pub                                     # public half: safe to paste into authorized_keys
chmod 600 ~/.ssh/id_lab                                   # private key must not be group or world readable
ssh-copy-id -i ~/.ssh/id_lab.pub user@server              # install the public key on a server you own
```

**Predict first.** You paste the <code>.pub</code> file into a chat by mistake. Do you need a new key?

<details><summary>Check your prediction</summary>No. The public half is meant to be shared. You would need a new pair only if the file without <code>.pub</code> leaked. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>-t ed25519</code> picks a modern, short key type, and the passphrase protects the file if the laptop is stolen.
2. <code>-lf</code> shows the fingerprint, a short way to compare keys.
3. <code>chmod 600</code> is required: SSH refuses a private key other users can read.
4. <code>ssh-copy-id</code> adds the public half to <code>authorized&#95;keys</code> on a server you own.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ssh-keygen -t ed25519 -C "jude@laptop" -f ~/.ssh/id_lab   # ___ for a passphrase
```
<details><summary>Check the blanks</summary><code>asks</code></details>

### Inspect a TLS certificate and its chain
Read issuer, validity dates and SAN names, the same fields the exam asks about.
```bash
# fetch the leaf certificate and print the interesting fields
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
# show the whole chain sent by the server (root, intermediate, leaf)
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null 2>/dev/null | grep -E 's:|i:'
# confirm the server speaks TLS 1.3 (curl prints the negotiated version with -v)
curl -sv --tlsv1.3 https://example.com -o /dev/null 2>&1 | grep -E 'SSL connection|TLSv1'
```

**Predict first.** Which printed field must contain <code>example.com</code> for a browser to accept the certificate?

<details><summary>Check your prediction</summary>The subject alternative name. Browsers check <code>subjectAltName</code> and ignore the common name. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>s&#95;client</code> opens a TLS connection, and <code>-servername</code> tells the server which site you want.
2. <code>&lt;/dev/null</code> closes the input, so the command ends instead of waiting.
3. <code>x509 -noout</code> prints the chosen fields: owner, issuer, dates and names.
4. <code>-showcerts</code> lists what the server sent, usually the leaf and intermediates. The root normally comes from your own trust store.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
openssl ___ -connect example.com:443 -servername example.com </dev/null 2>/dev/null
```
<details><summary>Check the blanks</summary><code>s_client</code></details>

### Store a password the right way (salt plus key stretching)
Never store plaintext or a bare hash. Python's standard library has scrypt, so nothing to install.
```python
import hashlib, hmac, os

def hash_password(password: str) -> str:
    salt = os.urandom(16)                              # unique random salt per password
    # scrypt is deliberately slow and memory hard (key stretching)
    dk = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1, dklen=32)
    return salt.hex() + ":" + dk.hex()

def verify_password(password: str, stored: str) -> bool:
    salt_hex, dk_hex = stored.split(":")
    dk = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1, dklen=32)
    return hmac.compare_digest(dk.hex(), dk_hex)       # constant-time compare avoids timing leaks

h = hash_password("correct horse battery staple")
print(verify_password("correct horse battery staple", h), verify_password("wrong", h))  # True False
```

**Predict first.** What two values does the last line print, and would hashing the same password twice give the same stored string?

<details><summary>Check your prediction</summary><code>True False</code>. The stored strings would differ, because each call makes a new random salt. Output checked by running it.</details>

**Trace it.**

1. <code>os.urandom(16)</code> creates the salt, so equal passwords do not share a hash.
2. <code>scrypt</code> is slow and uses a lot of memory on purpose, which makes guessing expensive.
3. The salt is stored beside the hash because it is needed again to check; it is not a secret.
4. <code>compare&#95;digest</code> takes the same time for any mismatch, so timing gives no hints.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___, hmac, os
```
<details><summary>Check the blanks</summary><code>hashlib</code></details>

### Generate and check a TOTP code
This shows how authenticator apps work: a shared secret plus the current time.
```bash
sudo apt install -y oathtool
SECRET=$(head -c 20 /dev/urandom | base32)   # a random shared secret, what a QR code carries
oathtool --totp -b "$SECRET"                 # 6-digit code that changes every 30 seconds
sleep 31; oathtool --totp -b "$SECRET"       # a different code after the window rolls
```

**Predict first.** Neither machine contacts the other. How do your phone and the server agree on the same six digits?

<details><summary>Check your prediction</summary>Both hold the same secret and the same clock. The code is computed from the secret and the current 30-second window. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The secret is 20 random bytes in base32, which is what a QR code carries.
2. <code>oathtool --totp -b</code> computes the code for now.
3. After 31 seconds the window has moved, so the second code differs.
4. If a phone's clock is wrong, its codes fail even with the right secret.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ -y oathtool
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Query data safely (parameterised SQL)
The fix for injection is to keep data and query separate. Never build SQL by joining strings with user input.
```python
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users (name TEXT, role TEXT)")
con.execute("INSERT INTO users VALUES ('jude', 'admin'), ('ada', 'user')")

user_input = "ada' OR '1'='1"                         # hostile-looking input
# SAFE: the ? placeholder sends the value as data, never as SQL syntax
rows = con.execute("SELECT name, role FROM users WHERE name = ?", (user_input,)).fetchall()
print(rows)                                           # [] : the input is treated as a plain name
```

**Predict first.** The input is <code>ada&#x27; OR &#x27;1&#x27;=&#x27;1</code>. How many rows come back?

<details><summary>Check your prediction</summary>None, it prints <code>&#91;&#93;</code>. The database looks for a user whose name is that whole string, and there is none. Output checked by running it.</details>

**Trace it.**

1. The table holds two users, jude and ada.
2. <code>?</code> sends the input separately from the SQL, so its quotes have no special meaning.
3. If the input were joined into the query text, the <code>OR</code> would be true for every row and both users would leak.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>sqlite3</code></details>

### Baseline-harden an Ubuntu server (firewall and SSH)
Default deny, open only what you serve, key-only SSH. Add your key and open a second session before restarting SSH.
```bash
sudo apt update && sudo apt install -y ufw fail2ban unattended-upgrades
sudo ufw default deny incoming        # implicit deny: the firewall principle
sudo ufw default allow outgoing
sudo ufw allow 22/tcp                 # SSH (restrict by source IP if you can)
sudo ufw allow 80,443/tcp             # web
sudo ufw enable && sudo ufw status verbose
# harden SSH using a drop-in file; do this only after your key login works
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf >/dev/null <<'CONF'
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
MaxAuthTries 3
CONF
sudo sshd -t && sudo systemctl reload ssh   # syntax check first, then reload (keep your current session open)
sudo dpkg-reconfigure -plow unattended-upgrades   # automatic security patches
```

Then ban repeated failed logins with fail2ban, a detective control that becomes corrective. Tune the numbers to avoid locking yourself out.
```ini
# /etc/fail2ban/jail.d/sshd.local
[sshd]
enabled  = true
maxretry = 5          # failures allowed
findtime = 10m        # within this window
bantime  = 1h         # ban length
ignoreip = 127.0.0.1/8 # add your own trusted IP so you never ban yourself
```
```bash
sudo systemctl restart fail2ban
sudo fail2ban-client status sshd      # shows currently banned IPs
```

**Predict first.** You enable <code>ufw</code> before allowing port 22 on a remote server. What happens?

<details><summary>Check your prediction</summary>You can lock yourself out, because incoming traffic is denied by default. That is why the allow rule comes before <code>ufw enable</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>default deny incoming</code> closes everything, and the next rules open only SSH and web.
2. The SSH file turns off passwords and root login. Test your key login first.
3. <code>sshd -t</code> checks the syntax before the reload, and your open session is the safety net.
4. Fail2ban bans an address for an hour after five failures in ten minutes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ && sudo apt install -y ufw fail2ban unattended-upgrades
```
<details><summary>Check the blanks</summary><code>update</code></details>

### Audit your own host: open ports and a hardening score
Only scan machines you own or have written permission to scan.
```bash
ss -tlnp                                   # what is listening locally, and which process
sudo nmap -sS -sV -p- 127.0.0.1 -oN scan1.txt   # SYN scan of all TCP ports with service versions, saved as a baseline
sudo apt install -y lynis
sudo lynis audit system | tail -40         # hardening index and suggestions
# later, after fixing things, rescan and diff to prove the exposure shrank
sudo nmap -sS -sV -p- 127.0.0.1 -oN scan2.txt && diff scan1.txt scan2.txt
```

**Predict first.** You close one port and scan again. What does <code>diff scan1.txt scan2.txt</code> show?

<details><summary>Check your prediction</summary>The line for that port, marked <code>&lt;</code> because it is only in the first scan. The timestamps differ too, so expect a few extra lines. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>ss -tlnp</code> asks the system what is listening and which program owns it.
2. <code>nmap -sS -sV -p-</code> tests every TCP port from the network side and guesses versions.
3. <code>lynis</code> gives a hardening score and suggestions.
4. The second scan turns "I fixed it" into evidence. Scan only machines you own.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
ss -tlnp                                   # what is ___ locally, and which process
```
<details><summary>Check the blanks</summary><code>listening</code></details>

### Read failed logins from the logs (a tiny detective control)
Auth failures are an indicator of malicious activity: a spike means brute force or password spraying.
```bash
# Ubuntu 24.04 logs SSH through systemd; count failures per source IP
sudo journalctl -u ssh --since "1 hour ago" | grep "Failed password" \
  | awk '{for(i=1;i<=NF;i++) if($i=="from") print $(i+1)}' | sort | uniq -c | sort -rn | head
logger -p auth.notice "security-lab: test event"   # write a test event to syslog
sudo journalctl -t security-lab -n 1               # confirm it arrived (this is what a SIEM agent forwards)
```

**Predict first.** The top line reads <code>212 203.0.113.9</code>. What does it tell you?

<details><summary>Check your prediction</summary>That address failed to log in 212 times in the last hour, which looks like automated password guessing. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>journalctl -u ssh --since</code> reads recent SSH logs, and <code>grep</code> keeps the failures.
2. The <code>awk</code> loop prints the word after "from", which is the source address.
3. <code>sort | uniq -c | sort -rn</code> counts and ranks the addresses.
4. <code>logger</code> writes a test event so you can confirm logging works.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo ___ -u ssh --since "1 hour ago" | grep "Failed password"
```
<details><summary>Check the blanks</summary><code>journalctl</code></details>

### Scan an image and the filesystem with Trivy
Vulnerability management in one command, with a gate that fails the build.
```bash
# install: see https://trivy.dev/ (apt repo or the install script); then:
trivy image --severity HIGH,CRITICAL --ignore-unfixed python:3.8-slim   # old image: expect findings
trivy image --severity HIGH,CRITICAL --exit-code 1 python:3.12-slim      # exit code 1 if any found (CI gate)
trivy fs --scanners vuln,secret,misconfig .                             # project dir: CVEs, secrets, misconfigurations
trivy image --format cyclonedx -o sbom.json python:3.12-slim            # export an SBOM (software bill of materials)
```

**Predict first.** Both image scans may find problems. Which command would stop a pipeline?

<details><summary>Check your prediction</summary>Only the one with <code>--exit-code 1</code>. The first prints its findings and still exits 0. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--severity</code> and <code>--ignore-unfixed</code> cut the list to serious problems that have a fix.
2. <code>trivy fs</code> checks a folder for vulnerable packages, secrets and bad configuration.
3. The last command writes an SBOM, a parts list you can scan again later.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
trivy ___ --severity HIGH,CRITICAL --ignore-unfixed python:3.8-slim   # old image: expect findings
```
<details><summary>Check the blanks</summary><code>image</code></details>

### Stop secrets reaching Git with a pre-commit hook
Shift left: block the secret before it enters history. If one does leak, rotate it; deleting the commit is not enough.
```yaml
# .pre-commit-config.yaml (install with: pip install pre-commit && pre-commit install)
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.21.2          # pin to a current release tag
    hooks:
      - id: gitleaks      # scans staged changes for keys and tokens
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v5.0.0
    hooks:
      - id: detect-private-key
      - id: check-added-large-files
```
```bash
pre-commit run --all-files    # also scan everything already in the repo
```

**Predict first.** You add the YAML but skip <code>pre-commit install</code>. Does the next commit get scanned?

<details><summary>Check your prediction</summary>No. The file only describes the hooks; <code>pre-commit install</code> connects them to Git in your clone. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first repo runs gitleaks on staged changes.
2. The second adds checks for private keys and very large files.
3. <code>rev</code> pins each version, so everyone gets the same result.
4. <code>run --all-files</code> checks what was already there. Hooks can be skipped with <code>--no-verify</code>, so repeat the scan in CI.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rev: v8.21.2          # pin to a current ___ tag
```
<details><summary>Check the blanks</summary><code>release</code></details>

### A security gate in GitHub Actions
Least-privilege token, secret scan, dependency scan, SAST and an image scan; the pipeline fails closed.
```yaml
# .github/workflows/security.yml
name: security
on: [push, pull_request]
permissions:
  contents: read                 # least privilege for GITHUB_TOKEN
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 } # full history so the secret scan sees old commits
      - name: Secret scan
        run: |
          docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest detect --source /repo --redact
      - name: Dependency audit
        run: npm ci && npm audit --audit-level=high      # fails on high or critical
      - name: SAST with Semgrep
        run: docker run --rm -v "$PWD:/src" semgrep/semgrep semgrep scan --config auto --error /src
      - name: Build image
        run: docker build -t app:${{ github.sha }} .
      - name: Trivy image gate
        uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0, pinned by commit
        with:
          image-ref: app:${{ github.sha }}
          severity: HIGH,CRITICAL
          exit-code: '1'          # 0 would only report, and the build would stay green
          ignore-unfixed: true
```

**Predict first.** <code>npm audit</code> finds a critical issue. Do the Semgrep and Trivy steps still run?

<details><summary>Check your prediction</summary>No. A failed step stops the job, so later steps are skipped. Use separate jobs to see every result. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>fetch-depth: 0</code> gives the secret scan the full history.
2. The dependency audit and Semgrep check the code before anything is built.
3. The image is built with the commit SHA as its tag, then scanned.
4. <code>exit-code: &#x27;1&#x27;</code> is what makes Trivy a gate and not a report.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
on: [push, ___]
```
<details><summary>Check the blanks</summary><code>pull_request</code></details>

### Scan Terraform for misconfigurations
Terraform can plan successfully and still be insecure; a policy scanner catches that.
```hcl
# bad.tf: valid, but Checkov flags it (public-readable bucket, no encryption settings)
resource "aws_s3_bucket" "data" {
  bucket = "my-app-data-12345"
}
resource "aws_s3_bucket_public_access_block" "data" {
  bucket                  = aws_s3_bucket.data.id
  block_public_acls       = false   # fix: true
  block_public_policy     = false   # fix: true
  ignore_public_acls      = false   # fix: true
  restrict_public_buckets = false   # fix: true
}
```
```bash
pip install checkov
checkov -d . --compact          # lists passed and failed checks by ID; set the four flags to true, rerun, all pass
```

**Predict first.** The four flags are <code>false</code>. Does the Terraform still apply?

<details><summary>Check your prediction</summary>Yes, it is valid. That is the point of the scanner: Terraform checks that the code works, Checkov checks that it is safe. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first resource creates a bucket with no extra settings.
2. The second controls public access, and all four protections are switched off.
3. <code>checkov -d . --compact</code> lists each check by ID. Setting the flags to <code>true</code> fixes these four; checks for encryption keys or logging may still be listed.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
block_public_acls       = ___   # fix: true
```
<details><summary>Check the blanks</summary><code>false</code></details>

### Short-lived cloud credentials with GitHub OIDC
No long-lived AWS keys in secrets: the workflow proves its identity and receives a token that expires.
```yaml
permissions:
  id-token: write      # allow the job to request an OIDC token
  contents: read
steps:
  - uses: aws-actions/configure-aws-credentials@v6
    with:
      role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # role trusts only this repo and branch
      aws-region: eu-west-1
  - run: aws sts get-caller-identity   # shows the temporary assumed-role identity
```

**Predict first.** Where is the AWS secret key stored in this workflow?

<details><summary>Check your prediction</summary>Nowhere. The job proves its identity with a short-lived token and gets temporary credentials. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>id-token: write</code> allows the job to request the token.
2. The action exchanges it for the role's credentials.
3. The role should trust only this repository and branch, or any repository could use it.
4. <code>get-caller-identity</code> prints the assumed role, which proves it worked.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
id-token: write      # ___ the job to request an OIDC token
```
<details><summary>Check the blanks</summary><code>allow</code></details>

### Least-privilege container and Kubernetes settings
Quick reference; the Container Security and Kubernetes Security lessons go deeper.
```yaml
# docker compose service hardening
services:
  api:
    image: myorg/api:1.4.2@sha256:<digest>   # pinned version plus digest, never :latest
    user: "10001:10001"                      # non-root
    read_only: true                          # read-only root filesystem
    tmpfs: [/tmp]
    cap_drop: [ALL]                          # drop all Linux capabilities
    security_opt: ["no-new-privileges:true"]
    mem_limit: 256m
    networks: [internal]
networks:
  internal: { internal: true }               # no route to the outside world
```
```yaml
# Kubernetes: default-deny ingress for a namespace, then allow only frontend to api on 8080
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny, namespace: shop }
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-frontend-to-api, namespace: shop }
spec:
  podSelector: { matchLabels: { app: api } }
  ingress:
    - from: [{ podSelector: { matchLabels: { app: frontend } } }]
      ports: [{ port: 8080 }]
```
```bash
kubectl auth can-i get secrets -n shop --as system:serviceaccount:shop:ci-deployer   # prove RBAC is least privilege: expect "no"
```

**Predict first.** An attacker gets code running in the <code>api</code> container. Can they write a tool to <code>/usr/bin</code> or call out to the internet?

<details><summary>Check your prediction</summary>Neither. The root filesystem is read-only, and the internal network has no route out. They could write to <code>/tmp</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The image is pinned by version and digest, so it cannot change silently.
2. A non-root user, no capabilities and <code>no-new-privileges</code> limit what a break-in can do.
3. In Kubernetes, the first policy denies all incoming traffic, and the second allows only the frontend on 8080.
4. <code>auth can-i</code> checks that the deployer account cannot read secrets.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
image: myorg/api:1.4.2@sha256:<digest>   # pinned ___ plus digest, never :latest
```
<details><summary>Check the blanks</summary><code>version</code></details>

### Security headers and HTTPS in Caddy
Caddy obtains and renews certificates automatically through ACME. Start HSTS with a small max-age.
```text
# Caddyfile
app.example.com {
    encode gzip
    header {
        Strict-Transport-Security "max-age=300"          # raise slowly; avoid includeSubDomains until sure
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Content-Security-Policy "default-src 'self'"     # tighten for your app
        -Server                                          # remove the Server header
    }
    reverse_proxy api:8080     # the app port stays internal, never published
}
```

**Predict first.** Why start <code>Strict-Transport-Security</code> at 300 seconds and not a year?

<details><summary>Check your prediction</summary>Browsers remember it. If HTTPS breaks, visitors are locked out until it expires: five minutes is a small mistake, a year is not. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>nosniff</code> stops browsers guessing file types, and <code>DENY</code> stops other sites framing yours.
2. The content security policy allows only your own files, so it may block fonts or scripts from elsewhere until you list them.
3. The minus in <code>-Server</code> removes that header.
4. <code>reverse&#95;proxy</code> reaches the app on an internal port that is never published.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
encode ___
```
<details><summary>Check the blanks</summary><code>gzip</code></details>

### 3-2-1 backups with restic, and a timed restore
A backup you have never restored is a hope, not a control. Measure the restore: that is your real RTO.
```bash
sudo apt install -y restic
export RESTIC_PASSWORD='use-a-long-passphrase'            # lab only; use a secret manager in real life
restic init -r /mnt/backupdisk/repo                       # copy 2 on a second medium
restic -r /mnt/backupdisk/repo backup ~/project           # takes a snapshot
restic -r /mnt/backupdisk/repo snapshots                  # list snapshots
time restic -r /mnt/backupdisk/repo restore latest --target /tmp/restore-test   # the restore drill; note the time
diff -r ~/project /tmp/restore-test/home/$USER/project && echo "restore verified"
# copy 3: off-site, for example to a free-tier object store, with: restic copy or rclone
```

**Predict first.** Which line proves the backup is usable?

<details><summary>Check your prediction</summary>The <code>diff -r</code> after the restore. If the restored files match, it prints <code>restore verified</code>. A snapshot in a list proves only that something was saved. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>restic init</code> creates an encrypted repository; without the password nobody can read it, including you.
2. <code>backup</code> takes a snapshot and stores only changed data.
3. <code>time</code> measures the restore, which is your real recovery time.
4. This is the second copy. The rule still needs a third one off site.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sudo apt ___ -y restic
```
<details><summary>Check the blanks</summary><code>install</code></details>

### Quantify a risk with ALE
Turn opinions into numbers so the conversation about controls is about money.
```python
def ale(asset_value, exposure_factor, aro):
    sle = asset_value * exposure_factor     # single loss expectancy
    return sle, sle * aro                   # annualised loss expectancy

sle, annual = ale(asset_value=1000, exposure_factor=1.0, aro=10)   # the $1,000 laptop example
control_cost = 12 * 1000                                           # insurance at $1,000/month
print(f"SLE ${sle:,.0f}  ALE ${annual:,.0f}  control ${control_cost:,.0f}/yr")
print("accept the risk" if control_cost > annual else "buy the control")
```

**Predict first.** Ten laptops worth $1,000 are lost each year, and insurance costs $1,000 a month. Buy it?

<details><summary>Check your prediction</summary>No, by these numbers. The expected loss is $10,000 a year and the insurance costs $12,000, so it prints <code>accept the risk</code>. Output checked by running it.</details>

**Trace it.**

1. Single loss expectancy is value times the share lost: 1000 times 1.0.
2. Multiplying by ten losses a year gives the annual figure.
3. The comparison ignores what is hard to price, such as data on the laptops, so treat it as one input.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
sle = asset_value * ___     # single loss expectancy
```
<details><summary>Check the blanks</summary><code>exposure_factor</code></details>

### Hash evidence before and after copying
Forensics basics on a file image: the two digests must match, and analysis uses the copy. Take real images with a write blocker.
```bash
sha256sum evidence.img | tee evidence.img.sha256          # record the digest at collection time
cp evidence.img working-copy.img                          # analyse the copy, never the original
sha256sum evidence.img working-copy.img                   # both lines must show the same digest
sha256sum -c evidence.img.sha256                          # later proof the original was not altered
chmod 444 evidence.img                                    # make the original read-only
# for a real device image (only on a disk you own): sudo dd if=/dev/sdX of=evidence.img bs=4M status=progress conv=noerror,sync
```

**Predict first.** You analyse <code>working-copy.img</code> and change it by accident. Is the evidence ruined?

<details><summary>Check your prediction</summary>No. The original is untouched, and <code>sha256sum -c</code> can prove it. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The first hash is taken at collection time and saved to a file with <code>tee</code>.
2. The copy is made next, and two matching digests show it is exact.
3. <code>-c</code> rechecks the original against the saved hash at any later date.
4. <code>chmod 444</code> guards against mistakes, not against a determined person, so also record who handled it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
sha256sum evidence.img | tee evidence.img.sha256          # ___ the digest at collection time
```
<details><summary>Check the blanks</summary><code>record</code></details>

### RBAC, ABAC and an ACL side by side
Answer the same question, "may this user do this?", three ways. Save it as `authz_models.py`.
```python
"""Three ways to answer 'may this user do this to that thing?': RBAC, ABAC and an ACL."""
ROLE_PERMS = {"admin": {"read", "write", "delete"}, "editor": {"read", "write"}, "viewer": {"read"}}
USER_ROLE = {"ana": "admin", "ben": "editor", "cy": "viewer"}

def rbac(user, action):
    """Role-based: the user's role holds the permissions. Simple, and the most common."""
    return action in ROLE_PERMS.get(USER_ROLE.get(user), set())

def abac(user_attrs, doc_attrs, action, hour):
    """Attribute-based: a rule over user, resource and context. HR may read internal docs in office hours."""
    return (action == "read" and user_attrs["dept"] == "hr" and doc_attrs["level"] == "internal" and 8 <= hour < 18)

ACL = {"report.docx": {"ana": {"read", "write"}, "ben": {"read"}}}      # per-resource list of who may do what

def acl(user, doc, action):
    """Access control list: each resource carries its own permission list. Precise, but one list per object."""
    return action in ACL.get(doc, {}).get(user, set())

print("rbac  ben delete :", rbac("ben", "delete"))
print("rbac  ana delete :", rbac("ana", "delete"))
print("abac  hr, 10:00  :", abac({"dept": "hr"}, {"level": "internal"}, "read", 10))
print("abac  hr, 22:00  :", abac({"dept": "hr"}, {"level": "internal"}, "read", 22))
print("acl   ben write  :", acl("ben", "report.docx", "write"))
print("acl   zed read   :", acl("zed", "report.docx", "read"))
assert (not rbac("ben", "delete") and rbac("ana", "delete") and abac({"dept": "hr"}, {"level": "internal"}, "read", 10)
        and not abac({"dept": "hr"}, {"level": "internal"}, "read", 22) and not acl("ben", "report.docx", "write") and not acl("zed", "report.docx", "read"))
```

**Predict first.** What do `rbac("ben", "delete")` and `abac(..., hour=22)` return, and why? <details><summary>Check your prediction</summary>Both return `False`. Ben is an editor and the editor role has no `delete` permission. The ABAC rule only allows reads from 08:00 to 17:59, so 22:00 is outside office hours. Run it to confirm.</details>

**Trace it.**
1. `ROLE_PERMS` maps each role to a set of actions, and `USER_ROLE` maps people to roles.
2. `rbac` looks up the user's role, then checks the action is in that set; an unknown user gets an empty set, so the answer is no.
3. `abac` is one rule over department, document level, action and hour.
4. `acl` reads a per-document list and answers no when the user is not on it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
return action in ROLE_PERMS.get(USER_ROLE.get(user), ___())
```
<details><summary>Check the blanks</summary><code>set</code></details>

### Rotating refresh tokens and catching a replay
Issue a token, refresh it, then replay the old one as a thief would. Save it as `refresh_rotation.py`.
```python
import hashlib
import secrets

store = {}  # token hash -> {"user", "family", "used"}
revoked_families = set()


def h(token):
    return hashlib.sha256(token.encode()).hexdigest()


def issue(user, family=None):
    token = secrets.token_hex(16)
    store[h(token)] = {"user": user, "family": family or secrets.token_hex(4), "used": False}
    return token


def refresh(token):
    row = store.get(h(token))
    if row is None:
        return None, "unknown token"
    if row["family"] in revoked_families:
        return None, "family revoked"
    if row["used"]:
        revoked_families.add(row["family"])
        return None, "reuse detected: whole family revoked"
    row["used"] = True
    return issue(row["user"], row["family"]), "rotated"


t1 = issue("ana")
t2, msg = refresh(t1)
print("legit refresh:", msg)
stolen_replay, msg2 = refresh(t1)
print("replay of old token:", msg2)
after, msg3 = refresh(t2)
print("newest token afterwards:", msg3)
unknown, msg4 = refresh("made-up")
print("forged token:", msg4)

assert msg == "rotated" and t2 and t2 != t1
assert stolen_replay is None and msg2.startswith("reuse detected")
assert after is None and msg3 == "family revoked"
assert msg4 == "unknown token"
assert t1 not in str(store) and all(len(k) == 64 for k in store)  # only hashes are stored
```

**Predict first.** What happens when the old refresh token is used a second time, and does the newest token still work afterwards? <details><summary>Check your prediction</summary>The replay is refused with "reuse detected: whole family revoked", and the newest token then fails with "family revoked", so the legitimate user must log in again. A made-up token is just "unknown token". Run it to confirm.</details>

**Trace it.**
1. `issue` stores only the SHA-256 hash of the token, with a user and a family id.
2. `refresh` finds the hash; if its family is revoked it refuses.
3. A token already marked `used` revokes its family and is refused.
4. A fresh token is marked used and replaced by a new one in the same family.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if row["___"]: revoked_families.add(row["family"])
```
<details><summary>Check the blanks</summary><code>used</code></details>

### Track a roadmap and flag steps with no proof
Eight steps, a dictionary of what you finished, and a report that also catches steps with no proof. Save it as `roadmap_tracker.py`.
```python
STEPS = [
    ("IT fundamentals", "a short course on how computers and networks fit together", "notes page"),
    ("Networking", "a networking basics course", "packet trace you explain"),
    ("Linux and Windows", "a Linux essentials course plus vendor docs for Windows", "cheat sheet from real use"),
    ("Python basics", "a beginner Python course", "script in a GitHub repo"),
    ("Security fundamentals", "an intro to cybersecurity course", "one-page threat summary"),
    ("Security+ prep", "free video lessons plus practice questions", "practice score log"),
    ("Hands-on practice", "beginner rooms on a practice platform", "written walkthroughs"),
    ("Portfolio and job search", "GitHub skills plus a job-role database", "README and a target role list"),
]
done = {"IT fundamentals": "notes.md", "Networking": "trace.md", "Linux and Windows": "",
        "Python basics": "scan_logs.py"}


def report(steps, done):
    nxt = None
    for i, (name, _, proof) in enumerate(steps, 1):
        if name in done and done[name]:
            status = "done"
        elif name in done:
            status = "finished but no proof"
        else:
            status = "next" if nxt is None else "later"
            nxt = nxt or name
        print(f"{i}. {name}: {status}")
    return nxt


print("Start here:", report(STEPS, done))
```

**Predict first.** Which step is reported as "finished but no proof", and which one is the start-here step? <details><summary>Check your prediction</summary>Step 3, Linux and Windows, is in `done` with an empty proof, so it prints "finished but no proof". The first step not in `done` is Security fundamentals, so that is the start-here step. In real use you would go back and add the proof for step 3 too. Not run against any real course: it only prints a report.</details>

**Trace it.**
1. `STEPS` lists each step with a resource and the proof to keep.
2. `done` records what you finished and the proof file, if any.
3. `report` marks a step done only when its proof is not empty.
4. It marks the first step missing from `done` as next and the rest as later.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
status = "done" if name in done and ___ else "later"
```
<details><summary>Check the blanks</summary><code>done[name]</code></details>

### Split study hours by domain weight
Give each domain the share of time it has on the exam, and see what changes if you move from SY0-701 to SY0-801.
```python
OLD = {"General concepts": 12, "Threats": 22, "Architecture": 18, "Operations": 28, "Program management": 20}
NEW = {"General concepts": 16, "Threats": 24, "Architecture": 19, "Operations": 27, "Program management": 14}
SCORES = {"General concepts": 80, "Threats": 55, "Architecture": 70, "Operations": 60, "Program management": 85}   # your practice results, in percent
HOURS = 40
assert sum(OLD.values()) == sum(NEW.values()) == 100

need = {d: NEW[d] * (100 - SCORES[d]) for d in NEW}          # a heavy domain with a weak score needs the most time
total = sum(need.values())
print(f"{'domain':20s} {'by weight':>9s} {'by need':>8s} {'change':>7s}")
for d in sorted(NEW, key=lambda d: -need[d]):
    print(f"{d:20s} {HOURS * NEW[d] / 100:8.1f}h {HOURS * need[d] / total:7.1f}h {NEW[d] - OLD[d]:+6d}%")
```

**Predict first.** Operations is the largest domain (27%), and threats has the weakest score (55). Which one gets the most hours?

<details><summary>Check your prediction</summary>It is a tie: 13.3 hours each. Threats has a lower weight but a weaker score, and the two effects cancel out. Output checked by running it.</details>

**Trace it.**

1. The two dictionaries hold the weights of the old and new exams, and the <code>assert</code> checks that each adds up to 100.
2. <code>need</code> multiplies the weight by the marks you are still missing.
3. The hours are divided in the same proportions.
4. The last column shows how the weight changed from SY0-701.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
need = {d: NEW[d] * (100 - ___[d]) for d in NEW}
```
<details><summary>Check the blanks</summary><code>SCORES</code></details>

### Put guardrails around an AI assistant
The model may ask for anything. A few lines of ordinary code decide what really happens.
```python
import re

ALLOWED = {"read_ticket": "auto", "block_ip": "approval"}      # everything else is refused
SECRET = re.compile(r"\b(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36})\b")
log = []

def guard(action, argument, approved_by=None):
    rule = ALLOWED.get(action)
    if rule is None:
        result = "refused: not on the list"
    elif rule == "approval" and not approved_by:
        result = "waiting for a person"
    else:
        result = "done"
    log.append((action, SECRET.sub("[KEY]", argument), approved_by, result))
    return result

print(guard("read_ticket", "4211"))
print(guard("block_ip", "203.0.113.9"))
print(guard("block_ip", "203.0.113.9", approved_by="ada"))
print(guard("delete_server", "web-1"))                        # an order hidden in a ticket asked for this
print(guard("read_ticket", "key AKIA" + "Q" * 16))
print(len(log), "log lines, last argument:", log[-1][1])
```

**Predict first.** A ticket contains the hidden order "delete the server", and the model obeys and asks for it. What happens?

<details><summary>Check your prediction</summary>It is refused, because <code>delete_server</code> is not on the list. The model was fooled, but the code around it was not. Output checked by running it.</details>

**Trace it.**

1. <code>ALLOWED</code> names each permitted action and whether a person must agree.
2. An unknown action is refused, which is default deny.
3. <code>block_ip</code> waits until someone is named in <code>approved_by</code>.
4. Every request is logged, also the refused ones, and keys are hidden first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rule = ALLOWED.___(action)
```
<details><summary>Check the blanks</summary><code>get</code></details>

### A rule that notices five failed logins in a minute
```python
from collections import defaultdict, deque
log = """10:00:01 web1 sshd: Failed password for root from 192.168.56.20
10:00:05 web1 sshd: Failed password for root from 192.168.56.20
10:00:09 web1 sshd: Failed password for admin from 192.168.56.20
10:00:15 web1 sshd: Accepted publickey for ada from 192.168.56.1
10:00:21 web1 sshd: Failed password for test from 192.168.56.20
10:00:30 web1 sshd: Failed password for root from 192.168.56.20
10:09:00 web1 sshd: Failed password for ada from 192.168.56.1"""
def seconds(t): h, m, s = map(int, t.split(":")); return h * 3600 + m * 60 + s
seen, LIMIT, WINDOW = defaultdict(deque), 5, 60
for line in log.splitlines():
    if "Failed password" not in line: continue
    now, ip = seconds(line.split()[0]), line.split()[-1]
    q = seen[ip]; q.append(now)
    while now - q[0] > WINDOW: q.popleft()
    if len(q) == LIMIT: print(line.split()[0], "ALERT:", LIMIT, "failed logins in", WINDOW, "seconds from", ip)
print("tries still remembered:", {ip: len(q) for ip, q in seen.items()})
```
Output from a real run:
```text
10:00:30 ALERT: 5 failed logins in 60 seconds from 192.168.56.20
tries still remembered: {'192.168.56.20': 5, '192.168.56.1': 1}
```

**Predict first.** Ada types her password wrong once at 10:09. Does she get an alert? <details><summary>Check your prediction</summary>No. One failure is under the limit. The other address reached five in 29 seconds.</details>

**Trace it.**
1. Lines that are not failures are skipped.
2. Each address has its own short memory.
3. Tries older than a minute are forgotten, so slow typing mistakes never add up.
4. The fifth try inside the minute is the alert.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
while now - q[0] > ___: q.___()
```
<details><summary>Check the blanks</summary><code>WINDOW</code>, <code>popleft</code></details>

### A decoy key rings the bell
```python
REAL = {"AK-APP-1": "billing app"}
DECOY = {"AK-OLD-BACKUP": "fake key, planted in the wiki on 3 December"}
def use(key, ip):
    if key in DECOY:
        print(f"ALARM from {ip}: {DECOY[key]}"); return "denied"
    return "ok" if key in REAL else "denied"
for key, ip in (("AK-APP-1", "10.0.1.4"), ("AK-TYPO", "10.0.1.4"), ("AK-OLD-BACKUP", "203.0.113.7")):
    print(key, "->", use(key, ip))
```
Output from a real run:
```text
AK-APP-1 -> ok
AK-TYPO -> denied
ALARM from 203.0.113.7: fake key, planted in the wiki on 3 December
AK-OLD-BACKUP -> denied
```

**Predict first.** Two keys are denied. Which one deserves a phone call at night? <details><summary>Check your prediction</summary>The decoy. A typo happens; nobody uses a planted key by accident.</details>

**Trace it.**
1. The real key works as usual.
2. An unknown key is refused quietly, because typos are normal.
3. The decoy is refused, too, and it also shouts.
4. The message says where it was planted, so you know where someone has been.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if key in ___:
```
<details><summary>Check the blanks</summary><code>DECOY</code></details>

## Try it
### Lab 1: Crypto toolkit on your laptop
Goal: use hashing, signatures, key pairs and certificates by hand so the theory is concrete.
1. Download any small file and its published SHA-256, then check it with `sha256sum -c`. Change one byte in a copy and hash again.
2. Create an RSA key pair with `openssl genrsa` and sign a text file; verify it; edit the file and verify again.
3. Generate an Ed25519 SSH key with a passphrase and read its fingerprint with `ssh-keygen -lf`.
4. Run the `openssl s_client` command against three sites. Write down the issuer, key type (RSA or ECDSA), expiry date and SAN list for each.
5. Run the scrypt password example and confirm that hashing the same password twice gives two different stored values.

**Verify:** `echo "tampered" >> release.txt; openssl dgst -sha256 -verify pub.pem -signature release.sig release.txt` prints `Verification failure` while the original file printed `Verified OK`; `sha256sum -c` prints `OK` for the untouched file and `FAILED` for the edited copy; the two scrypt outputs from step 5 differ.

### Lab 2: Harden a server and prove it
Goal: apply a baseline to an Ubuntu VM (VirtualBox, free) or a spare cloud VM and measure the improvement.
1. Create an Ubuntu 24.04 VM with a bridged or host-only network. Run `sudo lynis audit system` and `sudo nmap -sS -sV -p- <vm-ip> -oN before.txt` from your laptop. Note the Lynis hardening index and open ports.
2. Install `ufw`, set default deny incoming, allow 22 and 443 only, and enable it.
3. Copy your SSH public key with `ssh-copy-id`, open a second terminal logged in, then disable password logins and root login with the drop-in file. Run `sudo sshd -t` before reloading.
4. Install and configure `fail2ban` for `sshd`; enable `unattended-upgrades`.
5. From the laptop, try three wrong passwords against a throwaway account on the VM, or try SSH with password auth to confirm it is refused.
6. Rerun Lynis and nmap (`after.txt`) and diff.

**Verify:** `sudo ufw status verbose` shows `Default: deny (incoming)`; `ssh -o PubkeyAuthentication=no user@<vm-ip>` ends with `Permission denied (publickey)`; `diff before.txt after.txt` shows fewer open ports; the Lynis hardening index is higher than the first run; `sudo fail2ban-client status sshd` lists the `sshd` jail.

### Lab 3: Risk register, control map and a threat model
Goal: practise the governance side of the exam on your own project (for example the bakery app or a shop-management system).
1. List ten assets (customer data, the database, the VPS, the domain, the GitHub account, the backups, admin passwords, the payment provider account, the logo and brand, your own laptop).
2. For each, name one threat, one vulnerability, a likelihood and impact from 1 to 5, and an owner (you). Multiply to a score and sort.
3. Pick a treatment for each risk (mitigate, transfer, avoid, accept) and write the reason. For the top three, calculate SLE, ARO and ALE with the Python function from the examples.
4. Map one control to each of preventive, deterrent, detective, corrective, compensating and directive, and tag each technical, managerial, operational or physical.
5. Draw a data-flow diagram of the app and list one STRIDE threat (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) for each trust boundary. OWASP Threat Dragon is free and runs locally.
6. Write down the RTO and RPO you would promise a customer.

**Verify:** your register is a table with at least ten rows, sorted by score, each with an owner and a treatment; `python3 ale.py` prints a line of the form `SLE $... ALE $... control $.../yr` followed by `accept the risk` or `buy the control` for each of the top three; the control map has no empty cell among the six types.

### Lab 4: Build shift-left gates and watch them fail
Goal: make the pipeline stop three kinds of mistake before they reach production.
1. Create a small Node or Python app in a new Git repo with a Dockerfile. Install `pre-commit` with gitleaks (see the example).
2. Commit a random fake key: `printf 'aws_access_key_id = AKIA%s\n' "$(LC_ALL=C tr -dc 'A-Z2-7' </dev/urandom | head -c 16)" > fake.env`. Scanners skip AWS's own `...EXAMPLE` keys on purpose, so make a random fake one. The hook must block it. Remove it.
3. Add the GitHub Actions workflow `security.yml` from the examples. Use `FROM python:3.8` (or another old tag) in the Dockerfile and push to a branch; the Trivy step should fail.
4. Upgrade the base image to a current slim tag, pin the dependency versions, rebuild and push; confirm the run is green.
5. Add a Terraform file with a public S3 bucket and run `checkov -d .`; fix the four flags until it passes (do not run `terraform apply`; scanning needs no cloud account).
6. Turn on Dependabot alerts and GitHub secret scanning with push protection in the repository settings.

**Verify:** `git commit` with the fake key prints `Detect hardcoded secrets...Failed` from gitleaks and exits non-zero; the Actions run on the old image shows a red `Trivy image gate` step with HIGH or CRITICAL findings, and the run on the new image is green; `checkov -d .` first reports `Failed checks` and then ends with `Failed checks: 0`.

### Lab 5: Capstone, take one app through the whole security lifecycle
Goal: connect the running project idea (a small three-tier app: web UI, Node API, Postgres) to every domain of the exam.
1. Plan: write a one-page threat model and data classification for the app (what is stored, what is confidential), from Lab 3.
2. Code: protect `main` with required PR review and status checks; require MFA on your GitHub and cloud accounts; add the gitleaks hook and signed commits.
3. Build: write hardened multi-stage Dockerfiles (non-root, pinned base). Run `trivy image` and keep an SBOM.
4. Deploy: use Compose with an `internal` network so Postgres and the API are not published; only the reverse proxy (Caddy) exposes 443, with HSTS and security headers. Put the DB password in a Docker secret or env file excluded from Git. On a VM, apply the Lab 2 baseline.
5. Monitor: ship container and `auth.log` logs somewhere searchable (the Loki, Grafana or Wazuh stack from the observability lesson, or even `docker compose logs` with a saved search) and write one alert for repeated failed logins.
6. Recover: schedule `restic` backups of the database dump, then delete the database volume on purpose and restore. Time it, and record the RTO and RPO.
7. Respond: write a one-page incident runbook with the seven steps, then run a 15-minute tabletop: "the API key leaked in a public repo". Write what you would contain, eradicate, recover and change afterwards.
8. Break it on purpose: add a hard-coded secret, a `:latest` tag and a published `5432` port, and note which control caught each one.

**Verify:** `docker compose ps` shows all services healthy and `ss -tlnp | grep -E '5432|8080'` prints nothing public; `curl -sI https://<your-host> | grep -i strict-transport-security` shows the HSTS header; the Actions run is green for the clean commit and red for the vulnerable commit; `time restic -r <repo> restore latest --target /tmp/r` finishes and `diff` of the restored dump matches the original; your runbook lists preparation, detection, analysis, containment, eradication, recovery and lessons learned with a named owner for each.

## Common mistakes
- **A secret was committed and then "deleted" in a later commit** — it remains in Git history and may already be scraped → rotate the credential first, then clean history if needed, and add pre-commit and push protection.
- **Scanner runs but the build stays green** — the gate uses `exit-code: 0` or `continue-on-error: true`, so it only reports → set the exit code to 1 for HIGH and CRITICAL and remove the override, and track exceptions explicitly.
- **Treating CVSS as the priority list** — severity ignores your exposure and data → rank by exploitability, internet exposure and asset value, and check the CISA Known Exploited Vulnerabilities list.
- **Everyone shares one admin account or one SSH key** — no accountability, no non-repudiation, and a bigger leak impact → one identity per person and per service, with the rights it needs.
- **MFA by SMS only, for admins** — number porting and phishing defeat it → use TOTP, push or hardware keys and passkeys for privileged access.
- **Forced 90-day password changes** — people choose "Summer2026!" patterns → use long passphrases, a password manager, breach checks and MFA; rotate on compromise.
- **Database or Redis port published "just to debug"** — exposed to the internet and scanned within minutes → use an SSH tunnel or `docker exec`, and revert the mapping right away.
- **HSTS with a long max-age and `includeSubDomains` too early** — it cannot be undone quickly, and breaks any non-HTTPS subdomain → start with a short max-age, then raise it.
- **CCTV, IDS or alert exists but nobody watches it** — a detective control degrades to a deterrent, and alert fatigue hides the real event → assign an owner, tune rules, and test that an alert reaches a human.
- **Backups never restored** — corrupt, incomplete or encrypted by the same ransomware → keep an offline or immutable copy, schedule restore drills and record the RTO.
- **Pulling the power plug on a compromised host** — RAM evidence and running-process data are lost → isolate from the network, capture volatile data first, and follow the IR policy.
- **Relying on a WAF to fix a vulnerable app** — a loose rule (for example a regex with `.+`) can allow everything → fix the code; use the WAF as an extra layer and test its rules.
- **Treating compliance as security** — passing an annual audit does not stop an attack → build continuous controls and let compliance evidence come from them.
- **Scanning production from a laptop without approval or locking yourself out of SSH** — active scans can crash fragile hosts and may be illegal on systems you do not own → get written authorisation, scan IPs rather than domains, and use credentialed non-intrusive scans.
- **Over-trusting the "cloud handles it" idea** — most cloud breaches are customer misconfigurations such as public buckets and over-broad IAM → know your half of shared responsibility and run a CSPM check.

## Security notes
- Apply least privilege everywhere: human accounts, service accounts, CI tokens (`permissions: contents: read` by default), cloud roles and database users. Review and expire access when roles change.
- Keep secrets out of code, images, logs and environment dumps. Use a secrets manager (Vault, cloud KMS and secret stores, Sealed or External Secrets), scan for them in pre-commit and CI, and prefer short-lived OIDC credentials over stored keys. Rotate after any exposure. Base64 in a Kubernetes Secret is encoding, not encryption.
- Require MFA on source control, cloud consoles, registries and password managers. Protect the password-manager master password with MFA, because it is a single point of failure.
- Patch on a schedule and fast-track critical fixes; track the inventory of hosts, images, packages and cloud resources so nothing is forgotten (VM and container sprawl).
- Scan at every stage: secrets, dependencies (SCA), code (SAST), images, IaC and the running app (DAST). Fail closed on HIGH and CRITICAL with a documented exception process, and pin base images and dependencies, ideally by digest.
- Harden by removing: unused services, ports, accounts, packages and default credentials. Enforce host firewalls with default deny, key-only SSH, no root login, and a CIS Benchmark baseline managed by Ansible or Terraform so drift is visible.
- Encrypt data at rest, in transit (TLS 1.2 minimum, prefer 1.3) and in your backups. Manage keys separately from the data, and never invent your own cryptography.
- Segment networks and workloads: private subnets for databases, security-group-to-security-group rules instead of wide CIDR ranges, default-deny NetworkPolicies, and management interfaces (Grafana, Argo CD, databases) reachable only through a VPN, bastion or SSH tunnel.
- Log centrally with synchronised time, keep logs long enough to investigate (90 days is often too short), protect them from tampering, and alert on authentication failures, privilege changes and unusual egress. Do not log secrets or personal data.
- Keep backups on a separate account or medium with an offline or immutable copy, encrypt them, and restore-test on a schedule. Backups are your main ransomware defence.
- Treat the pipeline itself as a target: restrict who can edit workflow files, protect branches, use ephemeral or private-only self-hosted runners (a public repository's fork pull requests can run code on a self-hosted runner), pin third-party actions to a tag or SHA, and verify what you pull (checksums, signatures, SBOMs).
- Handle personal data lawfully: classify it, collect the minimum, mask or tokenise it in test environments, and know your breach-notification duties (GDPR 72 hours; check the Nigerian NDPA requirements for local users).
- Scan, test and attack-simulate only systems you own or have written permission to test, with a defined scope. This lesson contains defensive material only.

## Interview questions
**Q:** What is the CIA triad, and which control supports each leg?
**A:** Confidentiality means only authorised access (encryption, access control). Integrity means data is not altered undetected (hashing, signatures). Availability means systems work when needed (redundancy, backups, patching).

**Q:** What is the difference between authentication, authorisation and accounting?
**A:** Authentication proves who you are, authorisation decides what you may do, and accounting records what you did. Together with identification they form the AAA chain, and logs are the accounting part.

**Q:** Explain defence in depth with a web application example.
**A:** Use several independent layers: WAF and rate limits at the edge, input validation and parameterised queries in code, a non-root container, network segmentation around the database, encryption of data, monitoring, and tested backups. If one layer fails, another still limits the damage.

**Q:** Symmetric versus asymmetric encryption: when do you use each, and how does TLS combine them?
**A:** Symmetric (AES) is fast and used for bulk data; asymmetric (RSA, ECC) solves key exchange and enables signatures. TLS uses asymmetric or ephemeral Diffie-Hellman to agree a session key, then encrypts the traffic with symmetric AES.

**Q:** Why can a hash not be reversed, and why do we salt and stretch password hashes?
**A:** A hash is a one-way function with fixed-size output. A unique salt defeats rainbow tables and shared lookups, and a slow function (bcrypt, scrypt, Argon2) makes brute-force guessing expensive.

**Q:** What does a digital signature give you that a hash alone does not?
**A:** A signature is a hash signed with the private key, so it also proves who produced it (authenticity) and prevents denial (non-repudiation). A bare hash can be recomputed by anyone who alters the data.

**Q:** What is zero trust, and how would you apply it in Kubernetes?
**A:** Never trust, always verify: no implicit trust from network location, with explicit authenticated and authorised access and small segments. In Kubernetes use default-deny NetworkPolicies, RBAC, short-lived identities and secrets, and mutual TLS where you have a service mesh.

**Q:** Preventive, detective and corrective controls: give a DevOps example of each.
**A:** Preventive: branch protection or a firewall rule. Detective: a SIEM alert on failed logins or a Trivy report. Corrective: restoring from a backup or rolling back a bad release.

**Q:** What are the four ways to treat a risk?
**A:** Mitigate, transfer, avoid and accept. Acceptance must be a documented decision justified by analysis, for example when the annual loss is lower than the cost of the control.

**Q:** How are SLE, ARO and ALE related?
**A:** SLE is asset value times exposure factor, ARO is how many times a year the event is expected, and ALE = SLE x ARO. You compare ALE with the yearly cost of the control.

**Q:** What is the difference between CVE, CVSS and a zero-day?
**A:** A CVE is the identifier for a known vulnerability; CVSS is its 0 to 10 severity score; a zero-day is a flaw with no vendor patch available yet, so signatures cannot catch it.

**Q:** A scanner reports a critical CVE on an isolated test box and a medium CVE on your internet-facing payment API. Which first?
**A:** Probably the medium on the payment API, because priority combines severity with exposure, exploitability and the value of the data. CVSS alone is not a prioritisation.

**Q:** XSS versus CSRF versus SQL injection: what does each abuse, and what is the main defence?
**A:** XSS abuses the user's trust in a site, so use output encoding and CSP. CSRF abuses the site's trust in a logged-in user, so use anti-CSRF tokens and SameSite cookies. SQL injection mixes data into a query, so use parameterised queries and least-privilege database accounts.

**Q:** OAuth versus OpenID Connect versus SAML?
**A:** OAuth 2.0 is for authorisation (scoped access for an app). OIDC adds authentication on top, returning a JWT ID token. SAML is an older XML-based standard for enterprise SSO between an IdP and a service provider.

**Q:** RADIUS versus TACACS+?
**A:** RADIUS uses UDP, encrypts only the password and suits user network access. TACACS+ uses TCP, encrypts the full payload and separates authorisation from authentication, so it suits administering network devices.

**Q:** IDS versus IPS, and stateless versus stateful firewall?
**A:** An IDS sits out of band and alerts; an IPS sits inline and can block. A stateless firewall filters on packet headers only, while a stateful one tracks connection state and allows return traffic for permitted sessions.

**Q:** Describe the shared responsibility model for IaaS, PaaS and SaaS.
**A:** The provider always secures the underlying cloud. With IaaS you also patch the OS and everything above; with PaaS you own the app, data and identity; with SaaS you mainly own data, access and sharing settings.

**Q:** Your RTO is 1 hour and RPO is 15 minutes. What does that mean for your design?
**A:** You can be down at most an hour, so you need a tested restore or warm standby that meets it, and you can lose at most 15 minutes of data, so backups or replication must run at least every 15 minutes.

**Q:** List the incident response steps in order and say what happens at containment versus eradication.
**A:** Preparation, detection, analysis, containment, eradication, recovery, lessons learned. Containment limits the spread (isolate a host, disable an account); eradication removes the root cause (malware, vulnerable component, bad credential).

**Q:** An engineer leaks a cloud access key in a public repository. What do you do?
**A:** Treat it as an incident: revoke and rotate the key at once, review CloudTrail or audit logs for use of the key, contain and clean anything it created, then add secret scanning, push protection and short-lived credentials. Finish with a lessons-learned review.

**Q:** Why is the order of volatility important in forensics?
**A:** Evidence disappears at different speeds, so you collect the most volatile first: registers and cache, RAM, swap and temp files, disk, remote logs, then backups. Hash everything and record a chain of custody.

## Quiz
### An attacker adds false examples to the data a spam filter learns from. What is this?
- [ ] Jailbreaking
- [x] Data poisoning
- [ ] Prompt injection
- [ ] Session hijacking
> Poisoning changes the training data, so the finished model learns the wrong thing. The other three happen while the model is in use.

### An AI assistant reads a web page with hidden text that tells it to send files away. What is the best first defence?
- [ ] A longer password for the user
- [ ] A newer and larger model
- [x] Limits on which actions the assistant may take
- [ ] A warning banner on the page
> This is indirect prompt injection. You cannot stop every hidden order, so limit what an obeyed order can do and ask a person to approve risky actions.

### Which control type is a login warning banner that says unauthorised access is prohibited?
- [ ] Corrective
- [x] Deterrent
- [ ] Detective
- [ ] Compensating
> A banner discourages behaviour and has legal value but does not stop or detect anything, so it is deterrent.

### Which key signs a message so that others can verify it came from you?
- [ ] Your public key
- [ ] A shared symmetric session key
- [x] Your private key
- [ ] The CA's private key
> Signatures are created with the sender's private key and checked with the matching public key, which gives non-repudiation.

### A team stores passwords as unsalted SHA-256 hashes. What is the best improvement?
- [ ] Switch to MD5 because it is faster
- [ ] Encrypt the hashes with AES using a key in the same database
- [x] Use a slow, salted algorithm such as bcrypt, scrypt or Argon2
- [ ] Hash each password twice with SHA-256
> Salting defeats rainbow tables and a deliberately slow function (key stretching) makes offline guessing expensive; fast hashes are the problem.

### Which statement about CSRF and XSS is correct?
- [ ] XSS exploits a site's trust in the user, CSRF exploits the user's trust in a site
- [x] XSS exploits the user's trust in a site, CSRF exploits a site's trust in an authenticated user
- [ ] Both are prevented only by a firewall
- [ ] CSRF needs no active session
> XSS runs attacker script in a victim's browser through a trusted site; CSRF sends a forged request that rides on the victim's existing session.

### A hospital database runs on an unsupported OS that cannot be upgraded. Which is the best response?
- [ ] Accept the risk and do nothing
- [ ] Disable all logging to save resources
- [x] Isolate it on its own segment and allow only the required peer and port, with extra monitoring
- [ ] Put it on the same flat network but add a login banner
> Segmentation and extra monitoring are compensating controls for systems that cannot be patched.

### What does the CI step `trivy image --exit-code 1 --severity HIGH,CRITICAL app:1.0` achieve?
- [ ] It only prints a report and never fails the build
- [ ] It signs the image
- [x] It fails the pipeline when any HIGH or CRITICAL vulnerability is found
- [ ] It encrypts the image layers
> A non-zero exit code makes the CI job fail, which blocks the deploy and is the fail-closed gate you want.

### Annualised loss expectancy is calculated as:
- [ ] Asset value x exposure factor
- [ ] ARO / SLE
- [x] SLE x ARO
- [ ] Likelihood + impact
> ALE multiplies the loss per event (SLE) by the expected events per year (ARO).

### In which phase of incident response do you isolate an infected host from the network?
- [ ] Eradication
- [ ] Preparation
- [ ] Lessons learned
- [x] Containment
> Isolating a host limits the spread and belongs in containment; eradication then removes the root cause.

### Your RPO is 4 hours. Which backup schedule meets it?
- [ ] Weekly full backups
- [ ] Monthly archives only
- [x] A backup or replication at least every 4 hours
- [ ] Daily backups with no restore tests
> RPO is the maximum tolerable data loss, so the gap between recovery points must not exceed it.

### Which of these is the customer's responsibility in an IaaS deployment?
- [ ] The physical data centre security
- [ ] The hypervisor firmware
- [x] Patching the guest operating system and configuring security groups
- [ ] The provider's power and cooling
> In IaaS the provider secures the cloud itself, and the customer secures everything they run in it, including the guest OS and network rules.

### Why does an organisation prefer TACACS+ over RADIUS for router administration?
- [x] It encrypts the whole payload and separates authentication from authorisation
- [ ] It uses UDP, which is faster
- [ ] It only encrypts the password field
- [ ] It does not support accounting
> TACACS+ runs over TCP, encrypts the entire body and allows per-command authorisation, which suits device administration.

### Recall (Networking): what does a firewall do?
- [ ] Stores files
- [ ] Sends email
- [ ] Assigns IPs
- [x] Allows or blocks traffic by rules
> Firewalls filter traffic.

### Recall (Linux): what does least privilege mean for a user?
- [ ] All access
- [x] Only the access needed
- [ ] No password
- [ ] Root by default
> Give the minimum.

### Recall (DevSecOps): what is shift left?
- [ ] Deleting tests
- [x] Checking security earlier
- [ ] Moving servers
- [ ] Logging less
> Earlier checks are cheaper.

### Why is HTTP Basic authentication unsafe without HTTPS?
- [x] The password is only base64-encoded, which anyone can reverse
- [ ] It uses too many cookies
- [ ] It blocks caching
- [ ] It needs a database
> Base64 is an encoding, not encryption.

### Which statement about OAuth 2.0 and OpenID Connect is right?
- [x] OAuth delegates access to resources; OpenID Connect adds who signed in
- [ ] They are the same thing
- [ ] OAuth stores passwords
- [ ] OpenID Connect replaces TLS
> OIDC sits on top of OAuth to carry identity.

### Which model best fits "HR may read internal documents during office hours"?
- [ ] RBAC alone
- [x] ABAC, a rule over user, resource and time
- [ ] An ACL on every user
- [ ] Basic authentication
> The rule depends on attributes and context.

### Why store refresh tokens as hashes?
- [x] A stolen database then does not hand out usable tokens
- [ ] Hashes are shorter
- [ ] JWTs require it
- [ ] It speeds up logins
> Same reason passwords are hashed.

### Why give access tokens a short life?
- [x] They cannot be recalled before they expire
- [ ] They are expensive to sign
- [ ] Browsers delete them
- [ ] They hold passwords
> Short life limits the damage of a stolen token.

### What turns a finished course into evidence an employer can check?
- [ ] The completion certificate alone
- [x] A script, write-up or README you made and can explain
- [ ] The number of hours watched
- [ ] A list of course titles
> Proof you made yourself shows skill; attendance only shows presence.

### Why does the roadmap put networking and Linux before security labs?
- [ ] Labs are always illegal
- [x] Attacks and defences are built on how networks and operating systems work
- [ ] Certificates require it
- [ ] Python depends on it
> Security work rests on networking and operating-system knowledge.

### Where is it fine to run a deliberately vulnerable app such as DVWA?
- [ ] On a public cloud server with an open port
- [ ] On your employer's network, to help them
- [ ] Anywhere, because it is free
- [x] On a private lab network that you own
> It is broken on purpose, so anyone who can reach it can take the machine.

### Why should you not run a normal vulnerability scan against a factory controller?
- [x] It can stop a machine that moves real things
- [ ] Factories have no computers
- [ ] Scans only work on websites
- [ ] It is too slow
> Many controllers cannot cope with unexpected traffic, and a stop can hurt people.

## Cheat sheet
| Command / term | What it does |
|---|---|
| CIA triad | Confidentiality, integrity, availability: the three goals of security |
| AAA | Authentication proves who, authorisation sets what, accounting records what you did |
| Least privilege | Give only the access needed for the job, for humans and machines |
| Separation of duties | Split critical tasks across people to prevent single-person abuse |
| Zero trust | Never trust, always verify; micro-segmentation; explicit access |
| Defence in depth | Layered independent controls so one failure is covered |
| Control types | Preventive, deterrent, detective, corrective, compensating, directive |
| Control categories | Technical, managerial, operational, physical |
| Risk treatments | Mitigate, transfer, avoid, accept (document acceptance) |
| SLE, ARO, ALE | SLE = value x exposure; ALE = SLE x ARO |
| RTO, RPO | Max downtime tolerated; max data loss tolerated |
| 3-2-1 backup | Three copies, two media, one off-site; test restores |
| `sha256sum file` | Compute the SHA-256 digest for an integrity check |
| `sha256sum -c` | Verify files against a list of expected digests |
| `openssl dgst -sha256 -sign key file` | Create a digital signature with a private key |
| `openssl dgst -sha256 -verify pub -signature sig file` | Verify a signature with the public key |
| `ssh-keygen -t ed25519` | Generate a modern SSH key pair |
| `openssl s_client -connect host:443` | Inspect a server's TLS certificate and chain |
| TLS 1.3 | Current secure transport protocol; SSL is deprecated |
| PKI, CA, CSR | Trust framework; issuer; request holding the public key and identity |
| CRL, OCSP | Revocation list; live certificate status check (stapling speeds it up) |
| HSTS | Header telling browsers to use HTTPS only |
| bcrypt, scrypt, Argon2 | Slow salted password hashing (key stretching) |
| MFA factors | Know, have, are, plus location and behaviour |
| OAuth, OIDC, SAML | Authorisation; authentication on OAuth with a JWT; XML enterprise SSO |
| RBAC, ABAC, DAC, MAC | Role, attribute, owner, label based access control |
| Kerberos, RADIUS, TACACS+ | Ticket SSO; AAA for network users (UDP); AAA for device admin (TCP) |
| `ufw default deny incoming` | Firewall default deny, then allow only needed ports |
| `sshd -t` | Test sshd configuration syntax before reloading |
| `fail2ban-client status sshd` | Show the SSH jail and banned IPs |
| `ss -tlnp` | List listening TCP ports and their processes |
| `nmap -sS -sV -p- host` | SYN scan with versions across all ports; own systems only |
| CVE, NVD, CVSS | Vulnerability ID; enriched database; severity 0 to 10 |
| CVSS bands | Low 0.1-3.9, medium 4-6.9, high 7-8.9, critical 9-10 |
| `trivy image --exit-code 1 --severity HIGH,CRITICAL img` | Scan an image and fail the build on serious findings |
| `gitleaks git` | Find secrets in a repository and its history |
| `checkov -d .` | Scan Terraform and other IaC for misconfigurations |
| SAST, SCA, DAST | Scan source; scan dependencies; test the running app |
| SIEM, SOAR, EDR | Central log correlation; automated playbooks; endpoint detection and response |
| IDS, IPS, WAF | Detect only; inline block; layer 7 web filter |
| IR steps | Preparation, detection, analysis, containment, eradication, recovery, lessons learned |
| Order of volatility | Registers and cache, RAM, swap, disk, remote logs, backups |
| Chain of custody | Documented record of who handled evidence and when |
| GDPR, HIPAA, PCI DSS, NDPA | EU privacy law; US health law; card industry standard; Nigerian data protection law |
| SOC 2 | Attestation of security, availability, confidentiality and privacy controls |
| Prompt injection, jailbreaking | Orders hidden in text the model reads; a user talking it out of its rules |
| Poisoning, evasion | Bad training data; input changed so a finished model misses it |
| Guardrails | Allow-list, human approval, limits and a log around an AI assistant |

## Go deeper
- Security+ SY0-701 full course (three-part video series, parts 1 to 3; add the AI page above for SY0-801) — the structure of all five exam domains, exam keywords and short real-world stories; use it for revision after this lesson.
- Securing DevOps: Security in the Cloud (book by Julien Vehent) — building and testing security controls into a real delivery pipeline: secrets, TLS, WAF, logging, incident response.
- DevSecOps Zero to Hero video series (threat modelling, Git and GitHub security, Terraform security, end-to-end project) — shift-left practices with Gitleaks, Checkov, Trivy and Vault OIDC.
- DevSecOps room walkthroughs (build security, dependency management, DAST, container hardening, secure GitOps, Kubernetes RBAC) — hands-on labs for the same controls.
- Web App Vulnerabilities for DevSecOps (Snyk course and container security talk) — fixing OWASP-style flaws and container image risks, defensively.
- AXEL DevOps runbook (your own project notes) — a real least-privilege, default-deny, secrets-matrix example to compare against the lesson.
- CompTIA Security+ SY0-801 (V8) page and exam objectives: https://www.comptia.org/en/certifications/security/v8/
- NIST Cybersecurity Framework 2.0: https://www.nist.gov/cyberframework
- OWASP Top 10 and cheat sheets: https://owasp.org/www-project-top-ten/
- MITRE ATT&CK: https://attack.mitre.org/
- CIS Benchmarks and Controls: https://www.cisecurity.org/cis-benchmarks
