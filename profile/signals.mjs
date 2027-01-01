// Extract only recognised public metadata. Never import or execute repository code.
const areas = [
  [
    "Cloud security",
    ["CloudTrail", "AWS", "Azure", "cloud security", "cloud posture"],
  ],
  [
    "Identity security",
    [
      "Entra",
      "Active Directory",
      "privileged access",
      "identity security",
      "IAM",
    ],
  ],
  [
    "Detection engineering",
    ["Sigma", "SIEM", "detection rules", "threat detection", "Zeek"],
  ],
  [
    "Digital forensics",
    ["chain of custody", "forensic", "forensics", "digital evidence", "DFIR"],
  ],
  [
    "Network security",
    ["network security", "firewall", "Suricata", "Snort", "network traffic"],
  ],
  [
    "Threat intelligence",
    ["threat intelligence", "STIX", "TAXII", "threat hunting"],
  ],
  ["Access control", ["RBAC", "role-based access", "least privilege", "MFA"]],
  [
    "Incident response",
    ["incident response", "incident triage", "SOAR", "incident management"],
  ],
  ["Application security", ["OWASP", "application security", "API security"]],
  [
    "Data protection",
    ["data protection", "encryption at rest", "data privacy"],
  ],
];
const names = [
  "FastAPI",
  "PostgreSQL",
  "Docker",
  "Redis",
  "React",
  "TypeScript",
  "Python",
  "Terraform",
  "Kubernetes",
  "Flask",
  "SQLite",
  "Next.js",
  "Django",
];
const has = (s, k) =>
  new RegExp("\\b" + k.replaceAll(".", "\\.") + "\\b", "i").test(s);
