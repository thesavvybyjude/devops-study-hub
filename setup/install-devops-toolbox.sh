#!/usr/bin/env bash
# Digital Study Hub: toolbox installer for Ubuntu 22.04 / 24.04 (also Ubuntu on WSL2).
# Read me before running. Everything comes from each tool's official package source or release page.
#
#   bash install-devops-toolbox.sh            ask tier by tier
#   bash install-devops-toolbox.sh --all      install every tier
#   bash install-devops-toolbox.sh core k8s   install only the named tiers
#
# Tiers: core containers cicd k8s iac cloud security observability python ai
set -euo pipefail

TIERS=(core containers cicd k8s iac cloud security observability python ai)
K8S_MINOR="${K8S_MINOR:-v1.34}"          # kubectl apt channel; change when a newer minor is out
BIN=/usr/local/bin
ARCH=$(dpkg --print-architecture)        # amd64 or arm64
case "$ARCH" in amd64) X=x86_64; GO=amd64; LX=x64;; arm64) X=aarch64; GO=arm64; LX=arm64;; *) echo "Unsupported arch $ARCH"; exit 1;; esac
CODENAME=$(. /etc/os-release && echo "${VERSION_CODENAME}")

say()  { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m!! %s\033[0m\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }
apt_i() { sudo DEBIAN_FRONTEND=noninteractive apt-get install -y "$@"; }
keyring() { sudo install -m 0755 -d /etc/apt/keyrings; curl -fsSL "$1" | sudo gpg --dearmor --yes -o "/etc/apt/keyrings/$2.gpg"; }
repo() { echo "$2" | sudo tee "/etc/apt/sources.list.d/$1.list" >/dev/null; }
gh_tag() { curl -fsSL "https://api.github.com/repos/$1/releases/latest" | jq -r .tag_name; }   # e.g. v8.24.0
fetch_bin() { sudo curl -fsSL -o "$BIN/$2" "$1" && sudo chmod +x "$BIN/$2"; }

tier_core() {
  say "Core: git, curl, jq, make, unzip, tree, shellcheck, python tooling"
  sudo apt-get update
  apt_i git curl wget jq make unzip tree ca-certificates gnupg lsb-release shellcheck python3-pip pipx
  pipx ensurepath >/dev/null || true
  git config --global init.defaultBranch main || true
}

tier_containers() {
  say "Containers: Docker Engine + Compose v2, hadolint"
  if grep -qi microsoft /proc/version && have docker; then warn "WSL with Docker Desktop detected; skipping Docker Engine"; else
    keyring https://download.docker.com/linux/ubuntu/gpg docker
    repo docker "deb [arch=$ARCH signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $CODENAME stable"
    sudo apt-get update
    apt_i docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    sudo usermod -aG docker "$USER" && warn "Log out and back in (or run: newgrp docker) to use docker without sudo"
  fi
  fetch_bin "https://github.com/hadolint/hadolint/releases/latest/download/hadolint-Linux-$( [ "$ARCH" = amd64 ] && echo x86_64 || echo arm64 )" hadolint
}

tier_cicd() {
  say "CI/CD: GitHub CLI, act (run Actions locally)"
  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo tee /etc/apt/keyrings/githubcli.gpg >/dev/null
  repo github-cli "deb [arch=$ARCH signed-by=/etc/apt/keyrings/githubcli.gpg] https://cli.github.com/packages stable main"
  sudo apt-get update && apt_i gh
  curl -fsSL https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash -s -- -b "$BIN"
}

tier_k8s() {
  say "Kubernetes: kubectl ($K8S_MINOR), kind, Helm, k9s"
  keyring "https://pkgs.k8s.io/core:/stable:/$K8S_MINOR/deb/Release.key" kubernetes
  repo kubernetes "deb [signed-by=/etc/apt/keyrings/kubernetes.gpg] https://pkgs.k8s.io/core:/stable:/$K8S_MINOR/deb/ /"
  sudo apt-get update && apt_i kubectl
  fetch_bin "https://github.com/kubernetes-sigs/kind/releases/latest/download/kind-linux-$GO" kind
  curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
  tmp=$(mktemp -d); curl -fsSL "https://github.com/derailed/k9s/releases/latest/download/k9s_Linux_$GO.tar.gz" | tar -xz -C "$tmp" k9s && sudo install "$tmp/k9s" "$BIN/k9s"; rm -rf "$tmp"
}

tier_iac() {
  say "IaC: Terraform (HashiCorp apt), Ansible + Checkov (pipx)"
  keyring https://apt.releases.hashicorp.com/gpg hashicorp
  repo hashicorp "deb [arch=$ARCH signed-by=/etc/apt/keyrings/hashicorp.gpg] https://apt.releases.hashicorp.com $CODENAME main"
  sudo apt-get update && apt_i terraform
  pipx install --include-deps ansible || pipx upgrade ansible
  pipx install checkov || pipx upgrade checkov
}

tier_cloud() {
  say "Cloud: AWS CLI v2, Azure CLI"
  tmp=$(mktemp -d); curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-$X.zip" -o "$tmp/aws.zip"
  unzip -q "$tmp/aws.zip" -d "$tmp" && sudo "$tmp/aws/install" --update; rm -rf "$tmp"
  curl -fsSL https://aka.ms/InstallAzureCLIDeb | sudo bash
  warn "gcloud is optional: see https://cloud.google.com/sdk/docs/install#deb"
}

tier_security() {
  say "Security: Trivy, gitleaks, Semgrep, Syft, Grype, Cosign"
  keyring https://aquasecurity.github.io/trivy-repo/deb/public.key trivy
  repo trivy "deb [signed-by=/etc/apt/keyrings/trivy.gpg] https://aquasecurity.github.io/trivy-repo/deb generic main"
  sudo apt-get update && apt_i trivy
  v=$(gh_tag gitleaks/gitleaks); tmp=$(mktemp -d)
  curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/$v/gitleaks_${v#v}_linux_$LX.tar.gz" | tar -xz -C "$tmp" gitleaks && sudo install "$tmp/gitleaks" "$BIN/gitleaks"; rm -rf "$tmp"
  pipx install semgrep || pipx upgrade semgrep
  curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sudo sh -s -- -b "$BIN"
  curl -sSfL https://raw.githubusercontent.com/anchore/grype/main/install.sh | sudo sh -s -- -b "$BIN"
  fetch_bin "https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-$GO" cosign
}

tier_observability() {
  say "Observability: k6 (load testing). The Prometheus/Grafana stack runs in Docker: see setup/playground"
  sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
  repo k6 "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main"
  sudo apt-get update && apt_i k6
}

tier_python() {
  say "Python for the maths, ML and NLP modules: a virtual environment with NumPy, pandas, scikit-learn and Matplotlib"
  apt_i python3-venv python3-pip
  VENV="$HOME/.venvs/study-hub"
  [ -d "$VENV" ] || python3 -m venv "$VENV"
  "$VENV/bin/pip" install --quiet --upgrade pip
  "$VENV/bin/pip" install --quiet numpy pandas scikit-learn matplotlib
  warn "Activate it with: source $VENV/bin/activate"
  warn "Large optional packages (transformers, torch, langchain, langgraph, qdrant-client) are not installed here; add them with pip inside the venv when a lab asks, and expect multi-GB downloads for torch."
}

tier_ai() {
  say "AI-native: Ollama (local LLMs for the AI triage labs)"
  curl -fsSL https://ollama.com/install.sh | sh
  warn "Then pull a small model, e.g.: ollama pull llama3.2:3b   (about 2 GB)"
}

want=()
if [ "${1:-}" = "--all" ]; then want=("${TIERS[@]}")
elif [ $# -gt 0 ]; then want=("$@")
else
  echo "Digital Study Hub toolbox. Answer y/n for each tier (core is needed by the rest)."
  for t in "${TIERS[@]}"; do read -r -p "Install $t? [y/N] " a; [[ "$a" =~ ^[Yy] ]] && want+=("$t"); done
fi
[ ${#want[@]} -eq 0 ] && { echo "Nothing selected."; exit 0; }
have sudo || { echo "sudo is required"; exit 1; }
have curl || { sudo apt-get update && apt_i curl; }
have jq || apt_i jq
for t in "${want[@]}"; do
  if declare -F "tier_$t" >/dev/null; then "tier_$t" || warn "tier $t had an error; continue and check the message above"; else warn "unknown tier: $t"; fi
done
say "Done. Run: bash verify-toolbox.sh"
