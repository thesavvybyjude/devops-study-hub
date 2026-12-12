#!/usr/bin/env bash
# One command to ship a change: rebuild, check, commit, push. GitHub Actions then verifies and deploys the site.
# Usage: tools/publish.sh "what changed"
set -euo pipefail
cd "$(dirname "$0")/.."
msg="${1:?Usage: tools/publish.sh \"what changed\"}"
python3 tools/build.py
python3 tools/prerender.py
python3 tools/check_static.py
python3 tools/check_code_blocks.py
python3 tools/check_exam_bank.py
bash -n setup/install-devops-toolbox.sh && bash -n setup/verify-toolbox.sh
git add -A
git diff --cached --quiet && { echo "Nothing to publish."; exit 0; }
git commit -m "$msg"
git push origin HEAD
echo "Pushed. Watch the deploy in the repo's Actions tab."
