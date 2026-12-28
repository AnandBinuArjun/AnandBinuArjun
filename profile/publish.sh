#!/usr/bin/env bash
# Only invoked by the profile workflow after the candidate has passed validation.
set -euo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add README.md profile/reports profile/cards profile/exports profile/history.json profile/matrix.json profile/Anand-CV.pdf
if git diff --cached --quiet; then exit 0; fi
git commit -m "Refresh profile cards"
candidate=$(git rev-parse HEAD)
branch=$(git branch --show-current)
test -n "$branch"
git push origin "HEAD:refs/heads/$branch"
# Inspect the committed output in isolation. No untracked cache or build files.
verify=$(mktemp -d)
trap 'git worktree remove --force "$verify" 2>/dev/null || true' EXIT
git worktree add -q --detach "$verify" "$candidate"
ln -s "$PWD/node_modules" "$verify/node_modules"
if ! (cd "$verify" && node profile/check.mjs); then
  echo "::error::Published output failed validation. Checking for concurrent changes."
  latest=$(git ls-remote origin "refs/heads/$branch" | cut -f1)
  if [[ "$latest" == "$candidate" ]]; then
    git revert --no-edit "$candidate"
    git push origin "HEAD:refs/heads/$branch"
    echo "Restored the previous generated files." >> "$GITHUB_STEP_SUMMARY"
  else
    echo "::warning::The branch changed. Automatic revert skipped."
  fi
  exit 1
fi
echo "Validated the committed profile at $candidate" >> "$GITHUB_STEP_SUMMARY"
