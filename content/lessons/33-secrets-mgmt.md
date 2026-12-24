---
id: secrets-mgmt
title: Secrets Management & Zero Trust
group: DevSecOps Track
order: 33
level: intermediate → advanced
time: 10h
summary: How to keep passwords, tokens and API keys out of code, stop trusting anything by default, and replace long-lived keys with short-lived ones that expire on their own.
clear: true
---
## Overview
A **secret** is any value that proves identity or unlocks access: a database password, a cloud key, a GitHub token, a TLS private key, an LLM API key. Secrets management is the set of habits and tools that keep those values out of Git, out of images and out of logs, hand them only to the workloads that need them, and make them expire or rotate so that a leak has a short life. **Zero trust** is the mindset behind it: no network location, no pipeline and no person is trusted just because it is "inside". Every request proves who it is and is checked against a policy.

In the pipeline this topic touches every stage. At **code** time a Gitleaks pre-commit hook blocks a credential before it enters history. At **CI** time a required secret scan and OIDC federation replace long-lived keys. At **deploy** time External Secrets Operator pulls values from a vault into Kubernetes so Git only holds references. At **run** time dynamic secrets give each workload its own credential that dies in minutes. After an incident, a rotation playbook turns a leak into a non-event. A newer part of the job is protecting the keys and tokens that AI agents and LLM apps use.

After this lesson you will be able to: explain zero trust and why secrets are the real target; scan a repo and its history with Gitleaks and enforce it locally and in CI; run a free HashiCorp Vault or OpenBao dev server and store, read and scope secrets; generate dynamic database credentials that expire; sync secrets into Kubernetes with External Secrets Operator; authenticate GitHub Actions to a cloud or Vault with OIDC and no stored key; run a clean rotation after a leak; and give an AI agent only the narrow, revocable credentials it needs. Everything here is defensive and runs on Ubuntu with 16 GB RAM using free tools.

**You will be able to:**
- Say what counts as a secret and why Git remembers it.
- Block, detect and rotate leaked secrets.
- Use Vault or OpenBao, dynamic secrets and External Secrets Operator.
- Use OIDC for keyless CI and protect keys used by AI agents.

