# Animated GitHub profile

Copy the project into the root of your GitHub profile repository, including .github and .gitignore. Back up any existing README before replacing it. Review profile/config.json before publishing. Recent pushes are drawn from public repository metadata. Disable sync.activity to use the four manual entries.

Use Node.js 24. From the repository root run

```sh
npm ci
npm run fetch
npm run render
npm test
npm run preview
```

Open http://127.0.0.1:4173/ or open preview.html directly. Restart the server after rendering. The preview contains both themes and is ignored by Git.

The fetch step uses GITHUB_TOKEN if available. Without it the renderer uses a matching cache or the included dated public snapshot. Never store a token in the config. After your first push, check Actions → Profile cards. The workflow uses the automatic repository token and needs write access to the branch.

Activity uses GitHub's contribution year for commits, issues and pull requests. Stars are received across owned public repositories. Languages are by bytes in owned public non-forks, rounded to 100 squares. The streak counts through yesterday when today is still empty. All streaks are limited to the displayed calendar.

The portrait comes from the public GitHub avatar. To use a local replacement, disable sync.avatar and use a square face crop, update photo and clear mask in the config for a transparent background. The optional mask is a path on a 155 × 155 canvas. Keep the header to eight English letters and descriptions to three short lines. Stack entries use Simple Icons titles.

Contribution City uses one block per calendar day, with taller blocks on busier days. The radar uses a shared logarithmic scale. Reviews count pull request review contributions. Forks are summed across original public repositories. Peak day shows the highest daily contribution count in the displayed year.

The expanded layout uses the portfolio, intro, impact, expertise, education, research and music entries in profile/config.json. Keep the six counters and eight expertise tiles concise. The security event sequence illustrates a simulated workflow. The impact figures are manually configured and independent of GitHub activity.

## Automatic technology stack

The scheduled workflow runs daily at 03:17 UTC. A push to an unrelated repository appears after the next successful refresh. To refresh sooner, run Profile cards manually in GitHub Actions. The built-in token is passed only to the fetch step.

Edit dynamicStack in profile/config.json. The default limit is 32 including six alwaysInclude entries. The exclude list takes priority over pins. The excludeForks and excludeArchived options affect stack detection only. Setting enabled to false uses the manual stack array. Without a token or a matching cache, that same array supplies the offline snapshot alongside the pinned tools. The included snapshot uses public primary languages and selected project manifests. It is not a full authenticated run.

The fetcher reads owned public repositories, language totals, push dates and pinned projects. It checks the default branch recursively for known config files and direct package declarations in package.json, pyproject.toml, requirements text files, pom.xml and C# projects. It skips symlinks, common vendor folders and lockfiles. Each repository is limited to 16 manifests up to 160 KB each, shallowest paths first. Truncated trees and malformed files can reduce coverage. No repository code is run. A failed API request stops the refresh before publishing changes.

A configured technology can be detected only if the scanner recognises its language, marker or dependency. A dependency is evidence of project use, not a proficiency rating. Plain requirements files may include manually listed transitive packages. Ranking weights are 40% repository frequency, 30% most recent push with a 90-day half-life, 20% evidence strength and 10% pinned project presence. The highest-ranked technology in each populated category gets a place first, subject to the overall limit. Empty categories are hidden. Only the generated cards and README are committed by the workflow.

## Full profile edition

The standalone preview opens without a server. Expand the nine disclosure headings for the full profile. The availability card opens email. The next two buttons download the CV and project catalogue. The monthly and annual cards link to 1080 × 1350 PNG exports. Preview downloads work in a regular browser. GitHub displays the linked file, with its own download control. Half-width cards stack on narrow screens in the preview. GitHub controls its own image layout.

### Public information

Only edit profile/config.json for personalisation. The included CV, email address, professional figures, country descriptions and certification names are manually configured. The CV uses the full name in the configuration. The header uses the public first name when it fits the pixel alphabet. The public bio is shortened and unsupported characters are omitted. Do not put private documents or access tokens in this repository. The birthday field is public month-day data. It is set to 09-11. Set it to null to disable the birthday, or set seasonal to false to disable all occasion effects.

The sync options control automatic identity, avatar, bio, social links, pinned projects and recent pushes. A changed avatar is cropped by Sharp's attention algorithm. The original hand-fitted mask applies only to the original local portrait. GitHub's public website, Instagram and LinkedIn links take priority if present. Email remains manual. RHCSA and RHCE appear by name only. Personal references are omitted.

Project priority is sync.featured overrides, ranked security projects when sync.rankSecurity is enabled, eligible pins, configured projects and then other owned public originals. Only the first four are shown. A repository illustration is a deterministic pixel mark. Its graph shows the last 30 default-branch commits binned over 26 weeks, or the last known push when history is missing. CI is the latest available Actions run, not a guarantee of project health. Dashes indicate missing data. Configured site checks use HTTPS HEAD requests, report errors in the job log and never send the GitHub token to third parties. Add project site URLs in sync.sites. Only listed domains are probed.

### Data and comparisons

The offline snapshot is dated 27 December 2026. It uses GitHub public user, repository, search and calendar data. GitHub displayed 1,008 on the rolling-year heading and the 365 visible daily values summed to 1,000. The snapshot uses the individual daily cells. Year-to-date starts on 1 January and is a different period. The snapshot uses commit search and public issue and PR searches, primary language by repository count, last pushes and selected public manifest evidence. The API refresh replaces these with GraphQL contribution counts, non-fork language bytes, review contributions and available project details. Unavailable reviews are replaced with a labelled stars axis in the offline radar.

