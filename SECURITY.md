# Security

This is a static learning site. It has no accounts, no backend and no stored user data. Progress lives in your own browser.

## Reporting a problem

If you find a security issue (for example, a lesson that teaches an unsafe practice, a script in `setup/` that does something it shouldn't, or a leaked credential), open a private report through **Security → Report a vulnerability** on this repo. Please don't open a public issue for it.

## What runs on every change

- Secret scanning of the full git history with gitleaks (`.gitleaks.toml`). The lessons contain a few made-up tokens as teaching examples; only those exact strings are allowed.
- Trivy scan of the repo for known vulnerabilities and misconfigurations (high and critical).
- Dependabot keeps GitHub Actions and the playground's container images up to date.

All lessons are defensive. Labs run only against your own machine or containers you start.
