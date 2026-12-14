#!/usr/bin/env bash
# Digital Study Hub: show which course tools are installed, with versions.
check() {
  local name=$1; shift
  if command -v "$name" >/dev/null 2>&1; then printf '  \033[32m✓\033[0m %-10s %s\n' "$name" "$("$@" 2>&1 | head -1)"
  else printf '  \033[31m✗\033[0m %-10s not installed\n' "$name"; fi
}
echo "Core";          check git git --version; check jq jq --version; check make make --version; check shellcheck shellcheck --version
echo "Containers";    check docker docker --version; check hadolint hadolint --version; docker compose version >/dev/null 2>&1 && echo "  ✓ compose    $(docker compose version)" || echo "  ✗ compose    not installed"
echo "CI/CD";         check gh gh --version; check act act --version
echo "Kubernetes";    check kubectl kubectl version --client; check kind kind version; check helm helm version --short; check k9s k9s version --short
echo "IaC";           check terraform terraform version; check ansible ansible --version; check checkov checkov --version
echo "Cloud";         check aws aws --version; check az az version --output tsv
echo "Security";      check trivy trivy --version; check gitleaks gitleaks version; check semgrep semgrep --version; check syft syft version; check grype grype version; check cosign cosign version
echo "Observability"; check k6 k6 version
echo "AI";            check ollama ollama --version
