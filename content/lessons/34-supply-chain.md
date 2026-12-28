---
id: supply-chain
title: Software Supply Chain Security
group: DevSecOps Track
order: 34
level: intermediate → advanced
time: 9h
summary: Prove what is inside your software, who built it and that nobody changed it on the way to production, using SBOMs, Grype, SLSA provenance, Cosign signing and admission policy.
clear: true
---
## Overview
Most of an application is code you did not write. A small web service can pull in hundreds of libraries, a base image full of operating system packages, a build server, a registry and a cluster that runs the result. The **software supply chain** is every one of those links between a developer's keyboard and a running container. An attacker who cannot break your well-guarded app will happily break a weaker link instead: a library, a maintainer account, a build runner, or a model file you downloaded.

In the pipeline this topic is the **build and release** stage plus the gate in front of **deploy**. The build produces three things next to the image: an inventory of what is inside (the **SBOM**), a signed statement of how it was built (the **provenance**), and a **signature** on the image itself. The cluster then refuses to run anything that cannot show those proofs. Before the build, you control what comes in (pinned, verified dependencies). After the build, you control what goes out (signed images only).

After this lesson you will be able to generate and scan an SBOM with Syft and Grype, explain SLSA levels, sign and verify an image with Cosign keyless signing, write an admission policy that only runs signed images, pin and verify dependencies, defend against typosquatting and dependency confusion, and apply the same ideas to AI models and datasets with an AI bill of materials (AIBOM). Everything here is defensive and uses free tools on Ubuntu.

**You will be able to:**
- Explain where a software supply chain breaks.
- Produce and scan SBOMs with Syft and Grype.
- Sign and verify images with Cosign, and enforce signatures at admission.
- Pin dependencies, resist typosquatting and understand AIBOMs.