The scheduled job runs at 03:17 UTC. The date of the last successful refresh controls the seasonal display. The workflow keeps up to 400 daily observations in profile/history.json. Repository growth, language mix, new tools and net star and release changes need prior observations. New tools are newly visible in the ranked stack, not proof of the date a skill was learned. Period deltas require an observation from the previous period's final day. Current public repository counts can decrease after deletions or visibility changes. PR merge percentage means merged divided by all authored public PRs, including open PRs. External merges exclude repositories under the profile owner's login.

The live job stops before committing if required data cannot be fetched, the API budget is exhausted or validation fails. Existing published cards remain available. Offline snapshots are blocked by the CI render guard. The local cache and raw avatar are ignored by Git. The tests check SVG structure, link targets, export dimensions, seasonal logic, ranking, retry behaviour and four stable artwork silhouettes in both themes.

Land silhouettes were sampled from Natural Earth 1:110m land polygons, public domain (https://www.naturalearthdata.com/). Locations are approximate country markers for professional context. The network sequence is simulated. No live security events are collected.

## Evidence and maintenance

Edit review.showcase in profile/config.json for the four role-specific case studies and linked CV projects. Their narrative statements are reviewed snapshots. The ATT&CK breakdown uses the latest available dated matrix. Recheck the linked sources when updating lastReviewed. The twin, workspace, fingerprint and garden are illustrations. No biometric data is collected.

Monthly reports in profile/reports include the arithmetic behind the charts, site checks, inactivity and exact file checks. A file count cannot establish security. Missing issues or releases appear as dashes. Authenticated runs keep a monthly backup and compare public repository IDs for renames and changes. A missing public repository could have been deleted, transferred or made private. The workflow records failures in Actions. GitHub notification delivery depends on your Actions notification settings. Dependabot checks weekly.

The exports directory includes a LinkedIn image, an Instagram carousel, captions and a portfolio CSV. Nothing is posted automatically.

## Role guide and evidence dashboards

The standalone HTML starts in dark mode. Switch between the dark and light versions with the preview links. Open the featured projects heading for the detailed metrics report. Edit review.showcase and its matching review.keywords lists in config.json to control the four specialisms. Project suggestions use public metadata. Review case study statements separately. The CV links skills to related project examples and uses the current project language and revision.

The offline preview uses 27 December 2026 public data, eight sampled repository histories and one saved stack observation. The CyberRange matrix was read on 28 December. During an authenticated refresh the generator reads the current CyberRange coverage document and checks the declared totals. If the source is missing or inconsistent the last dated matrix remains visible. The dashboard describes documented synthetic tests. The file panel checks exact paths only. Commit activity uses up to 30 recent commits on each default branch. The stack timeline records changes in displayed tools, including ranking changes.

The workflow runs validation before publication and checks the committed output in a clean worktree. A failed committed-output check reverts only the new automated commit if the branch still points to it. A changed branch is left untouched. Failures during fetching or rendering stop before publication. Workflow summaries record job status and card size. The publication script is for GitHub Actions only.

## Dynamic security evidence

The local preview combines repository metadata from 27 December with documentation checked on 28 December 2026 for 12 public repositories. The authenticated job scans eligible repository trees and reads up to 64 selected small documentation and rule files per project. The evaluator recognises standard Sigma IDs, named YARA declarations and CloudSentinel definition pairs. The dated CyberRange matrix takes precedence over its individual Sigma files. Rules are counted per repository and type. Technique IDs are counted once across all sources. Absent sources and unrecognised formats can lower counts. The scanner never executes downloaded code.

The security topics come from documented terms. Technology connections can also use repository languages and supported dependencies. The report links to sources. These matches do not certify skills. Manual employment, qualifications and reviewed project statements remain under your control. Ranking considers recent public activity, documentation, maintenance files, rule definitions, pins and reviewed evidence. One project per primary area is shown first. Set sync.rankSecurity to false for manual priority.


## CI and security maintenance

Pull requests run a read-only CI workflow that installs the exact npm lockfile, runs the full test and generated-output checks, audits npm advisories at high severity, and compiles the Python scripts. The profile publishing workflows use a shared non-cancelling concurrency group so two main-branch publishers cannot overwrite each other. Keep write permissions limited to the publishing job.

Python animation dependencies are pinned in `requirements/profile-motion.txt` and `requirements/security-ui-motion.txt`. Update those pins deliberately and validate generated GIFs before merging. Third-party GitHub Actions should use full commit-SHA references; update the SHA only after verifying the intended release.

Review `SECURITY.md` before reporting or handling vulnerabilities. The repository currently has no license; choose and add one only after deciding the reuse terms. The CV PDF is publicly accessible from this repository, so review its contents and metadata before publishing changes.


Generated publisher workflows are configured to write assets only on `main`. Pull-request branches run validation without committing generated output.

## Profile data API budget

The dynamic stack scanner inspects the four most recently pushed eligible public repositories, up to six evidence files and two dependency manifests per repository. This bounds REST API usage while keeping the stack evidence-based. If the GitHub Actions token still reaches a rate limit, add a fine-grained or classic read-only token with access to public repositories as the repository secret `PROFILE_TOKEN`; workflows prefer it and fall back to `GITHUB_TOKEN`.

The profile refresh uses GraphQL for cross-repository tree/blob evidence and bounded REST fallback.

