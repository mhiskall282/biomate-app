#!/usr/bin/env bash
# Fails (exit 1) if tracked files, or the staged diff with --staged, contain
# likely credentials or forbidden files. Prints file:line only, never the match.
set -euo pipefail

PATTERN='sk-(proj-)?[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}'
FORBIDDEN='(^|/)\.env(\.[^/]+)?$|\.env\.txt$|(^|/)local\.properties$|\.(jks|keystore|pem|p12)$'

status=0
if [[ "${1:-}" == "--staged" ]]; then
  files=$(git diff --cached --name-only --diff-filter=ACM)
  if git diff --cached -U0 | grep -qE "$PATTERN"; then
    echo "secret-scan: credential-like text in the staged diff:" >&2
    git diff --cached --name-only -G"$PATTERN" >&2
    status=1
  fi
else
  files=$(git ls-files)
  hits=$(git grep -lE "$PATTERN" -- . || true)
  if [[ -n "$hits" ]]; then
    echo "secret-scan: credential-like text in tracked files:" >&2
    echo "$hits" >&2
    status=1
  fi
fi

# Portable ERE (grep -P is not available everywhere); .env.example is allowed.
bad=$(printf '%s\n' "$files" | grep -E "$FORBIDDEN" | grep -vE '(^|/)\.env\.example$' || true)
if [[ -n "$bad" ]]; then
  echo "secret-scan: forbidden files are tracked/staged:" >&2
  echo "$bad" >&2
  status=1
fi

[[ $status -eq 0 ]] && echo "secret-scan: clean"
exit $status
