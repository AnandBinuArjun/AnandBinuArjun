import { ranking } from "./signals.mjs";
import snapshot from "./snapshot.json" with { type: "json" };
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import sharp from "sharp";

export const clean = (s, n = 80) =>
  String(s ?? "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7e]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n)
    .trim();
export const https = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
};
export async function retry(url, options = {}, transport = fetch) {
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await transport(url, {
        ...options,
        signal: AbortSignal.timeout(24000),
      });
      if (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0")
        throw Error("API budget exhausted. Keeping previous publication.");
      if (attempt === 2 || ![429, 502, 503, 504, 500].includes(r.status))
        return r;
      const wait = Number(r.headers.get("retry-after") || 2 ** attempt);
      if (wait > 45) return r;
      await sleep(wait * 1000);
    } catch (e) {
      if (attempt === 2 || e.message.includes("budget")) throw e;
      await sleep(750 * 2 ** attempt);
    }
  }
}
export function choose(config, d) {
  const eligible =
    d.repositories?.filter(
      (r) =>
        !r.isPrivate &&
        !r.isArchived &&
        !r.isFork &&
        r.name.toLowerCase() !== config.username.toLowerCase(),
    ) || [];
  const lookup = new Map(eligible.map((r) => [r.name.toLowerCase(), r]));
  if (snapshot.username === config.username) {
    const live = new Map(eligible.filter((r) => r.id).map((r) => [r.id, r]));
    for (const r of snapshot.repositories) {
      if (!lookup.has(r.name.toLowerCase()) && live.has(r.id))
        lookup.set(r.name.toLowerCase(), live.get(r.id));
    }
  }
  const names = [
    ...config.sync.featured,
    ...(config.sync.rankSecurity
      ? ranking(config, d).map((v) => v.r.name)
      : []),
    ...(config.sync.pins ? d.pinned || [] : []),
    ...config.projects.map((p) => p.url.split("/").pop()),
    ...eligible.map((r) => r.name),
  ];
  return [
    ...new Set(names.map((n) => lookup.get(n.toLowerCase())).filter(Boolean)),
  ].slice(0, 4);
}
export function apply(config, d) {
  const c = structuredClone(config),
    p = d.profile || {},
    s = c.sync;
  if (s.identity) {
    const display = clean(p.name, 34);
    if (display) {
      c.fullName = display;
      const first = display.split(" ")[0];
      if (/^[a-z]{1,8}$/i.test(first)) c.name = first.toUpperCase();
    }
    if (clean(p.location)) c.location = clean(p.location, 24);
  }
  if (s.bio && clean(p.bio)) {
    const full = clean(p.bio, 200);
    const phrases = full
      .split("|")
      .map((x) => x.trim())
      .filter(Boolean);
    const headline = phrases.reduce(
      (s, x) =>
        s.length + x.length + 3 <= 78 ? [s, x].filter(Boolean).join(" | ") : s,
      "",
    );
    c.intro = headline || full.slice(0, 74) + "...";
  }
  if (s.links) {
    c.portfolio = https(p.websiteUrl) || c.portfolio;
    c.brands[0][2] = c.portfolio;
    for (const a of p.socialAccounts?.nodes || []) {
      const u = https(a.url);
      if (!u) continue;
      const host = new URL(u).hostname.replace(/^www\./, "");
      if (host === "linkedin.com") c.links.LinkedIn = u;
      if (host === "instagram.com") c.links.Instagram = u;
    }
  }
  const selected = choose(c, d);
  if (d.repositories) {
    c.projects = selected.map((r) => {
      const fallback = config.projects.find(
        (x) => x.url.toLowerCase() === r.url.toLowerCase(),
      );
      return {
        ...r,
        name: clean(fallback?.name || r.name, 24),
        description: clean(
          r.description ||
            fallback?.description ||
            r.language + " project on GitHub.",
          104,
        ),
        language: r.language || "Code",
        tags: (r.tags?.length ? r.tags : fallback?.tags || [])
          .slice(0, 2)
          .map((t) => clean(t, 11)),
      };
    });
    while (c.projects.length < 4)
      c.projects.push({
        name: "Public repositories",
        url: c.links.GitHub + "?tab=repositories",
        description: "Browse available work on GitHub.",
        tags: [],
        language: "Code",
      });
  }
  if (s.activity) {
    const recent = [...(d.repositories || [])]
      .filter(
        (r) =>
          !r.isFork &&
          !r.isPrivate &&
          !r.isArchived &&
          r.pushedAt &&
          r.name.toLowerCase() !== c.username.toLowerCase(),
      )
      .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
      .slice(0, 4);
    if (recent.length)
      c.about = recent.map((r) => ({
        message: "update " + clean(r.name, 37),
        date: r.pushedAt.slice(0, 10),
        hash: r.oid?.slice(0, 7),
      }));
  }
  return c;
}
export async function avatar(c, p, dir) {
  if (
    !c.sync.avatar ||
    !p.avatarUrl ||
    new URL(p.avatarUrl).hostname !== "avatars.githubusercontent.com"
  )
    return;
  const r = await retry(p.avatarUrl, { redirect: "error" });
  if (!r.ok) throw Error("Avatar unavailable");
  const b = Buffer.from(await r.arrayBuffer());
  if (
    createHash("sha256").update(b).digest("hex") === c.sync.originalAvatarSHA256
  )
    return;
  await sharp(b, { limitInputPixels: 24000000 })
    .rotate()
    .resize(400, 400, { position: sharp.strategy.attention })
    .png()
    .toFile(new URL("avatar.png", dir).pathname);
  return "data/avatar.png";
}
export async function enrich(c, d, query, token) {
  const selected = choose(c, d);
  for (const r of selected) {
    const { node } = await query(
      "query($id:ID!){node(id:$id){... on Repository{issues(states:OPEN){totalCount} latestRelease{tagName} repositoryTopics(first:3){nodes{topic{name}}} defaultBranchRef{target{... on Commit{history(first:30){nodes{committedDate}}}}}}}}",
      { id: r.id },
    );
    r.issues = node.issues.totalCount;
    r.release = node.latestRelease?.tagName || null;
    r.tags = node.repositoryTopics.nodes.map((t) => t.topic.name);
    r.commits =
      node.defaultBranchRef?.target?.history?.nodes.map((n) =>
        n.committedDate.slice(0, 10),
      ) || [];
    const run = await retry(
      "https://api.github.com/repos/" +
        r.nameWithOwner +
        "/actions/runs?per_page=1",
      { headers: { Authorization: "Bearer " + token } },
    );
    if (run.ok) {
      const last = (await run.json()).workflow_runs?.[0];
      r.ci = last?.conclusion || last?.status || "None";
    }
  }
  // Link checks are restricted to explicitly configured public sites. No API token is sent.
  if (c.sync.linkChecks) {
    const sites = new Set([
      c.portfolio,
      c.music.url,
      ...Object.values(c.links),
      ...c.brands.map((b) => b[2]),
      ...(c.sync.sites || []),
    ]);
    d.sites = {};
    for (const url of sites) {
      if (!https(url)) continue;
      const host = new URL(url).hostname;
      if (!/^[\w.-]+\.[a-z]{2,}$/i.test(host) || /\.local$/.test(host))
        continue;
      try {
        const res = await fetch(url, {
          method: "HEAD",
          redirect: "manual",
          signal: AbortSignal.timeout(7000),
        });
        const status = res.ok
          ? "Online"
          : res.status < 400
            ? "Redirect"
            : res.status === 404 || res.status === 410
              ? "Broken"
              : "Unchecked";
        d.sites[url] = status;
        if (status === "Broken")
          console.warn("::warning::Broken configured link on " + host);
        for (const r of selected)
          if (https(r.homepage) && new URL(r.homepage).hostname === host)
            r.site = status;
      } catch {
        d.sites[url] = "Unreachable";
        console.warn("::warning::Could not check " + host);
      }
    }
  }
}