export function signals(files) {
  const readme = Object.keys(files).find((p) => /^readme\.md$/i.test(p));
  const docs = (files[readme] || "")
    .split(/\r?\n/)
    .filter((l) => !/^\s*[-*] \[ \]/.test(l))
    .join("\n");
  const skills = areas
    .map(([area, t]) => ({
      area,
      hits: t.filter((k) => has(docs, k)),
      path: readme,
    }))
    .filter((x) => x.hits.length);
  const tech = names.filter((k) => has(docs, k));
  const rules = [];
  for (const [path, body] of Object.entries(files)) {
    if (/(^|\/)detections\/engine\.py$/i.test(path)) {
      for (const [, id, tid] of body.matchAll(
        /rule_id\s*=\s*["'](DET-[A-Z0-9-]+)["'](?:(?!rule_id\s*=)[\s\S]){0,1800}?mitre_technique\s*=\s*["'](T\d{4}(?:\.\d{3})?)["']/g,
      ))
        rules.push({ kind: "Cloud", id, path, ids: [tid] });
    } else if (
      /\.ya?ml$/i.test(path) &&
      /^(?:logsource|detection):/m.test(body) &&
      /^detection:/m.test(body) &&
      /^logsource:/m.test(body)
    ) {
      const id = body.match(/^id:\s*["']?([a-f0-9-]{32,36})/im)?.[1];
      if (id)
        rules.push({
          kind: "Sigma",
          id,
          path,
          ids: [
            ...new Set(
              Array.from(
                body.matchAll(/attack\.(t\d{4}(?:\.\d{3})?)\b/gi),
                (m) => m[1].toUpperCase(),
              ),
            ),
          ],
        });
    } else if (/\.yara?$/i.test(path)) {
      for (const [, id] of body
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(
          /^\s*(?:(?:private|global)\s+)?rule\s+(\w+)\s*(?::[\w\s]+)?\{/gm,
        ))
        rules.push({ kind: "YARA", id, path, ids: [] });
    }
  }
  return { skills, tech, rules, readme, paths: Object.keys(files) };
}
export async function collect(tree, get, maxFiles = 24) {
  const files = {};
  const items = tree.filter(
    (f) =>
      f.type === "blob" &&
      f.mode !== "120000" &&
      f.size <= 180000 &&
      !/(?:^|\/)(?:vendor|examples?|node_modules|fixtures?|tests?|samples?|dist|build)\//i.test(
        f.path,
      ) &&
      (/^(?:README\.md|SECURITY\.md|docs\/evidence\/VERIFICATION_REPORT\.md|docs\/ATTACK_COVERAGE\.md|detections\/engine\.py)$/i.test(
        f.path,
      ) ||
        /^(?:[\w.-]+\/)*(?:sigma|rules|detections|yara)\/[\w./-]+\.(?:ya?ml|yara?)$/i.test(
          f.path,
        )),
  );
  items.sort(
    (a, b) =>
      Number(/\.(ya?ml|yara?)$/i.test(a.path)) -
      Number(/\.(ya?ml|yara?)$/i.test(b.path)),
  );
  for (const f of items.slice(0, Math.max(0, Math.min(64, maxFiles)))) {
    const b = await get("blobs/" + f.sha);
    if (b?.encoding === "base64")
      files[f.path] = Buffer.from(b.content, "base64").toString("utf8");
  }
  return {
    ...signals(files),
    partial: items.length !== Object.keys(files).length,
  };
}
export function ranking(c, d) {
  const list = (d.repositories || [])
    .filter(
      (r) =>
        !r.isFork &&
        !r.isPrivate &&
        !r.isArchived &&
        r.name.toLowerCase() !== c.username.toLowerCase(),
    )
    .map((r) => {
      const p = r.signals || {},
        skills = p.skills || [];
      const reviewed = c.review?.showcase?.find(
        (x) =>
          x[2].toLowerCase() === r.name.toLowerCase() &&
          p.paths?.includes(x[3]),
      );
      const age = (Date.parse(d.asOf) - Date.parse(r.pushedAt)) / 86400000;
      const recency = age >= 0 && age < 90 ? Math.round(18 - age / 5) : 0;
      const primary =
        reviewed?.[0] === "SOC engineering"
          ? "Detection engineering"
          : reviewed?.[0] ||
            [...skills].sort((a, b) => b.hits.length - a.hits.length)[0]?.area;
      const score =
        (reviewed ? 23 : 0) +
        Math.min(20, skills.length * 5) +
        (p.rules?.length ? 12 : 0) +
        recency +
        Math.min(10, new Set(r.sampleDates || []).size * 2) +
        Object.values(r.files || {}).filter(Boolean).length * 2 +
        (c.sync.pins && d.pinned?.includes(r.name) ? 7 : 0);
      return {
        r,
        p,
        skills,
        reviewed,
        primary,
        score,
        name: reviewed?.[1] || r.name,
      };
    })
    .filter((x) => x.primary)
    .sort((a, b) => b.score - a.score || a.r.name.localeCompare(b.r.name));
  const leaders = [],
    seen = new Set();
  for (const v of list)
    if (!seen.has(v.primary)) {
      seen.add(v.primary);
      leaders.push(v);
    }
  return [...leaders, ...list.filter((v) => !leaders.includes(v))];
}
const link = (r, p) =>
  r.url +
  "/blob/" +
  (r.oid || "HEAD") +
  "/" +
  p.split("/").map(encodeURIComponent).join("/");
export function portfolio(c, d, matrix) {
  const ranked = ranking(c, d),
    bySkill = new Map(),
    byTech = new Map();
  for (const v of ranked) {
    for (const s of v.skills) {
      const current = bySkill.get(s.area);
      if (!current || (s.area === v.primary && current.v.primary !== s.area))
        bySkill.set(s.area, { ...s, v, url: link(v.r, s.path) });
    }
    const record = d.stackRecords?.find((x) => x.name === v.r.name);
    for (const t of new Set(
      [
        v.r.language,
        ...(v.p.tech || []),
        ...Object.keys(record?.tech || {}),
      ].filter(Boolean),
    )) {
      if (!byTech.has(t)) byTech.set(t, []);
      byTech.get(t).push(v);
    }
  }
  const skills = areas
    .map(([a]) => bySkill.get(a))
    .filter(Boolean)
    .slice(0, 8);
  const routes = [...byTech]
    .filter(([, vs]) => vs.length >= 2)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 3);
  const sources = [],
    ids = new Set(),
    seen = new Set();
  for (const r of d.repositories.filter(
    (r) => !r.isArchived && !r.isFork && !r.isPrivate,
  )) {
    if (r.name === c.review.showcase[2][2] && matrix) {
      const mapped = [...new Set(matrix.rows.flatMap((row) => row[2]))];
      sources.push({
        name: r.name,
        kind: "Sigma",
        total: matrix.total,
        ids: mapped,
        url: link(
          { ...r, oid: d.matrix ? r.oid : null },
          "docs/ATTACK_COVERAGE.md",
        ),
        date: matrix.date,
      });
      mapped.forEach((t) => ids.add(t));
    }
    for (const rule of r.signals?.rules || []) {
      if (matrix && r.name === c.review.showcase[2][2] && rule.kind === "Sigma")
        continue;
      const key = [r.name, rule.kind, rule.id].join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      let group = sources.find(
        (s) => s.name === r.name && s.kind === rule.kind,
      );
      if (!group) {
        group = {
          name: r.name,
          kind: rule.kind,
          total: 0,
          ids: [],
          url: link(r, rule.path),
          date: d.signalDate || d.asOf,
          files: [],
        };
        sources.push(group);
      }
      group.total++;
      group.files.push({ id: rule.id, url: link(r, rule.path), ids: rule.ids });
      for (const tid of rule.ids) {
        ids.add(tid);
        if (!group.ids.includes(tid)) group.ids.push(tid);
      }
    }
  }
  const total = sources.reduce((n, s) => n + s.total, 0);
  const projects = new Set(sources.map((s) => s.name)).size;
  const focus = [...new Set(ranked.map((v) => v.primary.toLowerCase()))].slice(
    0,
    3,
  );
  const summary = focus.length
    ? "My projects cover " + new Intl.ListFormat("en-GB").format(focus) + "."
    : "Explore my public engineering projects.";
  const detail = total
    ? total +
      " detection rules across " +
      projects +
      " " +
      (projects === 1 ? "repository" : "repositories") +
      " · " +
      ids.size +
      " unique ATT&CK IDs."
    : "Open the project reports for supporting documentation.";
  return {
    ranked,
    skills,
    routes,
    sources,
    ids: [...ids],
    total,
    projects,
    summary,
    detail,
  };
}