**Before you start:** You know container images ([Docker](#docker)), CI/CD ([CI/CD](#cicd)) and DevSecOps scanning ([DevSecOps](#devsecops)).

## Why it matters
**Before:** you build an image, scan it once, push it and hope. Six months later a headline CVE lands and nobody can say which of your forty services contain the library. An image tag like `app:1.4` can be overwritten by anyone with push rights, so what runs in production might not be what CI built. Dependencies float to whatever version is newest, so a poisoned release installs itself on the next build.

**After:** every build writes an SBOM you can search in minutes, signs the image by its digest with the CI job's identity, and records provenance saying which repo, commit and workflow made it. Dependencies are pinned with hashes. The cluster verifies the signature at admission and rejects everything else. A tampered or unknown image simply does not start.

**Real example:** in March 2024 a developer noticed that SSH logins on a test machine were about half a second slower than normal. The cause was a backdoor in the `xz` compression library (CVE-2024-3094), planted over two years by someone who had slowly gained the maintainer's trust. It was found by luck, days before reaching most stable Linux releases. Nothing scanned for it, because the code looked like a normal release. The lesson: scanners find known bugs, but trust in who built what, and a record of what you ship, is a separate control. The 2020 SolarWinds breach taught the same thing from the build side: attackers who get into a build system can ship malicious code inside a legitimately signed update.

## Diagram
```mermaid
flowchart LR
    DEP["Pinned deps with hashes"] --> BUILD["CI build on hosted runner"]
    SRC["Commit and workflow"] --> BUILD
    BUILD --> IMG["Image pushed by digest"]
    BUILD --> SBOM["SBOM from Syft"]
    SBOM --> GRYPE{"Grype gate"}
    GRYPE -- pass --> SIGN["Cosign keyless sign"]
    BUILD --> PROV["SLSA provenance"]
    OIDC["CI OIDC identity"] --> SIGN
    SIGN --> REG[("Registry")]
    PROV --> REG
    IMG --> REG
    REG --> ADM{"Admission policy"}
    ADM -- signed and attested --> RUN["Pod runs"]
    ADM -- unsigned --> DENY["Denied"]
```

## Core concepts
### The supply chain and where it breaks
Think of a restaurant. Food safety is not only about the chef: it is the farm, the truck, the storeroom and the kitchen. A supply chain attack poisons one ingredient upstream so that every kitchen using it serves bad food.

Your software has the same links: **source** (repo, maintainers, pull requests), **dependencies** (packages, base images, GitHub Actions), **build** (runners, scripts, secrets), **artifact** (image in a registry), **deploy** (cluster, admission) and, for AI projects, **models and data**. Each link has a known failure: a stolen maintainer account, a malicious package name, a hijacked runner, an overwritten tag, an unverified deploy. Defence works by giving every link a check, so one failure cannot silently travel to production. From the TryHackMe CI/CD notes: sharing one runner between dev and prod, leaving default admin passwords, and reading secrets from a wrongly scoped variable are the build-side versions of the same idea.

<!-- simple: Food safety depends on the whole supply route. Software is the same: your code, libraries, build and registry all matter. -->
<!-- deep: Source, dependencies, build system, artifact store and deployment are each attack points. -->

### What an SBOM is
An **SBOM** (software bill of materials) is the ingredients label of your software: a machine-readable list of every component, its version, its package URL (purl) and its licence. It does not find vulnerabilities by itself. It lets you answer "are we affected?" by searching a file instead of rebuilding and rescanning everything.

When a new CVE is announced, you grep your stored SBOMs for the library name and version, get a list of affected services in minutes, and only then scan or patch. Generate the SBOM from the **built image** (not just the lock file), because the image also holds OS packages and anything copied in. Store it next to the image and keep one per release.

<!-- simple: An SBOM is an ingredients label for software. -->
<!-- deep: A machine-readable list of components and versions, used to re-check when new CVEs appear. -->

### SBOM formats and Syft
Two formats dominate. **CycloneDX** (from OWASP, standardised as ECMA-424) is compact and security-focused. **SPDX** (from the Linux Foundation, ISO/IEC 5962) comes from the licence-compliance world and is common in government requests. Both can be JSON. Pick one as your house format and be able to export the other.

**Syft** is a free tool from Anchore that reads an image, a folder or an archive and writes an SBOM in either format. A single run can write both: `syft myapp:test -o cyclonedx-json=sbom.cdx.json -o spdx-json=sbom.spdx.json`. Syft finds packages from OS databases (dpkg, apk) and language lock files (npm, pip, Go, Java). It cannot see a binary someone downloaded with `curl` into the image unless a package record exists, so be honest that an SBOM is only as complete as the cataloguer.

<!-- simple: Two SBOM formats dominate and Syft makes them. -->
<!-- deep: CycloneDX and SPDX; Syft generates either from an image or folder. -->

### Scanning SBOMs with Grype
**Grype** takes an image, a folder or an SBOM and matches components against vulnerability databases. Scanning the SBOM means you can re-check old releases against today's database without the image. The pipeline pattern is the same one from the Trivy-gate lesson in the notes: scanning is not enforcement. Use `--fail-on high` so Grype exits non-zero and the job turns red. A scanner that always exits 0 is security theatre.

Two habits make the gate livable. First, read findings by **fix availability** (`--only-fixed`): a CVE with no fix cannot be patched today, so you track it instead of blocking. Second, record exceptions in a `.grype.yaml` ignore list with a reason and an expiry date in a comment, because "temporary" exceptions tend to live forever. **VEX** (vulnerability exploitability exchange, for example OpenVEX) is the formal way to say "this CVE exists in the component but is not reachable in our product".

<!-- simple: Grype checks the list of ingredients against known vulnerabilities. -->
<!-- deep: Matches components to vulnerability databases, with severity thresholds for gates. -->

### SLSA levels and provenance
**SLSA** (Supply-chain Levels for Software Artifacts, said "salsa") is a ladder of build integrity. **Provenance** is a signed record saying: this artifact, with this digest, was built from this repo and commit, by this workflow, on this builder.

For the SLSA v1.0 **Build track**: **L1** means provenance exists (can be unsigned and made by you). **L2** means a hosted build platform generates and signs the provenance, so a developer cannot forge it from their laptop. **L3** means the build runs in an isolated, hardened environment where the signing material is out of reach of the build steps, so even a malicious build script cannot forge provenance. Later versions of the spec add a **Source track** for repo controls such as review and protected branches. A realistic goal for a small team is L2 within a day using GitHub's artifact attestation, and L3 using the reusable `slsa-github-generator` workflow or GitHub's isolated attestation setup.

<!-- simple: SLSA is a ladder of build trust, and provenance is the record of how an artifact was built. -->
<!-- deep: Levels for build integrity; signed provenance links an artifact to its source and builder. -->

### Cosign and keyless signing
A **signature** proves a specific image digest was approved by a specific identity. **Cosign** (part of the Sigstore project) signs container images and stores the signature in the same registry next to the image.

Old way: you create a long-lived private key and guard it forever. If it leaks, every signature is suspect. **Keyless signing** removes the key. The CI job proves who it is with a short-lived OIDC token (for example, GitHub's token saying "workflow X in repo Y on branch main"). **Fulcio**, Sigstore's certificate authority, swaps that token for a certificate valid for about ten minutes, Cosign signs, and the signing event is written to **Rekor**, a public transparency log. The key is thrown away. To verify, you check the signature, the certificate **identity** (which workflow) and the **issuer** (which OIDC provider). Always sign the **digest** (`image@sha256:...`), never a tag, because tags move.

<!-- simple: A signature says who approved this exact image. -->
<!-- deep: Cosign signs digests; keyless signing uses a short-lived certificate tied to an OIDC identity. -->

### Verifying: identity matters more than the signature
A signature alone proves little: anyone can sign an image with their own identity. The security comes from **what you require** at verification. A good verification states the expected issuer and the exact workflow identity, for example "signed by the `build.yml` workflow of my repo on the `main` branch". If you accept any identity, an attacker can sign their own malicious image and pass.

Use `--certificate-identity` (exact) or `--certificate-identity-regexp` (anchored pattern, as tight as you can) with `--certificate-oidc-issuer`. Cosign can also verify **attestations**, which are signed statements about the image such as its SBOM or provenance. This is how you prove "this image has a clean SBOM scan" or "was built by our pipeline", not only "somebody signed it".

<!-- simple: A signature only means something if you check who made it. -->
<!-- deep: Verify the signer identity and issuer, not just that a signature exists. -->

### Admission policy: only signed images run
Signing is useless if nothing checks it. An **admission controller** is the cluster's front door: when someone applies a pod, the API server asks it to allow or reject the request. A policy engine such as **Kyverno** (or Sigstore's policy-controller) can require that every image from your registry carries a valid Cosign signature from your workflow identity. For the projects you depend on, the **OpenSSF Scorecard** checks habits such as reviewed changes, pinned dependencies and a security policy. Read it as a hint, not as proof.

It can also **rewrite tags to digests** (`mutateDigest`) so that what you verified is exactly what runs. Roll out in **Audit** mode first to see what would be blocked, then switch to **Enforce**. Remember the policy only covers what it matches, so also block images from registries you do not trust. And keep a documented break-glass path for emergencies, with logging.

<!-- simple: Signing is useless unless something refuses unsigned images. -->
<!-- deep: Admission controllers (Kyverno, policy controller) verify signatures before pods run. -->

### Dependency pinning and verification
Pinning means saying exactly which version, and ideally which bytes, you accept. A floating version (`^4.17.0`, `latest`, `>=2`) means your next build may install code nobody reviewed. Pin at every level: **language packages** with lock files and hashes (`pip-compile --generate-hashes`, `npm ci`), **base images** by digest (`FROM python:3.12-slim@sha256:...`), and **GitHub Actions** by full commit SHA, because an action tag is mutable and has been hijacked in real incidents.

Pinning stops silent change but also freezes you on old, vulnerable code, so pair it with a bot (Dependabot or Renovate) that proposes updates as pull requests you review and test. Add a delay on brand-new releases where your tooling supports it, since malicious versions are usually caught and pulled within days. Block install scripts you do not need (`npm ci --ignore-scripts`).

<!-- simple: Pinning says exactly which version, and ideally which bytes, you accept. -->
<!-- deep: Lockfiles, hashes, digests instead of tags, and reviewed updates. -->

### Case study: the day the security scanner stole the secrets
You hire a guard to check every bag at the door. One night somebody swaps the guard for a man in the same uniform. He still checks bags. He also copies every key he sees.

On **19 March 2026** that happened to **Trivy**, one of the most used security scanners. It is the best argument for the pinning rule you have just read.

**What happened**

1. Attackers still held a working credential from an earlier break-in, because the old keys were **not all replaced at the same moment**.
2. They moved **76 of the 77 version tags** of `aquasecurity/trivy-action` to their own code.
3. Every pipeline that said `trivy-action@0.28.0` now ran the attackers' version. **Nobody changed a line** in those pipelines.
4. The false code read secrets out of the runner's memory and searched for SSH keys, cloud credentials and `.env` files. **Then it ran the real scan**, so the job was still green.
5. The tags stayed bad for about twelve hours. A false Trivy release, 0.69.4, and false Docker images came with it. It is recorded as **CVE-2026-33634**.

**Who was safe?** Pipelines that pinned the action by its **full commit SHA** to a good commit. A tag is a label that can be moved. A commit SHA is calculated from the content, so different content has a different SHA.

```yaml
# a label that somebody else can move
- uses: aquasecurity/trivy-action@0.28.0   # bad example

# the content itself, with the version as a note for people and bots
- uses: aquasecurity/trivy-action@ed142fd0673e97e23eac54620cfb913e5ce36c25   # v0.36.0
```

Look up the SHA behind a tag yourself, and do not copy it from a blog post:

```bash
git ls-remote --tags https://github.com/aquasecurity/trivy-action v0.36.0
```

**Older versions of this hub taught `@0.28.0`.** If you copied that line, change it. If one of your pipelines ran Trivy on 19 or 20 March 2026 by tag, treat every secret it could read as stolen: replace them, check the logs, and look for a repository called `tpcp-docs` in your account.

**Four habits that make the next one boring**

- **Pin** actions from other people by full SHA, and let Dependabot propose updates.
- **Give each job little:** `permissions: contents: read`, and no deploy secrets in the scan job.
- **Use short-lived credentials** (OIDC), so that a stolen one is soon useless.
- **Replace keys all at once** after a break-in, and cancel the old ones first.

A pin is not magic. It keeps bad code just as faithfully as good code, and an action may itself download something that is not pinned. So read what you pin, and keep the job poor.

<!-- simple: A name badge can be swapped. A fingerprint cannot. Pin the fingerprint, and leave no keys lying near the guard. -->
<!-- deep: Tags in Git are movable references, and a force push replaces them silently. GitHub's immutable releases close this hole for projects that switch it on: version 0.35.0 was protected that way and was not touched. The advisory is GHSA-69fq-xp46-6x23. It also warns that some older SHA pins pulled in a second action, setup-trivy, by tag. -->

### Typosquatting and dependency confusion
**Typosquatting**: someone publishes `reqeusts` hoping you mistype `requests`. **Dependency confusion**: your company has an internal package named `acme-billing`. An attacker publishes `acme-billing` on the public registry with a huge version number. A build tool configured to look in both places picks the higher version, and the public one wins.

Defences are mostly configuration. Use **one private registry or proxy** as the only index and let it proxy public packages. In pip use `--index-url`, not `--extra-index-url`. In npm use **scoped names** (`@acme/billing`) mapped to your registry in `.npmrc`. **Reserve** your internal names on the public registry. Review every new dependency before adding it: age, maintainers, downloads, repo link. Keep lock files with hashes so a swapped file fails the install. For third-party scripts in web pages, add **Subresource Integrity** (a hash on the script tag) so the browser refuses a tampered file.

<!-- simple: Attackers rely on typos and name tricks. -->
<!-- deep: Typosquatting and dependency confusion; use private scopes, verified names and registry controls. -->

### AI models, datasets and the AIBOM
AI projects add new links: **model weights**, **datasets**, **fine-tuning scripts**, **prompts**, and **tools and MCP servers** that agents can call. Downloading a model is like running a stranger's program. Older model formats such as Python **pickle** can run code when loaded; **safetensors** stores only numbers and cannot. Datasets can be poisoned so a model behaves badly on a trigger, and a hosted model repo can be changed after you tested it.

An **AIBOM** (AI bill of materials) is the SBOM idea for AI: model name, version and hash, source and licence, training data sources, base model, evaluation results, and the code and tools around it. CycloneDX has an ML-BOM profile and SPDX 3.0 has an AI profile. Defences: prefer safetensors, pin model downloads to an exact **revision** (commit hash), keep file hashes, never enable `trust_remote_code` on unreviewed repos, scan model files, load models in a sandbox with no secrets, sign your own models, and review agent tool servers like any other dependency. Treat an agent that can install packages as a supply chain entry point and require human approval.

<!-- simple: AI projects add models and datasets to the chain. -->
<!-- deep: An AIBOM lists weights, datasets and training scripts; verify sources and formats before loading. -->

## Commands and examples
### Install Syft and Grype
Do this once on Ubuntu. Both are free single binaries; read an install script before piping it to a shell.
```bash
# Download, inspect, then run the official install scripts (installs into /usr/local/bin)
curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh -o syft-install.sh
less syft-install.sh                       # read it first
sudo sh syft-install.sh -b /usr/local/bin
curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh -o grype-install.sh
sudo sh grype-install.sh -b /usr/local/bin
syft version && grype version              # confirm both work
grype db update                            # download the vulnerability database
```

**Predict first.** Why save the install script to a file before running it?

<details><summary>Check your prediction</summary>So you can read it. Piping straight into a shell runs whatever the server sends, unseen. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>curl -o</code> saves the script and <code>less</code> opens it.
2. <code>-b /usr/local/bin</code> sets where the program goes.
3. Read the Grype script as well before running it.
4. <code>grype db update</code> fetches the vulnerability list that scans compare against.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
less syft-install.sh                       # ___ it first
```
<details><summary>Check the blanks</summary><code>read</code></details>

### Generate CycloneDX and SPDX SBOMs with Syft
Use this after every image build. One run can write several formats at once.
```bash
docker build -t myapp:test .
# Write both formats from the built image, not from the source folder
syft myapp:test -o cyclonedx-json=sbom.cdx.json -o spdx-json=sbom.spdx.json
# Quick human view of what was found
syft myapp:test -o table | head -20
# Count components by type (OS packages vs language libraries)
jq -r '.components[].type' sbom.cdx.json | sort | uniq -c
```

**Predict first.** Why make the SBOM from the built image and not from the source folder?

<details><summary>Check your prediction</summary>The image also contains the operating system packages from the base image. A source scan would miss them. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. One <code>syft</code> command writes two formats, CycloneDX and SPDX.
2. <code>-o table | head -20</code> gives a quick look.
3. The <code>jq</code> line counts components by type.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ -t myapp:test .
```
<details><summary>Check the blanks</summary><code>build</code></details>

### Answer "are we affected?" from stored SBOMs
Use this when a headline CVE lands and you have a folder of SBOMs, one per release.
```bash
# Which stored SBOMs contain openssl, and which version?
for f in sboms/*.cdx.json; do
  jq -r --arg f "$f" '.components[] | select(.name=="openssl") | "\($f) \(.name) \(.version)"' "$f"
done
# Same idea with plain grep when you only need the file list
grep -l '"name": "log4j-core"' sboms/*.cdx.json
```

**Predict first.** A flaw in openssl is announced at 9 a.m. You have 40 stored SBOMs. Do you need to pull 40 images?

<details><summary>Check your prediction</summary>No. The loop searches the stored files and prints each match with its version, in seconds. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--arg f &quot;$f&quot;</code> passes the file name into <code>jq</code>, so each result says which image it is about.
2. <code>select(.name==&quot;openssl&quot;)</code> keeps one component.
3. The <code>grep</code> depends on the exact spacing in the file, so use <code>jq</code> when accuracy matters.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
for f in sboms/*.cdx.___; do echo "$f"; done
```
<details><summary>Check the blanks</summary><code>json</code></details>

### Scan an image or SBOM with Grype and fail the build
Use this as the gate. A non-zero exit code is what makes a pipeline stop.
```bash
grype myapp:test                              # scan the image directly
grype sbom:sbom.cdx.json                      # scan the saved SBOM, no image needed
# Gate: exit non-zero if any HIGH or CRITICAL finding exists
grype sbom:sbom.cdx.json --fail-on high
echo "exit code: $?"                          # 0 = pass, non-zero = blocked
# Only show issues that already have a fix, so the list is actionable
grype sbom:sbom.cdx.json --only-fixed -o table
```

**Predict first.** The only finding is Medium. What is the exit code of the <code>--fail-on high</code> scan?

<details><summary>Check your prediction</summary>0. The gate counts High and Critical only. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The image and the saved SBOM can both be scanned.
2. <code>$?</code> must be read straight after the command, before anything else changes it.
3. <code>--only-fixed</code> shows only problems that have an update.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
grype myapp:___                              # scan the image directly
```
<details><summary>Check the blanks</summary><code>test</code></details>

### Record a justified exception in .grype.yaml
Use this sparingly. Always write why, who approved and when it expires.
```yaml
# .grype.yaml
ignore:
  # CVE-2099-0001: library not reachable, only used in an offline test tool.
  # Approved by: security lead. REVIEW BY 2027-01-31, then remove this line.
  - vulnerability: CVE-2099-0001
    package:
      name: example-lib
```

**Predict first.** The review date passes. Does Grype start reporting the issue again by itself?

<details><summary>Check your prediction</summary>No. The date is only a comment. Someone must remove the line, so add a reminder or a check. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The comments record why it is safe, who agreed and until when.
2. Naming the package as well as the CVE keeps the exception narrow.
3. The file sits in Git, so adding an exception goes through review.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- ___: CVE-2099-0001
```
<details><summary>Check the blanks</summary><code>vulnerability</code></details>

### Pin a base image by digest
Tags move; digests do not. Use this in every Dockerfile.
```bash
docker pull python:3.12-slim
# Print the immutable digest of what you just pulled
docker inspect --format='{{index .RepoDigests 0}}' python:3.12-slim
```
```dockerfile
# The tag is kept for humans, the digest is what Docker really checks
FROM python:3.12-slim@sha256:REPLACE_WITH_REAL_DIGEST
```

**Predict first.** The maintainers update <code>python:3.12-slim</code> tomorrow. Does your next build change?

<details><summary>Check your prediction</summary>Not with the digest. The digest names exact content, while the tag can point to something new. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>docker pull</code> gets the current image.
2. <code>RepoDigests</code> prints its digest, which you paste into the Dockerfile.
3. Pinning also stops security updates, so let a bot propose new digests.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ python:3.12-slim
```
<details><summary>Check the blanks</summary><code>pull</code></details>

### Pin Python and npm dependencies with hashes
Use this so a swapped or poisoned file fails the install.
```bash
# Python: compile a fully pinned file with hashes, then require them on install
pip install pip-tools
pip-compile --generate-hashes -o requirements.txt requirements.in
pip install --require-hashes -r requirements.txt

# Node: install exactly what package-lock.json says, no install scripts
npm ci --ignore-scripts
npm config set save-exact true             # future installs save exact versions
npm audit signatures                       # verify registry signatures and provenance
```

**Predict first.** You write only <code>requests</code> in <code>requirements.in</code>. How many packages end up pinned?

<details><summary>Check your prediction</summary>More than one. <code>pip-compile</code> also pins everything <code>requests</code> needs, each with its hashes. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--require-hashes</code> rejects anything not listed or changed.
2. <code>npm ci</code> installs exactly what the lockfile says and fails if it disagrees with <code>package.json</code>.
3. <code>save-exact</code> stops npm writing version ranges.
4. <code>npm audit signatures</code> checks that packages were signed by the registry.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
npm config set save-exact ___             # future installs save exact versions
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Stop dependency confusion in pip and npm
Use this so internal package names can never resolve from the public internet.
```bash
# pip: ONE index only. --extra-index-url lets the highest version win from either place.
pip install --index-url https://pypi.internal.example/simple/ -r requirements.txt
```
```ini
# .npmrc  scope your internal packages to your private registry
@acme:registry=https://npm.internal.example/
# the token comes from the environment, never from this file
//npm.internal.example/:_authToken=${NPM_TOKEN}
```

**Predict first.** Your private package <code>acme-utils</code> is version 1.2. Someone publishes a public <code>acme-utils</code> 99.0. With <code>--extra-index-url</code>, which one does pip install?

<details><summary>Check your prediction</summary>99.0, the attacker's. pip looks at both places and takes the highest version. With one <code>--index-url</code> it sees only yours. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--index-url</code> replaces the public index. Your internal index can still pass on public packages safely.
2. In npm, <code>@acme:registry</code> sends every <code>@acme</code> package to your own server.
3. Registering the scope on the public registry closes the gap from the other side.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pip install --index-url https://pypi.internal.example/simple/ -r ___.txt
```
<details><summary>Check the blanks</summary><code>requirements</code></details>

### Check a package before you add it
Use this 60-second habit before any new dependency. Look for a new name, few releases, no repo link.
```bash
pip index versions requests                # versions and release history
pip download requests --no-deps -d /tmp/chk   # fetch without installing, inspect the files
npm view express time.created maintainers repository.url dist-tags
pip install pip-audit && pip-audit -r requirements.txt   # known vulnerabilities in pinned deps
```

**Predict first.** A package was created last week, has one maintainer and a name close to a famous one. What does that suggest?

<details><summary>Check your prediction</summary>Possible typosquatting. Check the spelling and the repository link before you install. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>pip index versions</code> shows the release history.
2. <code>pip download --no-deps</code> fetches the file so you can look inside. For source packages, pip may still run build code.
3. <code>npm view</code> shows creation time, maintainers and repository.
4. <code>pip-audit</code> finds known flaws, not new malicious packages.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
pip index ___ requests                # versions and release history
```
<details><summary>Check the blanks</summary><code>versions</code></details>

### Add Subresource Integrity to a third-party script
Use this for any script loaded from a CDN. The browser blocks the file if the hash does not match.
```bash
# Compute the sha384 hash of the exact file you reviewed
openssl dgst -sha384 -binary app-helper.js | openssl base64 -A
```
```html
<!-- integrity holds the hash; crossorigin is required for SRI on cross-site files -->
<script src="https://cdn.example.com/app-helper.js"
        integrity="sha384-PASTE_HASH_HERE"
        crossorigin="anonymous"></script>
```

**Predict first.** The CDN changes the script by one character. What does the browser do?

<details><summary>Check your prediction</summary>It refuses to run it, because the hash no longer matches, and shows an error in the console. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>openssl dgst -sha384 -binary</code> makes the raw hash and <code>base64 -A</code> puts it on one line.
2. The value goes in <code>integrity</code> with the prefix <code>sha384-</code>.
3. <code>crossorigin=&quot;anonymous&quot;</code> is needed for a file from another site.
4. Point to a fixed version, because a "latest" link will break at the next release.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
openssl ___ -sha384 -binary app-helper.js | openssl base64 -A
```
<details><summary>Check the blanks</summary><code>dgst</code></details>

### Sign and verify an image with a key pair (local practice)
Use this to learn Cosign offline with a local registry. Real pipelines should use keyless (next examples). Flags differ slightly between Cosign v2 and v3, so check `cosign sign --help`.
```bash
docker run -d -p 5000:5000 --name registry registry:2    # local registry for practice
docker tag myapp:test localhost:5000/myapp:1 && docker push localhost:5000/myapp:1
DIGEST=$(docker inspect --format='{{index .RepoDigests 0}}' localhost:5000/myapp:1)

cosign generate-key-pair                    # makes cosign.key (secret) and cosign.pub
# Sign the digest. Skip the public log because this is a practice image.
cosign sign --yes --key cosign.key --use-signing-config=false --tlog-upload=false "$DIGEST"
cosign verify --key cosign.pub --insecure-ignore-tlog=true "$DIGEST"
```

**Predict first.** Why sign the digest and not the tag <code>myapp:1</code>?

<details><summary>Check your prediction</summary>A tag can be moved to another image. The digest identifies exact content, so the signature cannot end up on something else. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. A local registry on port 5000 stands in for a real one.
2. <code>RepoDigests</code> gives the digest after the push.
3. <code>cosign.key</code> is the secret half and <code>cosign.pub</code> checks signatures.
4. The <code>tlog</code> flags skip the public log, which suits practice only. Flags change between cosign versions, so check <code>cosign sign --help</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d -p 5000:5000 --name ___ registry:2    # local registry for practice
```
<details><summary>Check the blanks</summary><code>registry</code></details>

### Keyless sign and verify in GitHub Actions
Use this in the real pipeline. No key to store: the workflow identity is the credential.
```yaml
# .github/workflows/release.yml
name: release
on:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write        # push to GHCR
  id-token: write        # lets the job request an OIDC token for keyless signing
  attestations: write    # lets the job store provenance attestations
jobs:
  build-sign:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/setup-buildx-action@v4
      - id: build
        uses: docker/build-push-action@v7
        with:
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}
      - uses: sigstore/cosign-installer@v4
      - name: Sign the image digest (keyless)
        run: cosign sign --yes ghcr.io/${{ github.repository }}@${{ steps.build.outputs.digest }}
      - name: SLSA build provenance attestation
        uses: actions/attest-build-provenance@v4   # use the current major version
        with:
          subject-name: ghcr.io/${{ github.repository }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true
```
```bash
# On your laptop or in a deploy job: verify the signature AND who made it
cosign verify ghcr.io/ORG/REPO@sha256:DIGEST \
  --certificate-identity "https://github.com/ORG/REPO/.github/workflows/release.yml@refs/heads/main" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

**Predict first.** There is no private key in this workflow. What does the verifier check instead?

<details><summary>Check your prediction</summary>The identity: which workflow file, in which repository and branch, asked for the signature, confirmed by GitHub's token. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The permissions allow pushing the image, requesting a token and storing the attestation.
2. The image is built and pushed first, and its digest is passed on.
3. <code>cosign sign</code> signs that digest with a short-lived certificate.
4. On verification, <code>--certificate-identity</code> must match exactly. Without it, anyone's signature would pass.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
packages: write        # ___ to GHCR
```
<details><summary>Check the blanks</summary><code>push</code></details>

### Attach the SBOM as a signed attestation
Use this to bind the SBOM to the exact image so deploy-time checks can read it.
```bash
# Sign and attach the SBOM as an attestation of type cyclonedx
cosign attest --yes --type cyclonedx --predicate sbom.cdx.json ghcr.io/ORG/REPO@sha256:DIGEST
# Later: verify it came from your workflow and read the predicate
cosign verify-attestation --type cyclonedx ghcr.io/ORG/REPO@sha256:DIGEST \
  --certificate-identity-regexp '^https://github\.com/ORG/REPO/\.github/workflows/release\.yml@refs/heads/main$' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
# GitHub CLI can verify provenance made by actions/attest-build-provenance
gh attestation verify oci://ghcr.io/ORG/REPO@sha256:DIGEST --owner ORG
```

**Predict first.** What does a signed SBOM prove that a plain file beside the image does not?

<details><summary>Check your prediction</summary>That your workflow made it for this exact image. A plain file could be edited or belong to another build. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>attest --predicate</code> signs the SBOM and attaches it to the image digest.
2. <code>verify-attestation</code> checks the signer's identity as well as the signature.
3. <code>gh attestation verify</code> does the same for provenance made by GitHub's action.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
cosign ___ --yes --type cyclonedx --predicate sbom.cdx.json ghcr.io/ORG/REPO@sha256:DIGEST
```
<details><summary>Check the blanks</summary><code>attest</code></details>

### Kyverno policy that only admits signed images
Use this on the cluster. It rejects any pod whose image from your registry lacks your workflow's signature.
```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-signed-images
spec:
  validationFailureAction: Audit      # start with Audit, change to Enforce when clean
  webhookTimeoutSeconds: 30
  rules:
    - name: verify-cosign-keyless
      match:
        any:
          - resources:
              kinds: [Pod]
      verifyImages:
        - imageReferences:
            - "ghcr.io/ORG/*"          # only images from your registry are in scope
          mutateDigest: true           # rewrite tag to digest so what you verified is what runs
          verifyDigest: true
          required: true
          attestors:
            - entries:
                - keyless:
                    issuer: https://token.actions.githubusercontent.com
                    subject: https://github.com/ORG/REPO/.github/workflows/release.yml@refs/heads/main
                    rekor:
                      url: https://rekor.sigstore.dev
```

**Predict first.** The policy is in <code>Audit</code>. An unsigned image from your registry is deployed. Does it run?

<details><summary>Check your prediction</summary>Yes, and a violation is recorded. Fix what the report shows, then change to <code>Enforce</code>. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>imageReferences</code> limits the rule to your registry, so other images are not checked at all.
2. <code>keyless</code> names the workflow that must have signed the image.
3. <code>mutateDigest: true</code> replaces the tag with the digest, so what was checked is what runs.
4. The 30-second timeout allows for calls to the registry and the log.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
validationFailureAction: Audit      # ___ with Audit, change to Enforce when clean
```
<details><summary>Check the blanks</summary><code>start</code></details>

### Pin GitHub Actions to a commit SHA and automate updates
Use this because action tags can be moved. The comment keeps the human-readable version.
```yaml
# Dependabot keeps pinned SHAs fresh by opening reviewable pull requests
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule: { interval: weekly }
  - package-ecosystem: pip
    directory: /
    schedule: { interval: weekly }
```
```bash
# Find the full commit SHA behind an action tag, then paste it into uses:
git ls-remote https://github.com/actions/checkout refs/tags/v4
# uses: actions/checkout@<40-char-sha>  # v4.x.y
```

**Predict first.** An attacker moves an action's <code>v4</code> tag to bad code. Which workflows are safe?

<details><summary>Check your prediction</summary>Those pinned to a full commit SHA. A tag can be moved; a commit cannot change. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Dependabot opens a pull request when a new version appears, so pinned actions still get updates.
2. <code>git ls-remote</code> shows the SHA behind a tag. For annotated tags, use the line ending in <code>^{}</code>.
3. Keep the version in a comment beside the SHA for people to read.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
___: 2
```
<details><summary>Check the blanks</summary><code>version</code></details>

### Safer model downloads and a quick AIBOM
Use this before any model reaches a notebook or server. Pin the revision and prefer safetensors.
```python
from huggingface_hub import snapshot_download
import hashlib, json, pathlib

# Pin an exact commit hash (REVISION) instead of "main"; skip pickle-based files
path = snapshot_download(
    repo_id="ORG/MODEL",
    revision="REPLACE_WITH_COMMIT_SHA",
    allow_patterns=["*.safetensors", "*.json", "*.txt"],
)

# Record a hash for every file: the start of your AIBOM and your tamper check
bom = {"model": "ORG/MODEL", "revision": "REPLACE_WITH_COMMIT_SHA", "files": {}}
for p in sorted(pathlib.Path(path).rglob("*")):
    if p.is_file():
        bom["files"][p.name] = hashlib.sha256(p.read_bytes()).hexdigest()
json.dump(bom, open("aibom.json", "w"), indent=2)
# When loading with transformers: keep trust_remote_code=False (the default)
```

**Predict first.** Why allow <code>&#42;.safetensors</code> and leave out pickle files?

<details><summary>Check your prediction</summary>Loading a pickle can run code hidden in it. Safetensors holds only numbers. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. <code>revision</code> pins one commit, so the model cannot change under you.
2. <code>allow&#95;patterns</code> downloads only the listed file types.
3. The loop hashes every file, and <code>aibom.json</code> records what you have.
4. Comparing the hashes later shows whether a file was altered.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
from ___ import snapshot_download
```
<details><summary>Check the blanks</summary><code>huggingface_hub</code></details>

## Try it
### Lab 1: SBOM and a blocking scan
Goal: build an image, produce SBOMs in two formats and make Grype fail the build on serious findings.
1. Install Syft and Grype (see the install example). Create a folder `supply-lab` with a `Dockerfile` that says `FROM python:3.9` and `RUN pip install flask==2.0.1`, then `docker build -t lab:old .`.
2. Run `syft lab:old -o cyclonedx-json=sbom.cdx.json -o spdx-json=sbom.spdx.json`.
3. Run `grype sbom:sbom.cdx.json --fail-on high; echo "exit: $?"`.
4. Change the Dockerfile to `FROM python:3.12-slim` with `flask==3.0.3`, rebuild as `lab:new`, make a new SBOM and scan again.
**Verify:** `ls sbom.*` shows both files, `jq '.components | length' sbom.cdx.json` prints a number above 0, the old image prints `exit:` followed by a non-zero number, and the new image shows far fewer findings (it may exit 0).

### Lab 2: "Are we affected?" search
Goal: answer a vulnerable-library question from stored SBOMs without scanning anything.
1. Make a folder `sboms/` and save the SBOMs of `lab:old` and `lab:new` into it as `old.cdx.json` and `new.cdx.json`.
2. Pick a library both images contain, for example `werkzeug` or `pip`.
3. Write a loop with `jq` that prints the file name and version of that library for each SBOM.
4. Find which file contains an older version and say which image must be rebuilt.
**Verify:** the loop prints two lines like `sboms/old.cdx.json werkzeug 2.0.x` and `sboms/new.cdx.json werkzeug 3.0.x`, and you can name the image that needs rebuilding in one sentence.

### Lab 3: Pin it, then break it on purpose
Goal: see a hash-pinned install reject a tampered file and a typosquat-style name get caught by review.
1. Create `requirements.in` containing `requests`. Run `pip install pip-tools`, then `pip-compile --generate-hashes -o requirements.txt requirements.in`.
2. Install in a fresh venv: `python3 -m venv v && . v/bin/activate && pip install --require-hashes -r requirements.txt`.
3. Open `requirements.txt`, change one character inside a `--hash=sha256:` value, and run the install again in a new venv.
4. Run `pip index versions reqeusts` and compare its release history and details to `requests`. Write down three signals that make a package look suspicious.
**Verify:** step 2 ends with `Successfully installed`, step 3 fails with an error containing `THESE PACKAGES DO NOT MATCH THE HASHES`, and your list from step 4 mentions at least age, maintainer or release count.

### Lab 4: Sign an image and prove who signed it
Goal: practise sign and verify locally, including a failed verification for the wrong identity.
1. Start the practice registry: `docker run -d -p 5000:5000 --name registry registry:2`. Push `lab:new` as `localhost:5000/lab:1` and store its digest in `DIGEST`.
2. Run `cosign generate-key-pair` (choose a password) and sign the digest with `--key cosign.key --use-signing-config=false --tlog-upload=false`.
3. Verify with `cosign verify --key cosign.pub --insecure-ignore-tlog=true "$DIGEST"`.
4. Generate a second key pair in another folder and try to verify with that other `cosign.pub`.
5. Push a changed image to the same tag and check what happens when you verify the old digest versus the tag.
**Verify:** step 3 prints a JSON block containing `"critical"` and exits 0 (`echo $?` prints 0), step 4 prints an error such as `no matching signatures` and exits non-zero, and you can explain why verifying by digest is safer than by tag.

### Lab 5: Capstone, one app through the signed pipeline to a cluster that says no
Goal: take your running project app from commit to a cluster that only accepts your signed image.
1. Put the app and its Dockerfile in a GitHub repo. Use the keyless workflow from the examples (build, push to GHCR, Cosign keyless sign, provenance attestation). Add a Syft step and a Grype `--fail-on high` step before signing.
2. Push to `main`. Open the workflow run and confirm all steps are green.
3. On your laptop, run `cosign verify` with the exact workflow identity and issuer, then `gh attestation verify oci://... --owner YOU`.
4. Create a cluster: `kind create cluster --name supply`. Install Kyverno with Helm (`helm repo add kyverno https://kyverno.github.io/kyverno/ && helm install kyverno kyverno/kyverno -n kyverno --create-namespace`). Apply the `require-signed-images` policy with `validationFailureAction: Enforce` and your repo identity.
5. Run your signed image: `kubectl run ok --image=ghcr.io/YOU/REPO@sha256:DIGEST`. Then try an unsigned one from the same registry path (push any extra image there without signing).
6. Delete the cluster to free memory: `kind delete cluster --name supply`.
**Verify:** `cosign verify` prints JSON and exits 0; `kubectl get pod ok` shows `Running`; the unsigned image is rejected with a message containing `image verification failed` or `no signatures found`, and `kubectl get pod bad` returns `NotFound`.

## Common mistakes
- **Scan is green but vulnerable images still ship** — the scanner step exits 0 so it never blocks → use `--fail-on high` (Grype) or `exit-code: 1` with severity filters (Trivy) and confirm the deploy job `needs` the scan job.
- **SBOM is missing half the software** — it was generated from `package.json` or `requirements.txt` only → generate it from the built image so OS packages and copied files are included.
- **Image verifies, but a different image runs** — you signed or verified a mutable tag such as `latest` → sign and deploy by digest and use `mutateDigest: true` in the policy.
- **Anything signed by anyone passes** — verification checks only that a valid signature exists → always require `--certificate-identity` and `--certificate-oidc-issuer`, with a tightly anchored regexp if you must use a pattern.
- **Keyless signing fails in CI with "no OIDC token"** — the job lacks `permissions: id-token: write` → add it at job level, and note that pull requests from forks do not get this token by design.
- **Signing key leaked or lost** — a long-lived key was stored as a CI secret or on a laptop → switch to keyless so no key exists, and rotate trust by changing the expected identity.
- **Policy blocked the whole cluster, including system pods** — enforced before testing and matched every namespace → run in Audit first, scope `imageReferences` to your registry and exclude system namespaces explicitly.
- **Install pulls an unexpected package** — `--extra-index-url` or an unscoped internal name let the public registry win → one index only, scoped npm names and reserved public names.
- **Build breaks after pinning, then people unpin everything** — pins were added without an update process → add Dependabot or Renovate so updates arrive as small reviewable pull requests.
- **Pinned `uses: actions/foo@v4` still got hijacked** — tags are movable → pin to a full commit SHA and let Dependabot update it.
- **"Temporary" scanner exception is still there a year later** — no owner or expiry → write reason, approver and review date next to every ignore and fail the build when it expires.
- **Secret appears in logs although the variable is masked** — masking only hides the value in output, and a changed script can still send it elsewhere → scope secrets per environment and branch, protect branches and CI files, and use OIDC instead of stored cloud keys.
- **Model file loaded and something ran** — an untrusted pickle or `trust_remote_code=True` executed code on load → use safetensors, pin the revision, load in a sandbox with no credentials.

## Security notes
- Treat the build system as production: separate runners per environment, ephemeral runners where possible, least-privilege tokens, no default admin accounts, and branch protection plus review on pipeline files.
- Never store long-lived signing keys or cloud keys as CI secrets. Prefer OIDC and keyless signing, and scope `id-token: write` only to jobs that need it.
- Sign by digest, verify by digest, and pin the verifier to an exact workflow identity and issuer. Rekor logs make forged signings detectable after the fact; monitor them for your identity if you can.
- Enforce at admission, not just in CI. A control that runs only in the pipeline can be bypassed by anyone who can deploy directly to the cluster.
- Roll policies out as Audit, then Enforce, and keep a logged break-glass process. Restrict who can edit admission policies and exemptions.
- Generate and store an SBOM for every release, keep them for as long as the release could still run, and re-scan stored SBOMs on a schedule against fresh vulnerability data.
- Pin everything that is fetched at build time (packages, base images, actions) and use update bots to keep pins current. Disable install scripts when you do not need them.
- Use one private registry or proxy as the sole package source. Scope internal names, reserve them publicly, and review new dependencies for age, maintainers and repository link.
- Keep source secure first: private repositories by default, scoped short-lived tokens, secret scanning on every repo, and rotate anything ever committed, because deleting a commit does not remove it from history.
- For AI: prefer safetensors, pin model and dataset revisions, keep hashes in an AIBOM, never enable remote code execution on unreviewed repos, sandbox model loading, and require human approval before an agent installs packages or adds tool servers.
- An SBOM and a signature show origin and contents, not safety. They complement vulnerability scanning, code review and runtime monitoring; they do not replace them.

## Interview questions
**Q:** What is an SBOM and why keep one?
**A:** A software bill of materials is a machine-readable list of every component in an artifact. When a new CVE appears, you search stored SBOMs to find affected services without rebuilding anything.

**Q:** CycloneDX versus SPDX: how do you choose?
**A:** CycloneDX is lean and security-oriented (ECMA-424); SPDX comes from licence compliance (ISO/IEC 5962). Both are accepted by most tools, so pick one as the house format and export the other when a customer asks.

**Q:** Does an SBOM tell you which vulnerabilities you have?
**A:** No. It is an inventory. A scanner such as Grype matches that inventory against vulnerability data, and a VEX document can state which findings are not actually exploitable.

**Q:** How do you make a vulnerability scan block a release?
**A:** Make the scanner exit non-zero on a chosen severity, for example `grype --fail-on high`, and make the deploy job depend on the scan job. A scanner that always exits 0 only reports.

**Q:** Explain SLSA levels in simple terms.
**A:** L1 means build provenance exists, L2 means a hosted builder signs it so you cannot forge it locally, and L3 means the build is isolated so even malicious build steps cannot forge it. Each level raises how hard it is to tamper without detection.

**Q:** What is provenance and how is it different from a signature?
**A:** Provenance is a signed statement of how an artifact was built: source repo, commit, workflow and builder. A signature says an identity approved a digest; provenance explains where the digest came from.

**Q:** What is keyless signing and why is it better than a key pair?
**A:** The CI job proves its identity with a short-lived OIDC token, Fulcio issues a certificate valid for minutes, Cosign signs, and the event goes to Rekor. There is no long-lived private key to steal or lose.

**Q:** A teammate says "the image is signed, so it is safe." Respond.
**A:** Signed only means someone with some identity approved it. You must verify the identity and issuer you expect, and a trusted pipeline can still ship a vulnerable or malicious dependency. Signing proves origin, not quality.

**Q:** Why sign the digest instead of the tag?
**A:** A tag can be repointed to different contents at any time, while a digest is a hash of the content. A signature on the digest binds to exactly those bytes.

**Q:** How does the cluster enforce "only signed images run"?
**A:** An admission controller such as Kyverno or policy-controller intercepts pod creation, checks the Cosign signature and identity, and rejects non-compliant pods. Start in Audit mode, then switch to Enforce.

**Q:** Explain dependency confusion and how to prevent it.
**A:** A public package with the same name as your internal one and a higher version gets chosen by a tool that searches both sources. Use a single private index or proxy, scoped names and reserve your names publicly.

**Q:** What is typosquatting and what habits reduce the risk?
**A:** Publishing a package with a name that mimics a popular one. Copy names from official docs, review age, maintainers and repository link before adding, use lock files with hashes and run a dependency audit.

**Q:** Scenario: a log library CVE is announced at 9 am. What do you do?
**A:** Search the stored SBOMs for the library to list affected images, rank them by exposure, patch and rebuild those, then re-scan and deploy through the signed pipeline. Record the outcome so the next incident is faster.

**Q:** Scenario: your CI job is compromised. What limits the damage?
**A:** Separate runners per environment, short-lived OIDC credentials instead of stored keys, scoped secrets, protected branches and an admission policy that only trusts your exact workflow identity. Then rotate secrets and review Rekor entries for your identity.

**Q:** Why pin GitHub Actions to a commit SHA?
**A:** Tags such as `v4` are mutable, so a compromised action repo can change what runs in your pipeline. A full SHA is immutable; use Dependabot to update it deliberately.

**Q:** What extra supply chain risks do AI models add, and what is an AIBOM?
**A:** Model files can run code on load (pickle), repos can change after testing, and datasets can be poisoned. An AIBOM records model version and hash, sources, licences, training data and evaluations, and pairs with safetensors, pinned revisions and sandboxed loading.

## Quiz
### What does an SBOM give you?
- [ ] A list of CVEs that are exploitable in production
- [x] A searchable inventory of components inside an artifact
- [ ] A cryptographic signature on the build
- [ ] Automatic patching of old libraries
> An SBOM is an inventory; scanners and signatures are separate steps.

### Which command makes Grype fail a pipeline on serious findings?
- [ ] `grype myapp:test --quiet`
- [ ] `grype myapp:test -o json`
- [x] `grype myapp:test --fail-on high`
- [ ] `grype db update`
> `--fail-on` sets the severity at which Grype exits non-zero, which is what turns the job red.

### In SLSA Build track terms, what separates L2 from L1?
- [ ] L2 requires two reviewers on every pull request
- [ ] L2 requires a private registry
- [x] L2 has provenance generated and signed by a hosted build platform
- [ ] L2 requires zero known vulnerabilities
> L1 only needs provenance to exist; L2 needs the hosted builder to produce and sign it so it cannot be forged locally.

### What replaces the long-lived private key in Cosign keyless signing?
- [ ] A password stored in the registry
- [x] A short-lived certificate issued from an OIDC identity token
- [ ] The image tag
- [ ] A shared team key in the CI secrets
> Fulcio exchanges the CI job's OIDC token for a certificate valid for minutes, so there is no key to keep.

### What must a good Cosign verification check besides "a signature exists"?
- [ ] The image size
- [ ] The registry hostname only
- [x] The expected certificate identity and OIDC issuer
- [ ] The number of image layers
> Anyone can sign with their own identity, so you must require the specific workflow identity and issuer.

### Why should you sign and deploy by digest rather than by tag?
- [ ] Digests are shorter to type
- [ ] Tags cannot be pulled by Kubernetes
- [x] Tags can be repointed, but a digest identifies exact content
- [ ] Digests are encrypted
> A signature on a digest binds to specific bytes; a tag may later point somewhere else.

### What is the right way to introduce an admission policy that requires signed images?
- [ ] Enforce immediately in production
- [x] Run in Audit mode first, fix the findings, then switch to Enforce
- [ ] Apply it only to a single pod
- [ ] Disable it for all system namespaces and your own
> Audit shows what would be blocked without breaking workloads, so Enforce does not cause an outage.

### Which pip option helps cause dependency confusion?
- [ ] `--require-hashes`
- [ ] `--index-url` pointing to your private proxy
- [x] `--extra-index-url` adding the public index next to the private one
- [ ] `--no-deps`
> With two indexes, pip can pick the highest version from either, so a public lookalike can beat your internal package.

### Which model file format avoids running code at load time?
- [ ] pickle
- [ ] A Python script shipped with the repo
- [x] safetensors
- [ ] Any file loaded with `trust_remote_code=True`
> Safetensors stores tensors only, while pickle and remote-code loaders can execute arbitrary code.

### Why pin a GitHub Action to a full commit SHA?
- [ ] It makes the workflow run faster
- [x] Tags are mutable and can be moved to malicious code, a SHA cannot
- [ ] Actions refuse to run with version tags
- [ ] It removes the need for permissions
> A full commit hash is immutable, so the code that runs cannot be silently swapped.

### A signed image from your own pipeline is deployed. What risk does the signature NOT remove?
- [ ] That someone replaced the image after signing
- [x] That your build included a vulnerable or malicious dependency
- [ ] That the image digest changed in the registry
- [ ] That an unsigned image is deployed from your registry path
> Signing proves origin and integrity, not that the contents are free of bad dependencies; that is the job of scanning and review.

### Recall (Docker): what identifies an image exactly?
- [ ] Its tag
- [x] Its digest
- [ ] Its colour
- [ ] Its size
> A digest is immutable.

### Recall (DevSecOps): what does SCA check?
- [ ] Network speed
- [ ] UI colours
- [ ] Commit messages
- [x] Dependencies for known CVEs
> SCA scans libraries.

### Recall (Secrets): why prefer OIDC to long-lived keys?
- [ ] Faster disk
- [ ] Less code
- [x] Short-lived, no stored secret
- [ ] Cheaper
> Temporary identity is safer.

## Cheat sheet
| Command / term | What it does |
|---|---|
| SBOM | Machine-readable inventory of components in an artifact |
| CycloneDX | Security-focused SBOM format (ECMA-424) |
| SPDX | Licence-and-compliance SBOM format (ISO/IEC 5962) |
| `syft IMG -o cyclonedx-json=f.json` | Writes a CycloneDX SBOM from an image |
| `syft IMG -o spdx-json=f.json` | Writes an SPDX SBOM from an image |
| `grype IMG` | Scans an image for known vulnerabilities |
| `grype sbom:f.json` | Scans a saved SBOM with no image needed |
| `grype ... --fail-on high` | Exits non-zero at HIGH or above, so it gates the pipeline |
| `grype ... --only-fixed` | Shows only findings that have a fix available |
| `.grype.yaml` ignore | Documented, expiring exception list |
| VEX | Statement that a CVE is present but not exploitable in your product |
| Provenance | Signed record of source, builder and workflow that made an artifact |
| SLSA L1 / L2 / L3 | Provenance exists / signed by hosted builder / hardened isolated build |
| `cosign sign --yes IMG@DIGEST` | Signs a digest; keyless when run in CI with an OIDC token |
| `cosign verify ... --certificate-identity ... --certificate-oidc-issuer ...` | Checks signature plus who signed and with which provider |
| `cosign attest --type cyclonedx --predicate f IMG` | Attaches a signed SBOM attestation |
| `cosign verify-attestation` | Verifies and reads a signed attestation |
| `gh attestation verify oci://IMG --owner ORG` | Verifies GitHub-generated provenance |
| Fulcio / Rekor | Sigstore certificate authority / public transparency log |
| `permissions: id-token: write` | Lets a job request an OIDC token for keyless signing |
| Kyverno `verifyImages` | Admission rule that rejects unsigned or wrongly signed images |
| `mutateDigest: true` | Rewrites tags to digests so verified equals deployed |
| `FROM image@sha256:...` | Pins a base image to exact content |
| `pip-compile --generate-hashes` | Creates a fully pinned requirements file with hashes |
| `pip install --require-hashes` | Fails the install if any file hash differs |
| `npm ci --ignore-scripts` | Installs exactly the lock file with no install scripts |
| `--index-url` vs `--extra-index-url` | Single trusted index vs a dependency-confusion risk |
| Subresource Integrity | Hash on a script tag so the browser rejects tampered files |
| safetensors / AIBOM | Code-free model format / inventory of model, data and tooling |

## Go deeper
- TryHackMe DevSecOps path, CI/CD and Build Security walkthroughs — SolarWinds as a build-system case, runner isolation, source access control and CI secret scoping.
- TryHackMe DevSecOps path, Dependency Management walkthrough — transitive dependencies, Log4Shell, supply chain attacks and Subresource Integrity.
- Vulnerable Docker Image Passed CI/CD Pipeline (DevSecOps video) — why scanning without an exit-code gate is not enforcement, and how upgrading the base image cuts findings.
- DevSecOps Masterclass 2026 syllabus (SBOM and supply chain, Syft and Grype, Cosign, Kyverno policy-as-code, LLM security) — topic list this lesson follows; titles only, no transcript quoted.
- https://docs.sigstore.dev/ — Cosign, Fulcio and Rekor, keyless signing and verification.
- https://slsa.dev/ — SLSA levels, provenance format and the Build and Source tracks.
- https://kyverno.io/docs/ — `verifyImages` and image validation policies.
- https://github.com/anchore/syft — Syft usage and supported formats (Grype lives in the anchore GitHub organisation too).
- https://cyclonedx.org/ — CycloneDX specification, including the ML-BOM profile for AI.