**Before you start:** You know Git ([Git](#git)), CI/CD ([CI/CD](#cicd)) and Kubernetes Secrets ([Kubernetes Security](#k8s-security)).

## Why it matters
**Before:** a password sits in `.env`, gets pasted into a pull request, and lives forever in Git history. A cloud key was created two years ago, is shared by five people and the pipeline, and nobody knows who last used it. The app is not hacked through a clever exploit; someone simply finds the key. **After:** nothing durable is in the repo. Developers are blocked from committing secrets, the pipeline proves its identity with a signed token and receives credentials that last ten minutes, apps get per-pod database users that vanish, and every access is logged. If something leaks anyway, the blast radius is small and the fix is a button, not a crisis.

**Real-world example:** in a well-known class of incidents, a developer pushes a cloud access key to a public repository by accident. Automated bots that watch public commits find it within minutes, and the account is used to start expensive compute before anyone notices. Deleting the commit does not help, because the key was already copied. The teams that recover quickly are the ones that revoke the key at once, check the access logs, and had least-privilege keys in the first place. The slogan from the DevSecOps courses behind this lesson sums it up: your app is usually not hacked, your secrets are.

## Diagram
```mermaid
flowchart LR
    Dev[Developer] -->|commit| Hook[Gitleaks pre-commit]
    Hook -->|clean code| Git[Git repo]
    Git --> CI[CI job]
    CI -->|OIDC token| Vault[Vault or OpenBao]
    Vault -->|short-lived creds| CI
    Vault -->|dynamic DB creds| App[App pod]
    Vault --> ESO[External Secrets Operator]
    ESO -->|creates| K8s[K8s Secret]
    K8s --> App
    App --> DB[(Database)]
    Vault -.->|audit log| Log[Audit trail]
```

## Core concepts
### What counts as a secret
Think of a secret as a house key, not a fact about the house. Passwords, API keys, cloud access keys, database connection strings with passwords, private keys, signing keys, session cookies, CI tokens and LLM provider keys are all secrets. A hostname or a port number is configuration, not a secret. The test is simple: if someone who found this value could act as you or read your data, it is a secret. Secrets also hide in unexpected places: Terraform state files, Docker image layers, shell history, CI logs, crash dumps, Slack messages and screenshots. Example: `DB_PORT=3306` is config, `DB_PASSWORD=...` is a secret, and a Terraform `.tfstate` that contains the password is also a secret file.

<!-- simple: A secret is like a house key: whoever holds it gets in. -->
<!-- deep: Passwords, API keys, tokens, certificates and connection strings. -->

### Zero trust in plain words
The old model is a castle and moat: once you are inside the network you are trusted. Zero trust says trust is a weakness, so never trust and always verify. Every request is authenticated (who are you), authorised (are you allowed this exact thing), and judged on context (device, location, time). The pieces are a policy engine that decides, an enforcement point that obeys, and micro-segmentation so one breached workload cannot roam. For secrets this means: no shared admin key, no "internal so it is fine" database password, short-lived identity-based credentials, and least privilege everywhere. Example: a pod reaches the database only if its identity is allowed, not because it sits on the same network.

<!-- simple: Zero trust means being inside the network earns no trust. -->
<!-- deep: Verify every request by identity and context. -->

### Git never forgets
Git stores every commit forever, and clones and forks copy it. A secret that was ever committed must be treated as compromised, even if you delete the file in the next commit or rewrite history. Rewriting history is cleanup for tidiness, not a fix, because someone may already hold a copy and scrapers read public pushes within minutes. The only real fix is to revoke and rotate the secret. This is why prevention matters more than cleanup: a block at commit time costs ten seconds, a leak found later costs a rotation, a review and sometimes a notice to customers. Example: committing `AWS_SECRET_ACCESS_KEY` and then running `git revert` leaves the key in the old commit.

<!-- simple: Git keeps every commit, and clones copy it. A committed secret must be treated as stolen. -->
<!-- deep: Deleting it in a later commit does not remove it from history; rotate it. -->

### Gitleaks: pre-commit and CI
Gitleaks is a free open-source scanner that matches patterns and entropy for hundreds of credential types, in files and in Git history. (Yelp's **detect-secrets** is a good alternative for an old repo: it saves a baseline of what is already there and complains only about new ones.) Use it in layers, weakest to strongest. A `.gitignore` stops known files such as `.env` and `*.pem`. A pre-commit hook scans staged changes on the laptop, but it is local and can be skipped with `--no-verify`. A server-side control (GitHub push protection) catches pushes. A required CI check cannot be skipped and is the real gate. Write a `.gitleaks.toml` to add company-specific rules or to allow known false positives, never to hide real findings. Example: the same fake token is stopped by the hook, and if the hook is skipped, the pull request check turns red.

<!-- simple: Gitleaks scans commits for credentials before and after they reach the server. -->
<!-- deep: Pre-commit hook plus a CI check for history. -->

### Kubernetes Secrets are only encoded
A Kubernetes Secret looks protected, but by default its values are only base64 encoded, which is reversible with one command, and stored in etcd. Encoding is not encryption. Anyone with `get secret` rights, or with a copy of the manifest in Git, can read the value. Real protection comes in layers: enable encryption at rest for etcd (a key you hold, or a KMS provider), lock down RBAC so developers cannot `get` or `list` secrets they do not need, mount secrets as files instead of environment variables where you can, and do not store the real value in Git at all. Env vars are fixed when the container starts; mounted files refresh after a delay. Example: `kubectl get secret db -o jsonpath='{.data.password}' | base64 -d` prints the password.

<!-- simple: A Kubernetes Secret is only encoded, not safe by itself. -->
<!-- deep: Base64 is reversible; add encryption at rest, RBAC and external stores. -->

### Vault and OpenBao
HashiCorp Vault is a secrets server: it stores secrets encrypted, authenticates callers, applies policies, and writes an audit log. OpenBao is an open-source community fork of Vault (hosted by the Linux Foundation) that keeps the same API and workflow, with the CLI named `bao`; the examples here work with either, so pick the one whose licence suits you. The main objects are **secrets engines** (what produces or stores secrets, such as `kv` or `database`), **auth methods** (how callers prove identity: token, JWT/OIDC, Kubernetes), **policies** (which paths a token may read), and **tokens** with a TTL. The **dev server** runs in memory and is pre-unsealed with a known root token: perfect for learning, never for real data. Example: `vault kv put secret/app password=...` stores, `vault kv get` reads.

<!-- simple: Vault is a locked safe with a logbook and rules about who opens it. -->
<!-- deep: A secrets server with authentication, policy, encryption and audit; OpenBao is the open fork. -->

### Dynamic secrets and short TTLs
A static secret is a spare key under the doormat: it works until someone changes the lock, usually never. A dynamic secret is a hotel key card made when you check in and dead after checkout. The app asks Vault for database credentials, Vault creates a brand-new database user with a TTL such as five minutes, hands it over, and deletes the user when the lease expires or is revoked. Each workload has its own identity, so logs show who did what, and a leaked credential is useless soon. The same idea works for cloud keys. Rule of thumb: the shorter the life, the smaller the leak. Example: `vault read database/creds/app` returns a username like `v-token-app-xyz` valid for 5 minutes.

<!-- simple: A static secret is a spare key under the mat. A dynamic one is made on demand and expires. -->
<!-- deep: Short TTLs and per-use credentials limit the damage of a leak. -->

### External Secrets Operator
Kubernetes apps want Kubernetes Secrets, but Git must not hold the values. External Secrets Operator (ESO) is a controller that closes the gap. You commit an `ExternalSecret` that says "fetch this key from that store", plus a `SecretStore` that says where the store is and how to log in. ESO reads the value from Vault, AWS Secrets Manager, GCP, Azure and others, and creates and refreshes a normal Secret. Git holds only references, never values, and if someone deletes the Secret, ESO recreates it. Rotation happens at the source and flows in on the next refresh interval. Example: change the password in Vault and, within `refreshInterval`, the pod's Secret has the new value. Pods that read env vars still need a restart.

<!-- simple: ESO fetches secrets from a vault and creates Kubernetes Secrets without storing values in Git. -->
<!-- deep: ExternalSecret and SecretStore objects that sync on a schedule. -->

### OIDC keyless CI
Long-lived cloud keys in CI settings are visible to many people, rarely rotated, and cannot be traced to a person. OIDC removes them. For every job the CI platform, for example GitHub Actions, issues a short-lived signed identity token that says which repository, branch and environment is running. Your cloud (or Vault) has a trust rule: if the token is signed by GitHub and the claims match this repo and branch, hand over temporary credentials. Nothing durable is stored in repo settings. In GitHub Actions the job must request `permissions: id-token: write`. The important detail is the trust rule: narrow it to one repo and branch or environment, never `repo:*`. Example: the deploy role only trusts `repo:me/app:ref:refs/heads/main`.

<!-- simple: OIDC lets CI prove who it is for temporary access, so no long-lived key is stored. -->
<!-- deep: The cloud trusts the CI provider's signed token and issues short credentials. -->

### Rotation after a leak
When a secret leaks, speed and order matter more than neat history. First revoke or disable the credential so it stops working, then issue a new one and deploy it, then investigate what the old one did, and only then clean up history and write the lessons. Do not delete the commit first and feel safe. Check provider access logs (for example CloudTrail) for the window between leak and revoke. Look for the same secret in other repos, images, CI logs and chat. Afterwards, ask why it leaked: missing hook, missing CI gate, too-powerful key, or no expiry. Example: a leaked token is disabled in a minute, replaced in ten, and the post-incident fix is a short-lived OIDC credential instead of a token.

<!-- simple: When a secret leaks, cut it off first, then clean up. -->
<!-- deep: Revoke, rotate, investigate use, then fix history and prevent repeats. -->

### Secrets for AI agents and API keys
AI agents are new places for old mistakes. An LLM API key pasted into a prompt, an MCP server config committed to Git, or a tool that echoes environment variables into the model's context all leak secrets. Treat the agent as an untrusted, helpful intern. Give it its own key (never your personal one), scoped to the least it needs, with a spending cap and an expiry. Load keys from a secret manager or environment at runtime, never from the repo or the prompt. Keep secrets out of model context and logs, redact them in tool output, and put a human approval step in front of risky actions. Remember that text the agent reads can try to steer it, so its permissions must be small enough that being steered is not a disaster. Example: a coding agent gets a read-only token for one repo that expires in an hour.

<!-- simple: AI agents leak keys the same way people do, only faster. -->
<!-- deep: Never paste keys into prompts or commit MCP configs with tokens; use scoped, short-lived keys. -->

## Commands and examples
### Install Gitleaks and scan a repo
Run this when you want to check a project, including its whole history, for committed secrets. Gitleaks 8.19 and later use `git` and `dir` subcommands; the older `detect` command still works but is deprecated.
```bash
# Install the Linux release: download the tarball from https://github.com/gitleaks/gitleaks/releases
# then unpack it and put the binary on your PATH
tar xzf gitleaks_*_linux_x64.tar.gz gitleaks
sudo install -m 0755 gitleaks /usr/local/bin/gitleaks
gitleaks version

cd ~/projects/myapp
gitleaks git -v .            # scan every commit in the history, verbose
gitleaks dir .               # scan files on disk, ignoring history
gitleaks git --staged -v .   # scan only what is staged for the next commit
# Older versions: gitleaks detect -v   and   gitleaks protect --staged
```

**Predict first.** A key was committed last month and deleted the next day. Which scan finds it?

<details><summary>Check your prediction</summary><code>gitleaks git</code>, because it reads every commit. <code>gitleaks dir</code> sees only the files on disk now. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>tar</code> unpacks the binary, and <code>install -m 0755</code> puts it on the PATH.
2. <code>--staged</code> scans only what the next commit would contain, which is fast enough for a hook.
3. Older releases used <code>detect</code> and <code>protect</code> for the same jobs.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
tar xzf ____*_linux_x64.tar.gz gitleaks
```
<details><summary>Check the blanks</summary><code>gitleaks</code></details>

### Block secrets with a pre-commit hook
Use the pre-commit framework so the hook is installed the same way for everyone. Hooks in `.git/hooks` are not shared by cloning, so keep the config file in the repo and make each person run `pre-commit install`.
```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.2          # pin a release tag; refresh with: pre-commit autoupdate
    hooks:
      - id: gitleaks
```
```bash
pip install --user pre-commit        # or: pipx install pre-commit
pre-commit install                   # writes .git/hooks/pre-commit
pre-commit run --all-files           # test it on the whole repo once
```

**Predict first.** The hook blocks your commit. Has the secret leaked?

<details><summary>Check your prediction</summary>No. The commit was never made, so nothing entered the history. Remove the secret and commit again. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The YAML names the tool and its version.
2. <code>pre-commit install</code> connects it to Git in this clone.
3. <code>run --all-files</code> checks the whole project once, because the hook sees only new changes.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
rev: v8.24.2          # pin a release tag; ___ with: pre-commit autoupdate
```
<details><summary>Check the blanks</summary><code>refresh</code></details>

### Tune Gitleaks with a config file
Put a `.gitleaks.toml` at the repo root to extend the default rules, add one of your own, and allow a documented false positive. Keep allowlists narrow and reviewed.
```toml
# .gitleaks.toml
title = "team gitleaks config"

[extend]
useDefault = true            # keep all built-in rules

[[rules]]
id = "internal-service-token"
description = "Token format used by our internal services"
regex = '''svc_[A-Za-z0-9]{32}'''
keywords = ["svc_"]          # speeds up matching

[allowlist]
description = "test fixtures that hold fake values"
paths = ['''tests/fixtures/.*''']
regexes = ['''svc_FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE''']
```

**Predict first.** What would be lost if you left out <code>useDefault = true</code>?

<details><summary>Check your prediction</summary>All the built-in rules. Only your one rule would run, and AWS or GitHub keys would pass. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The custom rule describes your token format: <code>svc&#95;</code> and 32 letters or digits.
2. <code>keywords</code> lets gitleaks skip text that does not contain <code>svc&#95;</code>, which is faster.
3. The allowlist ignores test fixtures and one known fake value. Keep it narrow, because it is also a place for real leaks to hide.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
useDefault = ___            # keep all built-in rules
```
<details><summary>Check the blanks</summary><code>true</code></details>

### Scan secrets in GitHub Actions
A required CI check is the gate nobody can skip. The workflow file must live in `.github/workflows/`. `fetch-depth: 0` pulls the full history so the scan sees every commit.
```yaml
# .github/workflows/secrets.yml
name: secrets-scan
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read             # least privilege for the built-in token
jobs:
  gitleaks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0     # full history, not just the last commit
      - uses: gitleaks/gitleaks-action@v2   # organisation repos need a free licence key
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # built in, nothing to create
# No licence? Install the gitleaks binary in a step and run: gitleaks git -v --redact
# Then mark this job as a required status check in branch protection.
```

**Predict first.** Why <code>fetch-depth: 0</code>?

<details><summary>Check your prediction</summary>The default checkout has only the latest commit. A secret added and removed earlier in the branch would be missed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. It runs on pull requests, before merging, and on pushes to main.
2. The token can only read the code.
3. <code>--redact</code> hides the secret's value, so the log does not become a second leak.
4. The job blocks merging only once it is a required check.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
contents: read             # ___ privilege for the built-in token
```
<details><summary>Check the blanks</summary><code>least</code></details>

### Run a Vault or OpenBao dev server
Use this to learn locally. The dev server stores everything in memory, is already unsealed, and uses a root token you choose. Bind it to localhost only and never put real secrets in it.
```bash
# HashiCorp Vault in Docker, reachable only from this machine
docker run -d --name vault --cap-add=IPC_LOCK \
  -p 127.0.0.1:8200:8200 \
  -e VAULT_DEV_ROOT_TOKEN_ID=dev-only-token \
  hashicorp/vault:latest

# OpenBao is a drop-in alternative (the CLI is called bao)
# docker run -d --name bao --cap-add=IPC_LOCK -p 127.0.0.1:8200:8200 \
#   quay.io/openbao/openbao:latest server -dev -dev-root-token-id=dev-only-token \
#   -dev-listen-address=0.0.0.0:8200

export VAULT_ADDR=http://127.0.0.1:8200   # where the CLI talks to
export VAULT_TOKEN=dev-only-token         # the dev root token
vault status                              # expect Sealed false
```

**Predict first.** You restart the dev container. Are your secrets still there?

<details><summary>Check your prediction</summary>No. Dev mode keeps everything in memory. It is for learning, never for real secrets. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Port 8200 is bound to <code>127.0.0.1</code>, so only this machine can reach it.
2. <code>VAULT&#95;DEV&#95;ROOT&#95;TOKEN&#95;ID</code> sets a known token, which is fine only in a lab.
3. The two exports tell the CLI where Vault is and who you are.
4. <code>Sealed false</code> means Vault is unlocked and ready.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker run -d --name ___ --cap-add=IPC_LOCK
```
<details><summary>Check the blanks</summary><code>vault</code></details>

### Store and read secrets with KV v2
The key-value engine is the simplest place to keep static secrets. In dev mode it is already enabled at `secret/`. KV v2 keeps versions, so you can read old values and roll back.
```bash
vault kv put secret/myapp/db username=appuser password='S3cr3t-for-lab'   # write a version
vault kv get secret/myapp/db                      # read the latest version
vault kv get -field=password secret/myapp/db      # print one field only
vault kv put secret/myapp/db username=appuser password='Rotated-for-lab'  # creates version 2
vault kv get -version=1 secret/myapp/db           # read the older version
vault kv metadata get secret/myapp/db             # versions and timestamps
```

**Predict first.** After the second <code>put</code>, what does <code>get -version=1</code> return?

<details><summary>Check your prediction</summary>The old password, <code>S3cr3t-for-lab</code>. KV version 2 keeps earlier versions, so a bad change can be undone. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>kv put</code> writes both fields. It replaces the whole secret, so leaving one out drops it.
2. <code>-field=password</code> prints one value, which suits scripts.
3. <code>metadata get</code> lists versions and times without showing the values.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
vault kv put secret/myapp/db username=appuser password='S3cr3t-for-lab'   # ___ a version
```
<details><summary>Check the blanks</summary><code>write</code></details>

### Write a least-privilege policy and token
Never hand out the root token. Write a policy for exactly the paths an app needs, then issue a short token with it. Note that KV v2 policies use the `data/` path.
```bash
cat > myapp-read.hcl <<'EOF'
# the app may read its own secrets and nothing else
path "secret/data/myapp/*" {
  capabilities = ["read"]
}
EOF
vault policy write myapp-read myapp-read.hcl      # load the policy

# issue a token that lives one hour and carries only that policy
APP_TOKEN=$(vault token create -policy=myapp-read -ttl=1h -field=token)

VAULT_TOKEN=$APP_TOKEN vault kv get secret/myapp/db      # allowed
VAULT_TOKEN=$APP_TOKEN vault kv get secret/other/thing   # denied: permission denied
```

**Predict first.** The command says <code>secret/myapp/db</code> but the policy says <code>secret/data/myapp/&#42;</code>. Is that a mistake?

<details><summary>Check your prediction</summary>No. KV version 2 stores values under <code>data/</code> in the API, and the CLI hides that. A policy without <code>data/</code> would deny everything. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The policy grants only <code>read</code> on one path; anything not listed is denied.
2. The token has that one policy and expires in an hour.
3. The two reads test both sides: one works and one gives <code>permission denied</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
vault ___ write myapp-read myapp-read.hcl      # load the policy
```
<details><summary>Check the blanks</summary><code>policy</code></details>

### Generate dynamic database credentials
Use the database secrets engine so Vault creates and deletes real users with a TTL. This needs a PostgreSQL container on the same Docker network, shown in Lab 3. Vault needs one admin-level connection; the app never sees it.
```bash
vault secrets enable database                     # note: secrets, plural

vault write database/config/pg \
  plugin_name=postgresql-database-plugin \
  allowed_roles=app \
  connection_url='postgresql://{{username}}:{{password}}@pg:5432/appdb?sslmode=disable' \
  username=vaultadmin password='vaultadmin-lab-pass'

vault write database/roles/app \
  db_name=pg \
  creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"{{name}}\";" \
  default_ttl=5m max_ttl=1h                       # credential dies in 5 minutes

vault read database/creds/app                     # a fresh user and password each time
```

**Predict first.** You read <code>database/creds/app</code> twice. Do you get the same user?

<details><summary>Check your prediction</summary>No. Each read creates a new database user, and both are removed after five minutes unless renewed. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>secrets enable database</code> turns on the engine.
2. The config gives Vault an admin login it uses to create users.
3. The role's SQL says what each new user may do, here only <code>SELECT</code>.
4. <code>default&#95;ttl=5m</code> means a leaked password soon stops working.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
vault ___ enable database                     # note: secrets, plural
```
<details><summary>Check the blanks</summary><code>secrets</code></details>

### Trust GitHub Actions with Vault using JWT
This lets a workflow log in to Vault with its OIDC token and fetch secrets, with no stored Vault token. The bound claims restrict it to one repository and branch. Your Vault must be reachable from the runner, so this is for a real, secured Vault, not a laptop dev server.
```bash
vault auth enable jwt
vault write auth/jwt/config \
  oidc_discovery_url="https://token.actions.githubusercontent.com" \
  bound_issuer="https://token.actions.githubusercontent.com"   # GitHub signs the tokens

vault write auth/jwt/role/ci-deploy - <<'EOF'
{
  "role_type": "jwt",
  "user_claim": "repository",
  "bound_audiences": ["https://github.com/YOUR-USER"],
  "bound_claims": {"repository": "YOUR-USER/myapp", "ref": "refs/heads/main"},
  "policies": ["myapp-read"],
  "token_ttl": "10m"
}
EOF
```
```yaml
# in the workflow job
permissions:
  id-token: write            # lets the job request the OIDC token
  contents: read
steps:
  - uses: hashicorp/vault-action@v3
    with:
      url: https://vault.example.com:8200
      method: jwt
      role: ci-deploy
      jwtGithubAudience: https://github.com/YOUR-USER
      secrets: |
        secret/data/myapp/db password | DB_PASSWORD ;
```

**Predict first.** A workflow on a feature branch asks for this role. Does Vault accept it?

<details><summary>Check your prediction</summary>No. <code>bound&#95;claims</code> requires <code>refs/heads/main</code>, and the token says which branch it came from. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>auth enable jwt</code> lets Vault accept signed tokens.
2. The config points to GitHub's address, so Vault can check the signature.
3. The role ties one repository and branch to one policy for ten minutes.
4. <code>id-token: write</code> lets the job request the token, and the action turns the secret into <code>DB&#95;PASSWORD</code>.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
vault ___ enable jwt
```
<details><summary>Check the blanks</summary><code>auth</code></details>

### Use OIDC to reach AWS without keys
For AWS the same idea needs no Vault at all. The workflow assumes an IAM role through the OIDC identity provider and receives credentials valid for the session only. The trust policy is the control that matters: pin the subject to your repo and branch.
```yaml
permissions:
  id-token: write
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # no access keys anywhere
          aws-region: us-east-1
      - run: aws sts get-caller-identity       # proves which role the job became
```
```json
{
  "Effect": "Allow",
  "Principal": {"Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com"},
  "Action": "sts:AssumeRoleWithWebIdentity",
  "Condition": {
    "StringEquals": {
      "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
      "token.actions.githubusercontent.com:sub": "repo:YOUR-USER/myapp:ref:refs/heads/main"
    }
  }
}
```

**Predict first.** Someone forks the repository and runs the workflow. Can they take on the AWS role?

<details><summary>Check your prediction</summary>No. The <code>sub</code> condition names your repository and branch, and a fork's token carries different values. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>id-token: write</code> allows the job to ask for a token.
2. The trust policy names GitHub as the identity provider.
3. <code>aud</code> checks who the token is for, and <code>sub</code> checks where it came from. Leaving out <code>sub</code> is the dangerous mistake.
4. <code>get-caller-identity</code> prints the role the job became.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
role-to-assume: arn:aws:iam::123456789012:role/gha-deploy   # no access ___ anywhere
```
<details><summary>Check the blanks</summary><code>keys</code></details>

### Inspect and harden a Kubernetes Secret
Use this to see why base64 is not protection, then apply the first two controls: RBAC and encryption at rest. Test the RBAC rule with `auth can-i`.
```bash
kubectl create secret generic db --from-literal=password='lab-only-pass'
kubectl get secret db -o jsonpath='{.data.password}' | base64 -d   # decodes instantly

# RBAC: a CI service account that can deploy but cannot read secrets
kubectl create namespace app
kubectl -n app create serviceaccount deployer
kubectl -n app create role deployer-role --verb=get,list,create,update,patch \
  --resource=deployments,services,configmaps       # secrets are not listed
kubectl -n app create rolebinding deployer-bind --role=deployer-role \
  --serviceaccount=app:deployer
kubectl auth can-i get secrets -n app --as=system:serviceaccount:app:deployer   # no
```
```yaml
# /etc/kubernetes/enc/encryption-config.yaml  (self-managed API server; managed clusters use a KMS option)
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources: ["secrets"]
    providers:
      - aescbc:
          keys:
            - name: key1
              secret: <BASE64-OF-32-RANDOM-BYTES>   # generate: head -c 32 /dev/urandom | base64
      - identity: {}         # last, so old unencrypted data can still be read
# API server flag: --encryption-provider-config=/etc/kubernetes/enc/encryption-config.yaml
```

**Predict first.** The Secret's value looks scrambled in YAML. Is it encrypted?

<details><summary>Check your prediction</summary>No, it is base64. The second command decodes it at once. Protection comes from RBAC and from encryption at rest. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The role lists Deployments, Services and ConfigMaps. Secrets are left out on purpose.
2. <code>auth can-i get secrets</code> should answer <code>no</code>.
3. The encryption file makes the API server encrypt Secrets before storing them.
4. <code>identity</code> comes last so old, unencrypted data can still be read. Existing Secrets must be written again to be encrypted.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ secret generic db --from-literal=password='lab-only-pass'
```
<details><summary>Check the blanks</summary><code>create</code></details>

### Mount a secret as a file, not an env var
Files are easier to rotate than env vars and do not leak through `env` output or crash dumps. Env vars never change in a running container; mounted secrets update after the kubelet sync, unless you use `subPath`.
```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
    - name: app
      image: busybox:1.36
      command: ["sh", "-c", "cat /etc/secrets/password; sleep 3600"]
      volumeMounts:
        - name: db
          mountPath: /etc/secrets     # each key becomes a file here
          readOnly: true
  volumes:
    - name: db
      secret:
        secretName: db
        defaultMode: 0400             # owner read only
```

**Predict first.** Name one way an environment variable leaks that a mounted file does not.

<details><summary>Check your prediction</summary>Crash reports and debug pages often print all environment variables, and child processes inherit them. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. The volume takes its content from the Secret <code>db</code>.
2. Each key becomes a file, so the password is at <code>/etc/secrets/password</code>.
3. <code>defaultMode: 0400</code> lets only the owner read it, so check that your app's user can.
4. A mounted file is also updated when the Secret changes; an environment variable is not.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
mountPath: /etc/secrets     # each key ___ a file here
```
<details><summary>Check the blanks</summary><code>becomes</code></details>

### Sync Vault into Kubernetes with External Secrets Operator
Install the operator, point a SecretStore at Vault, then declare which keys to pull. Only these two YAML files go in Git. The API group is `external-secrets.io/v1` in current releases; older releases used `v1beta1`.
```bash
helm repo add external-secrets https://charts.external-secrets.io
helm install external-secrets external-secrets/external-secrets \
  -n external-secrets --create-namespace
kubectl -n external-secrets get pods               # wait for Running
```
```yaml
# store.yaml: where Vault is and how to log in (dev token, lab only)
apiVersion: external-secrets.io/v1
kind: SecretStore
metadata:
  name: vault-store
  namespace: app
spec:
  provider:
    vault:
      server: "http://vault.vault.svc:8200"
      path: "secret"
      version: "v2"
      auth:
        tokenSecretRef:
          name: vault-token      # a Secret holding the token, created by hand once
          key: token
---
# externalsecret.yaml: what to fetch and what to create
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: db
  namespace: app
spec:
  refreshInterval: 1m            # how often ESO re-reads the source
  secretStoreRef:
    name: vault-store
    kind: SecretStore
  target:
    name: db-secret              # the Kubernetes Secret ESO will create
  data:
    - secretKey: password        # key inside the Kubernetes Secret
      remoteRef:
        key: myapp/db            # path in Vault
        property: password
```

**Predict first.** You change the password in Vault. How long until the Kubernetes Secret changes, and does the app notice?

<details><summary>Check your prediction</summary>Up to about a minute, because of <code>refreshInterval: 1m</code>. An app that reads the value only at startup must be restarted. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Helm installs the operator in its own namespace.
2. <code>SecretStore</code> says where Vault is and how to log in.
3. <code>ExternalSecret</code> says which path and field to copy, and which Secret to create.
4. The path has no <code>data/</code>, because the operator adds it for version 2.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
helm ___ add external-secrets https://charts.external-secrets.io
```
<details><summary>Check the blanks</summary><code>repo</code></details>

### Keep secrets out of Docker images
A secret copied into an image layer stays there even if a later step deletes it. Use a BuildKit secret mount, which exists only during that one `RUN` step and is never stored in a layer.
```dockerfile
# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
# the token is mounted at /run/secrets/npmtoken for this step only
RUN --mount=type=secret,id=npmtoken \
    NPM_TOKEN=$(cat /run/secrets/npmtoken) npm ci
COPY . .
USER node
```
```bash
# pass the secret from a file, not on the command line or as a build arg
docker build --secret id=npmtoken,src=$HOME/.npm-token -t myapp:dev .
docker history myapp:dev | grep -i npm   # expect no token anywhere in the layers
```

**Predict first.** Would the token be visible if it were passed with <code>--build-arg</code>?

<details><summary>Check your prediction</summary>Yes. Build arguments show up in the image history. A secret mount exists only while that one step runs. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. <code>--mount=type=secret</code> puts the file at <code>/run/secrets/npmtoken</code> for the <code>npm ci</code> line only.
2. <code>docker build --secret</code> reads the token from a file in your home folder.
3. The <code>docker history</code> check looks for traces of the token's name in the layers.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
COPY ___*.json ./
```
<details><summary>Check the blanks</summary><code>package</code></details>

### Run a rotation playbook after a leak
Use this order when a key is exposed. Disable first, replace second, investigate third, clean up last. The AWS commands are an example; every provider has an equivalent.
```bash
# 1. Disable the leaked key at once (does not delete it, so you keep the evidence)
aws iam update-access-key --user-name ci-bot \
  --access-key-id AKIAXXXXXXXXXXXXXXXX --status Inactive

# 2. Create the replacement and store it in the secret manager, not in a file
aws iam create-access-key --user-name ci-bot
vault kv put secret/ci/aws access_key=... secret_key=...

# 3. Investigate: what did the old key do between leak and disable?
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIAXXXXXXXXXXXXXXXX \
  --max-results 50

# 4. Find every other copy of the leaked value
gitleaks git -v --redact .       # all repos, all history

# 5. Only now: delete the old key and optionally clean history (cleanup, not the fix)
aws iam delete-access-key --user-name ci-bot --access-key-id AKIAXXXXXXXXXXXXXXXX
# git filter-repo --replace-text expressions.txt   (everyone must re-clone afterwards)
```

**Predict first.** Why deactivate the key first and not delete it?

<details><summary>Check your prediction</summary>Deactivating stops its use at once and can be undone if something important breaks. It also keeps the key listed while you investigate. Not run here: needs a live system I do not have here.</details>

**Trace it.**

1. Step 1 stops the damage before anything else.
2. Step 2 makes a replacement and stores it in the secret manager.
3. Step 3 asks CloudTrail what the old key did. This lookup covers management events, not every data read.
4. Step 4 finds other copies, and only then is the old key deleted. Rewriting history is tidying, not the fix.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
gitleaks git -v --redact .       # all ___, all history
```
<details><summary>Check the blanks</summary><code>repos</code></details>

### Give an AI agent a narrow key at runtime
Load the key from the environment or a secret manager when the process starts, never from the prompt or repo. Redact secrets from anything that goes back into the model's context or the logs.
```python
import os
import re

# the key comes from the environment, injected by Vault Agent, ESO or the CI runner
API_KEY = os.environ["LLM_API_KEY"]          # fails loudly if missing, no default value

# patterns for common credential shapes; extend with your own prefixes
SECRET_RE = re.compile(r"(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{36}|AKIA[0-9A-Z]{16})")

def redact(text: str) -> str:
    """Remove anything that looks like a credential before it is logged or shown to the model."""
    return SECRET_RE.sub("[REDACTED]", text)

def run_tool(cmd_output: str) -> str:
    # tool output goes back into the model context, so scrub it first
    return redact(cmd_output)

# Operational rules, not code: one key per agent, spending cap on the provider side,
# expiry of days not years, and a human approval step before any write or deploy action.
```

**Predict first.** A command prints a line with <code>ghp&#95;</code> and 36 letters. What does the model see?

<details><summary>Check your prediction</summary><code>&#91;REDACTED&#93;</code>. <code>run&#95;tool</code> cleans the output before it goes back into the model's context. Not run here: it needs a library, service or input that is not available here.</details>

**Trace it.**

1. The key comes from the environment, and a missing key stops the program.
2. <code>SECRET&#95;RE</code> matches three known shapes. It cannot catch a plain password, so treat it as one layer.
3. <code>sub</code> replaces every match in the text.
4. The comments hold the stronger controls: one key per agent, a spending cap and a short expiry.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
API_KEY = os.environ["LLM_API_KEY"]          # ___ loudly if missing, no default value
```
<details><summary>Check the blanks</summary><code>fails</code></details>

## Try it
### Lab 1: Catch a fake secret before it is committed
Goal: install Gitleaks and a pre-commit hook and watch a fake token get blocked.
1. Create a scratch repo: `mkdir ~/lab-secrets && cd ~/lab-secrets && git init`.
2. Install Gitleaks (see the install example) and pre-commit: `pipx install pre-commit`.
3. Save the pre-commit config from the example as `.pre-commit-config.yaml`, then run `pre-commit install`.
4. Create a file with a made-up token that has the GitHub token shape: `echo 'GITHUB_TOKEN=ghp_R4ndomFakeLabTokenZ9x8c7v6b5n4m3q2w1' > config.env`.
5. Try to commit: `git add . && git commit -m "add config"`.
6. Fix it: remove the token from the file, add `config.env` to `.gitignore`, and commit again.

**Verify:** at step 5 the commit fails and the output names a rule such as `github-pat` and the file `config.env`; run `git log` and expect no commit yet. After step 6, `git commit` succeeds and `gitleaks git -v .` ends with `no leaks found`.

### Lab 2: Vault dev server, a secret and a least-privilege token
Goal: store a secret and prove a scoped token can read only its own path.
1. Start the dev server from the example, export `VAULT_ADDR` and `VAULT_TOKEN`, and run `vault status`.
2. Write a secret: `vault kv put secret/myapp/db username=appuser password='S3cr3t-for-lab'`.
3. Create the policy `myapp-read` and a one-hour token with it, as in the policy example.
4. Write a second secret at `secret/other/thing key=value`.
5. Using the scoped token, read both paths.
6. Run `vault kv put secret/myapp/db username=appuser password='Rotated-for-lab'` as root, then read version 1 and version 2.

**Verify:** `VAULT_TOKEN=$APP_TOKEN vault kv get -field=password secret/myapp/db` prints `S3cr3t-for-lab`, reading `secret/other/thing` with the same token prints `permission denied`, and `vault kv get -version=1 secret/myapp/db` still shows the old password.

### Lab 3: Dynamic database credentials that expire
Goal: get a Postgres user from Vault that disappears after a few minutes.
1. Create a network and start Postgres: `docker network create secnet`, then `docker run -d --name pg --network secnet -e POSTGRES_PASSWORD=rootpass -e POSTGRES_DB=appdb postgres:16`.
2. Create the admin role Vault will use: `docker exec pg psql -U postgres -d appdb -c "CREATE ROLE vaultadmin WITH LOGIN SUPERUSER PASSWORD 'vaultadmin-lab-pass';"` and a test table: `docker exec pg psql -U postgres -d appdb -c "CREATE TABLE notes(id int);"`.
3. Restart the Vault container on the same network: `docker network connect secnet vault`.
4. Run the `database` engine commands from the example, using a role `app` with `default_ttl=1m` for a quick test.
5. Run `vault read database/creds/app` and copy the username and password.
6. Log in with them: `docker exec pg psql "postgresql://USERNAME:PASSWORD@localhost/appdb" -c "SELECT * FROM notes;"`.
7. Wait two minutes and try again.

**Verify:** the first query succeeds and returns `(0 rows)`; after the TTL expires the same login fails with `password authentication failed` or `role ... does not exist`, and `docker exec pg psql -U postgres -c "\du"` no longer lists that user. (A superuser for Vault is acceptable only in this lab; in real use give Vault a role that can create roles and nothing more.)

### Lab 4: Pull a Vault secret into a kind cluster with ESO
Goal: prove Git holds only a reference and the cluster receives the value.
1. Create a cluster: `kind create cluster --name sec`.
2. Run Vault inside the cluster in dev mode for the lab: `kubectl create namespace vault` then `kubectl -n vault run vault --image=hashicorp/vault:latest --env=VAULT_DEV_ROOT_TOKEN_ID=dev-only-token` and `kubectl -n vault expose pod vault --port=8200`.
3. Put a secret in it: `kubectl -n vault exec vault -- env VAULT_ADDR=http://127.0.0.1:8200 VAULT_TOKEN=dev-only-token vault kv put secret/myapp/db password=from-vault`.
4. Install ESO with Helm as in the example, and create the namespace `app`.
5. Create the token Secret: `kubectl -n app create secret generic vault-token --from-literal=token=dev-only-token`.
6. Apply the `SecretStore` and `ExternalSecret` from the example.
7. Change the value in Vault to `password=rotated-in-vault`, wait over a minute.

**Verify:** `kubectl -n app get externalsecret db` shows status `SecretSynced`; `kubectl -n app get secret db-secret -o jsonpath='{.data.password}' | base64 -d` prints `from-vault` first, then `rotated-in-vault` after the refresh. `kubectl -n app delete secret db-secret` makes ESO recreate it within a minute.

### Lab 5: Project, a secret-proof pipeline for one app
Goal: take the running project app (a small web app with a database) through code, CI and deploy with no durable secret in the repo.
1. Add `.gitignore` entries for `.env`, `*.pem` and `*.tfstate`, the pre-commit config and `.gitleaks.toml` from Lab 1.
2. Add the `secrets-scan` workflow and mark it required under Settings, Branches, branch protection.
3. Open a pull request that adds a fake token on purpose; read the failed check; then remove the token.
4. Write the app's database password as a Vault secret and the `ExternalSecret` that delivers it; the Deployment mounts the resulting Secret as a file at `/etc/secrets`.
5. In your cloud free tier, or only on paper if you have no account, define an OIDC role for the deploy job whose trust is pinned to `main`, and replace any stored cloud key with `configure-aws-credentials@v4` or `vault-action@v3`.
6. Write a half-page rotation runbook for this app using the playbook order: disable, replace, investigate, clean up.

**Verify:** the pull request check shows `secrets-scan` failing on the fake token and passing after the fix; `grep -ri "password" k8s/` finds no real value; `gh secret list` shows no cloud access keys; and `kubectl -n app exec deploy/myapp -- cat /etc/secrets/password` prints the Vault value.

## Common mistakes
- **Secret still works after you deleted the commit** — Git history and clones keep it → revoke and rotate first, treat history rewriting as cleanup only.
- **Pre-commit hook did not stop a leak** — the hook is local, was never installed, or was skipped with `--no-verify` → add a required CI Gitleaks check and push protection as the real gate.
- **Gitleaks CI passes but old leaks exist** — shallow checkout only scans the last commit → use `fetch-depth: 0` and run a periodic full-history scan.
- **Workflow file is ignored** — it is not in `.github/workflows/` → move it there and check the Actions tab.
- **Believing a Kubernetes Secret is encrypted** — values are only base64 by default → enable etcd encryption at rest, restrict RBAC and use External Secrets.
- **Developers can read production passwords** — broad `get` and `list` on secrets, or `describe`/`edit` access → grant read on secrets only to the workloads and people who need it, and test with `kubectl auth can-i`.
- **ConfigMap or Secret changed but the app shows the old value** — env vars are read once at container start → restart the pods, or mount as a volume and make the app re-read the file (`subPath` mounts never refresh).
- **`unknown field configMapRef` in an env block** — wrong key under `valueFrom` → use `configMapKeyRef` or `secretKeyRef` with `name` and `key`.
- **`vault secret enable` fails** — wrong word → the command is `vault secrets enable`, plural.
- **KV v2 policy gives permission denied** — policy path misses the `data/` segment → use `secret/data/myapp/*`, not `secret/myapp/*`.
- **Dev server data vanished after restart** — dev mode keeps everything in memory → that is by design; use a real server with storage and unsealing for anything lasting.
- **OIDC role trusts every repo** — the `sub` or bound claims use a wildcard → pin the trust rule to one repo and branch or environment.
- **Docker image still holds a token after you deleted it** — each layer is kept → use `RUN --mount=type=secret` and check with `docker history`.
- **ExternalSecret stuck in error** — wrong API version, store path or token → run `kubectl describe externalsecret`, and use `external-secrets.io/v1` on current releases.
- **Secret appears in CI logs** — a debug step echoed it, or masking missed a derived value → remove the step, rotate, and never upload raw logs as artifacts.

## Security notes
- Treat every committed secret as compromised. The fix is revoke, replace, investigate, then clean up, in that order.
- Layer prevention: `.gitignore`, pre-commit Gitleaks, server push protection, a required CI scan, and periodic full-history scans of all repos.
- Prefer short-lived, identity-based credentials (OIDC, dynamic secrets) over long-lived keys; the shorter the TTL, the smaller the leak.
- Pin OIDC trust to one repository and branch or environment, request `id-token: write` only in jobs that need it, and set `permissions` to the minimum on every workflow.
- Apply least privilege everywhere: one policy per app in Vault, narrow IAM roles, RBAC that hides Secrets from people who do not need them.
- Never use Vault or OpenBao dev mode for real data. In production use TLS, auto-unseal, audit devices turned on, and no use of the root token after setup.
- Kubernetes Secrets are base64, not encryption. Turn on etcd encryption at rest, mount as read-only files, keep values out of Git, and consider Sealed Secrets or ESO.
- Never bake secrets into images, build args or Terraform state in plain text; use BuildKit secret mounts and remote state with encryption and access control.
- Keep CI runners clean: ephemeral runners, separate runners per environment, no stored SSH keys, and secrets scoped to protected branches and environments.
- Log and alert on secret access: Vault audit logs, CloudTrail and failed policy checks, so an odd read is noticed.
- For AI agents: give each agent its own scoped, expiring, spend-capped key, keep secrets out of prompts, MCP config files in Git and model context, redact tool output, and require human approval for risky actions. Treat text the agent reads as untrusted.
- Keep a written, practised rotation runbook; a rotation you have never tested will fail when you need it.

## Interview questions
**Q:** What is zero trust?
**A:** A model where nothing is trusted because of its network location. Every request is authenticated, authorised against a policy and given the least access needed, with segmentation limiting how far a breach can spread.

**Q:** Why is deleting a leaked secret from Git not enough?
**A:** Clones, forks and scrapers may already hold it, and old commits still contain it. You must revoke and rotate the secret; history cleanup is only tidying afterwards.

**Q:** How do you stop secrets reaching Git?
**A:** Use layers: `.gitignore`, a Gitleaks pre-commit hook, push protection, and a required CI scan that cannot be skipped. Add periodic full-history scans and short-lived credentials so any miss is low impact.

**Q:** Is a pre-commit hook enough? Why or why not?
**A:** No. It runs on the developer machine, is not shared by cloning, and can be bypassed with `--no-verify`. A required CI check on the server is the enforcement point.

**Q:** Are Kubernetes Secrets encrypted?
**A:** By default they are only base64 encoded in etcd. Enable encryption at rest, restrict RBAC on secrets, and use an external secret manager so Git does not hold the values.

**Q:** ConfigMap versus Secret?
**A:** Same mechanics, different intent. A ConfigMap holds non-sensitive settings; a Secret holds sensitive data and can be encrypted at rest and locked down with RBAC.

**Q:** Do running pods see an updated Secret?
**A:** Env vars never change until the pod restarts. Volume-mounted Secrets refresh after the kubelet sync delay, except `subPath` mounts, and the app must re-read the file.

**Q:** What is the real value of Vault, beyond storage?
**A:** Dynamic, short-lived credentials with leases, central policy, identity-based login and an audit log. Removing long-lived shared keys is the main win.

**Q:** Vault versus OpenBao?
**A:** OpenBao is an open-source fork of Vault under the Linux Foundation with a compatible API and a `bao` CLI. The concepts and most commands are the same.

**Q:** What is a dynamic secret?
**A:** A credential generated on demand for one caller with a TTL, then revoked automatically. For example, Vault creates a database user that vanishes after five minutes.

**Q:** What does External Secrets Operator do?
**A:** It reads values from a store such as Vault or a cloud secret manager and creates and refreshes Kubernetes Secrets. Git only holds the `ExternalSecret` reference, not the value.

**Q:** How does OIDC keyless CI work?
**A:** The CI platform issues a signed token per job with repo and branch claims. The cloud or Vault checks the trust rule and returns temporary credentials, so no long-lived key is stored.

**Q:** What can go wrong with an OIDC trust policy?
**A:** A loose rule, such as any repo or any branch, lets code from outside your intended pipeline assume the role. Pin the subject claim to one repo and branch or environment.

**Q:** Scenario: an access key was pushed to a public repo ten minutes ago. What do you do?
**A:** Disable the key immediately, create and deploy a replacement, then read provider logs for activity in that window and search for other copies. Clean history last, and add the missing control that allowed it.

**Q:** Scenario: the pipeline needs to deploy to AWS. How do you avoid storing keys?
**A:** Use GitHub OIDC with an IAM role whose trust policy is limited to the repo and branch, and have the job assume it with `configure-aws-credentials`. Credentials last only for the session.

**Q:** How would you give an AI coding agent access to a repo safely?
**A:** Create a dedicated read-only token scoped to one repo with a short expiry, load it at runtime from a secret manager, redact secrets from tool output, and require human approval for writes.

**Q:** Why mount secrets as files instead of env vars?
**A:** Files can be permission-restricted, do not show in `env` or process listings, and can refresh without a restart. Env vars are copied into child processes and crash reports.

## Quiz
### Which statement about a secret committed to Git and then deleted in the next commit is correct?
- [ ] It is safe because the file no longer exists
- [x] It must be treated as compromised and rotated
- [ ] It is safe if the repository is private
- [ ] It is only a problem if the repo has more than one branch
> The value still exists in history and any clone, so the only real fix is to revoke and replace it.

### Why is a Gitleaks pre-commit hook alone not enough?
- [ ] Gitleaks cannot detect AWS keys
- [ ] Hooks only run on Windows
- [x] It runs locally and can be skipped, so CI must enforce it
- [ ] Hooks delete the secret from history
> Local hooks can be bypassed or never installed; a required server-side check is the real gate.

### What is the default protection of a Kubernetes Secret value?
- [ ] AES-256 encryption in etcd
- [x] Base64 encoding only
- [ ] Hashing with SHA-256
- [ ] Encryption with the user's password
> Secrets are base64 encoded by default, which is trivially reversible; encryption at rest must be enabled separately.

### What is the main advantage of Vault dynamic secrets?
- [ ] They are stored in Git more safely
- [ ] They never need a policy
- [x] Each caller gets its own credential that expires automatically
- [ ] They remove the need for authentication
> A credential created on demand with a short TTL limits both who holds it and how long a leak is useful.

### What must a GitHub Actions job request to use OIDC?
- [ ] `permissions: packages: write`
- [ ] `permissions: contents: write`
- [x] `permissions: id-token: write`
- [ ] `permissions: actions: read`
> The id-token permission lets the job obtain the signed identity token used for federation.

### Which is the safest way to trust GitHub OIDC in an AWS role?
- [ ] Allow any subject from the GitHub provider
- [x] Pin the `sub` claim to one repo and branch or environment
- [ ] Share the role ARN in a public wiki
- [ ] Disable the audience check
> A narrow subject condition ensures only your intended workflow can assume the role.

### What does External Secrets Operator put in Git?
- [ ] The decrypted secret values
- [ ] The Vault root token
- [x] Only references to where the values live
- [ ] The base64 of every password
> ESO reads from the store at runtime, so Git holds the ExternalSecret and SecretStore definitions, not values.

### After discovering a leaked cloud key, what is the correct first action?
- [ ] Rewrite Git history
- [ ] Write the incident report
- [x] Disable or revoke the key
- [ ] Rename the repository
> Revoking stops the exposure at once; investigation and cleanup follow.

### Which command enables the database engine in Vault?
- [ ] `vault secret enable database`
- [x] `vault secrets enable database`
- [ ] `vault engine add database`
- [ ] `vault enable secrets-db`
> The subcommand is `secrets` in the plural.

### Which practice is best for an AI agent that needs to call an LLM API?
- [ ] Reuse the developer's personal key to keep things simple
- [ ] Paste the key into the system prompt
- [x] Give the agent its own scoped key with a spend cap and expiry, loaded at runtime
- [ ] Commit the key in the MCP config so it is shared
> A dedicated, limited, expiring key loaded from a secret store keeps a misbehaving or steered agent from doing wide damage.

### Why does a pod's environment variable not change when its Secret is updated?
- [x] Env vars are fixed when the container starts
- [ ] Secrets are immutable objects
- [ ] The kubelet blocks updates
- [ ] Env vars are encrypted
> Environment variables are read once at start; only mounted volumes refresh while the pod runs.

### Recall (Git): can you remove a committed secret by deleting the file?
- [ ] Yes completely
- [x] No, history still has it
- [ ] Only on Mondays
- [ ] Yes if you rename it
> History keeps it.

### Recall (Kubernetes Security): are Kubernetes Secrets encrypted by default?
- [x] No, only base64 encoded
- [ ] Yes always
- [ ] Only in Docker
- [ ] Only for passwords
> Base64 is not encryption.

### Recall (CI/CD): why prefer OIDC over stored cloud keys?
- [ ] It is slower
- [x] No long-lived key to leak
- [ ] It is older
- [ ] It needs root
> Temporary credentials are safer.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Secret | Any value that proves identity or unlocks access |
| Zero trust | Never trust by location; verify and authorise every request |
| `gitleaks git -v .` | Scan the full Git history for secrets |
| `gitleaks dir .` | Scan files on disk only |
| `gitleaks git --staged` | Scan only staged changes before a commit |
| `.gitleaks.toml` | Custom rules and narrow allowlists for Gitleaks |
| `pre-commit install` | Install the Git hook from `.pre-commit-config.yaml` |
| `--no-verify` | Skips local hooks, so CI must still enforce |
| `fetch-depth: 0` | Checkout full history so CI scans every commit |
| Push protection | Server-side block of pushes that contain secrets |
| Revoke then rotate | The only real fix for a leaked secret |
| Vault dev server | In-memory, unsealed learning server; never for real data |
| OpenBao | Open-source Vault fork with the `bao` CLI |
| `vault kv put` / `get` | Write and read static secrets in KV |
| KV v2 policy path | Use `secret/data/...` in policies |
| `vault policy write` | Load an access policy from a file |
| `vault token create -ttl=1h` | Issue a short-lived scoped token |
| Dynamic secret | Credential made on demand with a TTL and lease |
| `vault secrets enable database` | Turn on the dynamic database engine |
| Lease / TTL | How long a credential lives before revocation |
| `base64 -d` | Decodes a Kubernetes Secret value; encoding is not encryption |
| Encryption at rest | EncryptionConfiguration or KMS for etcd secrets |
| `kubectl auth can-i get secrets` | Test whether an identity can read secrets |
| `secretKeyRef` | Env var source from a Secret key |
| External Secrets Operator | Syncs external store values into Kubernetes Secrets |
| `SecretStore` / `ExternalSecret` | Where the store is, and what to fetch |
| OIDC federation | Signed job identity token traded for temporary credentials |
| `id-token: write` | Permission a job needs to request an OIDC token |
| `sub` claim | Identity string to pin in an OIDC trust rule |
| `RUN --mount=type=secret` | Build-time secret that is not kept in a layer |
| Scoped agent key | Dedicated, limited, expiring, spend-capped key for an AI agent |

## Go deeper
- Secrets and ConfigMaps in Kubernetes, Day 41 live project (video course) — how ConfigMaps and Secrets are consumed as env vars and volumes, and why base64 is not encryption.
- DevSecOps Zero to Hero (video course, Abhishek Veeramalla) — Gitleaks pre-commit and CI, Vault with GitHub OIDC, External Secrets Operator on Kubernetes.
- TryHackMe DevSecOps path, CI/CD and Build Security (video walkthroughs) — access gates, the two-person rule and runner separation by environment.
- CompTIA Security+ SY0-701 study notes — zero trust, least privilege, IAM and data protection concepts.
- DevSecOps Masterclass 2026 playlist titles (syllabus only) — topic list for zero trust, leaked keys, Gitleaks and Vault.
- https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect
- https://developer.hashicorp.com/vault/docs
- https://openbao.org/docs/
- https://external-secrets.io/latest/
- https://kubernetes.io/docs/concepts/configuration/secret/
