#!/usr/bin/env bash
# Push generated assets without overwriting concurrent publishers.
# Workflows check out the current branch head before rendering, then retry stale pushes.
set -euo pipefail
branch="${GITHUB_REF_NAME:-$(git branch --show-current)}"
test -n "$branch"

for attempt in 1 2 3; do
  git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
  if ! git rebase "refs/remotes/origin/$branch"; then
    git rebase --abort || true
    echo "::error::Generated files conflict with newer changes on $branch; refusing to overwrite them."
    exit 1
  fi
  if git push origin "HEAD:refs/heads/$branch"; then
    exit 0
  fi
  if [[ "$attempt" -lt 3 ]]; then
    echo "::warning::Another publisher advanced $branch; retrying rebase ($attempt/3)."
  fi
done

echo "::error::Could not publish generated files after three rebase attempts."
exit 1
