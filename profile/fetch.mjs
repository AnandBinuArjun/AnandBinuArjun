import { refreshMatrix } from "./evidence.mjs";
import { validateCalendar } from "./review.mjs";
import { retry, avatar, enrich } from "./sync.mjs";
const config = JSON.parse(
  await readFile(new URL("config.json", import.meta.url)),
);
const asOf = new Date().toISOString().slice(0, 10);
const year = Number(asOf.slice(0, 4));
import { eligible, scanCandidates, scanRepository } from "./stack.mjs";
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("No GITHUB_TOKEN. Leaving the cache unchanged.");
  process.exit(0);
}
const { username, dynamicStack } = JSON.parse(
  await readFile(new URL("config.json", import.meta.url)),
);
async function query(query, variables) {
  const response = await retry("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) throw Error("GraphQL HTTP " + response.status);
  const { errors, data } = await response.json();
  if (errors?.length) throw Error(errors.map((e) => e.message).join("\n"));
  return data;
}
const langFields = "edges{size node{name}} pageInfo{hasNextPage endCursor}";
const { user } = await query(
  `query($username:String!){user(login:$username){
 name location bio createdAt websiteUrl avatarUrl socialAccounts(first:10){nodes{url}}
 pinnedItems(first:6,types:[REPOSITORY]){nodes{... on Repository{id name isPrivate}}}
 followers{totalCount}
 contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions
 commitContributionsByRepository(maxRepositories:100){repository{id isPrivate} contributions{totalCount}}
 contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
}}`,
  { username },
);
const pinned = new Set(user.pinnedItems.nodes.map((r) => r.id));
const c = user.contributionsCollection;
const result = {
  username,
  followers: user.followers.totalCount,
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  reviews: c.totalPullRequestReviewContributions,
  forks: 0,
  total: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => [d.date, d.contributionCount]),
  ),
  repos: 0,
  repositories: [],
  stars: 0,
  languages: {},
  stackRecords: dynamicStack?.enabled ? [] : undefined,
};
let after = null;
do {
  const {
    user: { repositories: page },
  } = await query(
    `query($username:String!,$after:String){user(login:$username){
 repositories(first:20,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC){
 nodes{id name nameWithOwner url homepageUrl description createdAt primaryLanguage{name} licenseInfo{spdxId} releases(first:20,orderBy:{field:CREATED_AT,direction:DESC}){totalCount nodes{publishedAt tagName}}
 issues(first:20,states:[CLOSED],orderBy:{field:UPDATED_AT,direction:DESC}){nodes{createdAt closedAt}} isArchived isPrivate pushedAt defaultBranchRef{target{oid ... on Commit{history(first:30){nodes{committedDate}}}}} stargazerCount forkCount isFork languages(first:50){${langFields}}} pageInfo{hasNextPage endCursor}}}}`,
    { username, after },
  );
  for (const repo of page.nodes) {
    result.repos++;
    result.stars += repo.stargazerCount;
    const include = dynamicStack?.enabled && eligible(repo, dynamicStack);
    if (repo.isFork && !include) continue;
    if (!repo.isFork) result.forks += repo.forkCount;
    const languages = {};

    let p = repo.languages;
    while (p) {
      for (const { size, node } of p.edges) {
        languages[node.name] = size;
        if (!repo.isFork)
          result.languages[node.name] =
            (result.languages[node.name] || 0) + size;
      }
      if (!p.pageInfo.hasNextPage) break;
      const { node } = await query(
        `query($id:ID!,$after:String!){node(id:$id){... on Repository{languages(first:50,after:$after){${langFields}}}}}`,
        { id: repo.id, after: p.pageInfo.endCursor },
      );
      p = node.languages;
    }
    result.repositories.push({
      id: repo.id,
      name: repo.name,
      nameWithOwner: repo.nameWithOwner,
      url: repo.url,
      homepage: repo.homepageUrl,
      description: repo.description,
      language: repo.primaryLanguage?.name,
      license: repo.licenseInfo?.spdxId,
      createdAt: repo.createdAt,
      pushedAt: repo.pushedAt,
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      isFork: repo.isFork,
      isArchived: repo.isArchived,
      sampleDates: repo.defaultBranchRef?.target?.history?.nodes.map((x) =>
        x.committedDate.slice(0, 10),
      ),
      oid: repo.defaultBranchRef?.target?.oid,
      languages,
      releases: repo.releases.totalCount,
      release: repo.releases.nodes?.find((n) => n.publishedAt)?.tagName ?? null,
      release90: (repo.releases.nodes || []).filter(
        (n) =>
          n.publishedAt &&
          Date.now() - Date.parse(n.publishedAt) <= 90 * 86400000,
      ).length,
      closedHours: (repo.issues?.nodes || [])
        .filter((n) => n.closedAt)
        .map(
          (n) => (Date.parse(n.closedAt) - Date.parse(n.createdAt)) / 3600000,
        ),
    });
  }
  after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (after);
if (dynamicStack?.enabled) {
  const priorityNames = new Set(
    (config.review?.showcase || []).map((item) => String(item[2]).toLowerCase()),
  );
  const candidates = scanCandidates(
    result.repositories,
    pinned,
    dynamicStack,
    priorityNames,
  );
  for (const repo of candidates) {
    repo.pinned = pinned.has(repo.id);
    const input = {
      ...repo,
      defaultBranchRef: repo.oid ? { target: { oid: repo.oid } } : null,
    };
    const record = await scanRepository(
      input,
      repo.languages,
      token,
      retry,
      dynamicStack,
    );
    repo.files = record.files;
    repo.signals = record.signals;
    result.stackRecords.push(record);
  }
}
const dir = new URL("data/", import.meta.url);
await mkdir(dir, { recursive: true });
result.asOf = asOf;
Object.assign(result, validateCalendar(result));
if (result.total !== result.githubHeadline)
  console.warn(
    "::warning::GitHub headline differs from daily counts. Using daily sum.",
  );
const seed = JSON.parse(
  await readFile(new URL("snapshot.json", import.meta.url)),
);
result.years = seed.username === username ? { ...seed.years } : {};
for (let y = Number(user.createdAt.slice(0, 4)); y < year - 1; y++) {
  if (result.years[y] && y < Number(seed.asOf.slice(0, 4))) continue;
  const history = await query(
    "query($name:String!,$from:DateTime!,$to:DateTime!){user(login:$name){contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}",
    {
      name: username,
      from: y + "-01-01T00:00:00Z",
      to: y + "-12-31T23:59:59Z",
    },
  );
  const months = Array(12).fill(0);
  for (const w of history.user.contributionsCollection.contributionCalendar
    .weeks)
    for (const day of w.contributionDays)
      months[Number(day.date.slice(5, 7)) - 1] += day.contributionCount;
  result.years[y] = months;
}
for (const row of c.commitContributionsByRepository || []) {
  const repo = result.repositories.find((r) => r.id === row.repository.id);
  if (repo && !row.repository.isPrivate)
    repo.authored = row.contributions.totalCount;
}
result.profile = {
  name: user.name,
  bio: user.bio,
  location: user.location,
  createdAt: user.createdAt,
  websiteUrl: user.websiteUrl,
  socialAccounts: user.socialAccounts,
};
result.pinned = user.pinnedItems.nodes
  .filter((r) => !r.isPrivate)
  .map((r) => r.name);
const stats = await query(
  "query($name:String!,$from:DateTime!,$to:DateTime!,$all:String!,$merged:String!,$external:String!){user(login:$name){contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount}}}}} all:search(query:$all,type:ISSUE){issueCount} merged:search(query:$merged,type:ISSUE){issueCount} external:search(query:$external,type:ISSUE){issueCount}}",
  {
    name: username,
    from: year - 1 + "-01-01T00:00:00Z",
    to: year - 1 + "-12-31T23:59:59Z",
    all: "is:public is:pr author:" + username,
    merged: "is:public is:pr is:merged author:" + username,
    external:
      "is:public is:pr is:merged author:" + username + " -user:" + username,
  },
);
result.prior =
  stats.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => [d.date, d.contributionCount]),
  );
result.allPR = stats.all.issueCount;
result.merged = stats.merged.issueCount;
result.external = stats.external.issueCount;
await refreshMatrix(config, result, query);
await enrich(config, result, query, token);
result.avatar = await avatar(config, user, dir);

await writeFile(new URL("github.tmp", dir), JSON.stringify(result, null, 2));
await rename(new URL("github.tmp", dir), new URL("github.json", dir));
