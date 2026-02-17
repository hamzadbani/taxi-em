#!/usr/bin/env bash
# Add, commit, and push. Usage: npm run commit-push [-- -m "message"]
set -e
git add -A
git commit "$@"
git push
