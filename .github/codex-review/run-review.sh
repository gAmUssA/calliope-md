#!/usr/bin/env bash
# Usage: run-review.sh <base-ref> <rules-dir> <review-dir> <output-dir>
# Writes private process.log and final.json files; never emits raw agent output.
# Returns 0 on success, 1 on execution failure, and 2 on invalid arguments.
set -euo pipefail

main() {
  if [[ $# -ne 4 ]]; then
    echo "usage: $0 <base-ref> <rules-dir> <review-dir> <output-dir>" >&2
    return 2
  fi
  local base_ref="$1" rules_dir="$2" review_dir="$3" output_dir="$4"
  umask 077
  mkdir -p "$output_dir"
  chmod 700 "$output_dir"
  git fetch --no-tags origin "$base_ref"
  if ! git merge-base "origin/$base_ref" HEAD >/dev/null; then
    echo "error: cannot resolve the common ancestor with origin/$base_ref — check out full history and rerun the review" >&2
    return 1
  fi
  if ! {
    { printf 'Environment: RULES_DIR=%s BASE_REF=%s\n\n' "$rules_dir" "$base_ref"; cat "$review_dir/prompt.md"; } \
      | codex exec --json --skip-git-repo-check \
          --dangerously-bypass-approvals-and-sandbox \
          --output-schema "$review_dir/schema.json" \
          --output-last-message "$output_dir/final.json" -
  } > "$output_dir/process.log" 2>&1; then
    echo "error: Codex review failed; raw output is withheld to protect credentials. Check the CLI pin and CODEX_AUTH_JSON secret, then rerun the review." >&2
    return 1
  fi
}

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  main "$@"
fi
