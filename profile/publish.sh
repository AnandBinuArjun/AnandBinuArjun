#!/usr/bin/env bash
# Only invoked by the profile workflow after the candidate has passed validation.
set -euo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add README.md profile/reports profile/cards profile/exports profile/history.json profile/matrix.json profile/Anand-CV.pdf
if git diff --cached --quiet; then exit 0; fi
git commit -m "Refresh profile cards"
branch=$(git branch --show-current)
test -n "$branch"
published=false
for attempt in 1 2 3; do
  git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
  if ! git rebase "refs/remotes/origin/$branch"; then
    git rebase --abort || true
    echo "::error::Generated profile commit conflicts with newer branch changes; refusing to overwrite them."
    exit 1
  fi
  candidate=$(git rev-parse HEAD)
  if git push origin "HEAD:refs/heads/$branch"; then
    published=true
    break
  fi
  if [[ "$attempt" -lt 3 ]]; then
    echo "::warning::Another publisher advanced $branch; retrying rebase ($attempt/3)."
  fi
done
if [[ "$published" != "true" ]]; then
  echo "::error::Could not publish generated profile files after three rebase attempts."
  exit 1
fi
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
