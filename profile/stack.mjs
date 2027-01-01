import { collect } from "./signals.mjs";
import { indicators } from "./review.mjs";
import { parse } from "smol-toml";

export const groups = [
  "Professional tools",
  "Languages",
  "Frontend",
  "Backend",
  "Cloud & DevOps",
  "Databases",
  "AI & ML",
];
// Only map explicit project declarations. Do not traverse lockfiles, download packages or execute project code.
const registry = new Map();
const categories = new Map();
function define(category, definitions) {
  for (const [name, packages] of Object.entries(definitions)) {
    categories.set(name, category);
    for (const key of packages.split(" ")) if (key) registry.set(key, name);
  }
}
define(1, {
  TypeScript: "typescript",
  JavaScript: "",
  Python: "",
  Java: "",
  Rust: "",
  Go: "",
  "C#": "",
  "C++": "",
  C: "",
  Ruby: "",
  Kotlin: "",
  Swift: "",
  PHP: "",
  Dart: "",
  HTML: "",
  CSS: "",
  Lua: "",
  Shell: "",
  R: "",
  Scala: "",
  PowerShell: "",
  SQL: "",
  Perl: "",
  Elixir: "",
  Zig: "",
  Julia: "",
  Haskell: "",
  Groovy: "",
  ObjectiveC: "",
  Solidity: "",
  Clojure: "",
  Jupyter: "",
});
define(2, {
  React: "react react-dom",
  "Next.js": "next",
  Vue: "vue",
  Angular: "@angular/core",
  Svelte: "svelte",
  Vite: "vite",
  "Tailwind CSS": "tailwindcss @tailwindcss/vite @tailwindcss/postcss",
  "React Native": "react-native",
  Redux: "redux @reduxjs/toolkit",
  Astro: "astro",
  Nuxt: "nuxt",
  Electron: "electron",
  Bootstrap: "bootstrap",
  Sass: "sass",
  "Three.js": "three",
});
define(3, {
  "Node.js": "@types/node",
  Express: "express",
  FastAPI: "fastapi",
  Django: "django",
  Flask: "flask",
  NestJS: "@nestjs/core",
  Fastify: "fastify",
  GraphQL: "graphql",
  "Spring Boot": "spring-boot-starter spring-boot-starter-web",
  ".NET": "",
  Laravel: "laravel/framework",
  Bun: "@types/bun bun-types",
  Celery: "celery",
  Rails: "rails",
  WebSockets: "ws websockets",
  "Socket.IO": "socket.io",
});
define(4, {
  Docker: "",
  Terraform: "",
  Kubernetes: "kubernetes @kubernetes/client-node",
  AWS: "boto3 aws-sdk",
  Azure: "azure-identity @azure/identity",
  Firebase: "firebase firebase-admin @firebase/app",
  "GitHub Actions": "",
  Linux: "",
  Git: "",
  Vercel: "vercel",
  Ansible: "ansible",
  Cloudflare: "wrangler",
  Nginx: "",
});
define(5, {
  PostgreSQL:
    "pg psycopg psycopg2 psycopg2-binary asyncpg postgres postgresql npgsql",
  MySQL:
    "mysql mysql2 pymysql mysqlclient mysql-connector-python mysql-connector-j",
  Redis: "redis ioredis",
  MongoDB: "mongodb mongoose pymongo motor",
  Supabase: "supabase @supabase/supabase-js @supabase/ssr",
  SQLite: "sqlite3 better-sqlite3 aiosqlite microsoft.data.sqlite",
  Prisma: "prisma @prisma/client",
  Elasticsearch: "elasticsearch @elastic/elasticsearch",
  SQLAlchemy: "sqlalchemy",
  MariaDB: "mariadb",
  SQLModel: "sqlmodel",
  Chroma: "chromadb",
});
define(6, {
  PyTorch: "torch torchvision",
  TensorFlow: "tensorflow tensorflow-cpu",
  Keras: "keras",
  NumPy: "numpy",
  pandas: "pandas",
  "scikit-learn": "scikit-learn",
  OpenAI: "openai",
  Ollama: "ollama",
  LangChain: "langchain langchain-core @langchain/core",
  OpenCV: "opencv-python opencv-python-headless",
  "Hugging Face": "transformers huggingface-hub sentence-transformers",
  XGBoost: "xgboost",
  SciPy: "scipy",
  Jupyter: "jupyter notebook jupyterlab",
});
const aliases = {
  "Jupyter Notebook": "Jupyter",
  "Objective-C": "ObjectiveC",
  Vue: "Vue",
  SCSS: "Sass",
  HCL: null,
};
export const eligible = (r, opt) =>
  !r.isPrivate &&
  !(opt.excludeForks && r.isFork) &&
  !(opt.excludeArchived && r.isArchived);
export function evidence(r, languages = {}) {
  const tech = {};
  for (const [raw, bytes] of Object.entries(languages)) {
    const name = Object.hasOwn(aliases, raw) ? aliases[raw] : raw;
    if (categories.has(name) && bytes > 0)
      tech[name] = Math.max(tech[name] || 0, 0.8);
  }
  return {
    name: r.name,
    pushedAt: r.pushedAt,
    isFork: r.isFork,
    isArchived: r.isArchived,
    pinned: !!r.pinned,
    tech,
  };
}
export function inspect(record, path, text = "") {
  if (
    /(^|\/)(node_modules|vendor|dist|build|target|fixtures|examples|\.venv|venv|coverage|\.next|__pycache__|third.party)\//i.test(
      path,
    )
  )
    return false;
  const file = path.split("/").at(-1).toLowerCase();
  if (/lock|constraints|frozen|generated/.test(file)) return false;
  const add = (name) => {
    record.tech[name] = 1;
  };
  const dep = (raw) => {
    const key = raw.toLowerCase().replaceAll("_", "-");
    const name = registry.get(key);
    if (name) add(name);
    if (key.startsWith("@aws-sdk/")) add("AWS");
  };
  if (
    /^(dockerfile(\..+)?|(.+\.)?dockerfile|(docker-)?compose([.-].+)?\.ya?ml)$/.test(
      file,
    )
  )
    add("Docker");
  if (file.endsWith(".tf")) add("Terraform");
  if (file === "firebase.json") add("Firebase");
  if (/(^|\/)supabase\/config\.toml$/.test(path)) add("Supabase");
  if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(path)) add("GitHub Actions");
  if (file === "go.mod") add("Go");
  if (file === "cargo.toml") add("Rust");
  if (file === "pom.xml") add("Java");
  if (file.endsWith(".csproj")) {
    add("C#");
    add(".NET");
  }
  if (file === "tsconfig.json") add("TypeScript");
  if (file === "pyproject.toml" || /^requirements[^/]*\.txt$/.test(file))
    add("Python");
  if (
    !/^(package\.json|pyproject\.toml|requirements[^/]*\.txt|pom\.xml|[^/]+\.csproj)$/.test(
      file,
    )
  )
    return false;
  if (!text) return true;
  if (
    /^requirements/.test(file) &&
    /autogenerated by|generated by (pip-compile|uv)|# via /i.test(text)
  )
    return true;
  const py = (line) => {
    const match = line.trim().match(/^([A-Za-z0-9_.-]+)/);
    if (match) dep(match[1]);
  };
  if (file === "package.json") {
    const pkg = JSON.parse(text);
    for (const section of [
      "dependencies",
      "devDependencies",
      "optionalDependencies",
      "peerDependencies",
    ])
      Object.keys(pkg[section] || {}).forEach(dep);
    if (
      pkg.engines?.node ||
      Object.values(pkg.scripts || {}).some((s) => /\bnode\s/.test(s))
    )
      add("Node.js");
  } else if (file === "pyproject.toml") {
    const doc = parse(text);
    for (const list of [
      doc.project?.dependencies,
      ...Object.values(doc.project?.["optional-dependencies"] || {}),
      ...Object.values(doc["dependency-groups"] || {}),
    ])
      if (Array.isArray(list))
        list.filter((x) => typeof x === "string").forEach(py);
    Object.keys(doc.tool?.poetry?.dependencies || {}).forEach(dep);
  } else if (file.endsWith(".txt")) {
    for (const line of text.split(/\r?\n/))
      if (!/^\s*(#|-|https?:)/.test(line)) py(line);
  } else {
    const xml = text
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<dependencyManagement>[\s\S]*?<\/dependencyManagement>/g, "");
    for (const m of xml.matchAll(
      /<artifactId>\s*([^<\s]+)\s*<\/artifactId>|<PackageReference\s+Include=["']([^'"]+)/gi,
    ))
      dep(m[1] || m[2]);
  }
  return true;
}
export function selectStack(config, records, now = Date.now()) {
  const opt = config.dynamicStack;
  if (!opt?.enabled) return [{ title: "Stack", items: config.stack }];
  const blocked = new Set(opt.exclude.map((s) => s.toLowerCase()));
  const allowed = (s) => !blocked.has(s.toLowerCase());
  const fixed = [...new Set(opt.alwaysInclude)].filter(allowed);
  const scores = new Map();
  for (const r of records || []) {
    if (!eligible(r, opt)) continue;
    const age = Math.max(
      0,
      (now - Date.parse(r.pushedAt || "1970-01-01")) / 86400000,
    );
    for (const [name, strength] of Object.entries(r.tech)) {
      if (!categories.has(name) || fixed.includes(name) || !allowed(name))
        continue;
      const entry = scores.get(name) || {
        n: 0,
        recent: 0,
        evidence: 0,
        pinned: 0,
      };
      entry.n++;
      entry.recent = Math.max(entry.recent, 2 ** (-age / 90));
      entry.evidence += strength;
      entry.pinned = Math.max(entry.pinned, Number(r.pinned || false));
      scores.set(name, entry);
    }
  }
  const top = Math.max(1, ...Array.from(scores.values(), (s) => s.n));
  const score = (s) =>
    (40 * s.n) / top + 30 * s.recent + (20 * s.evidence) / s.n + 10 * s.pinned;
  const names = records
    ? [...scores]
        .sort(([a, x], [b, y]) => score(y) - score(x) || a.localeCompare(b))
        .map(([name]) => name)
    : config.stack.filter((name) => !fixed.includes(name) && allowed(name));
  // Reserve one spot for each represented category, then fill by global score.
  const seen = new Set();
  const first = [],
    rest = [];
  for (const name of names) {
    const group = categories.get(name);
    if (seen.has(group)) rest.push(name);
    else {
      seen.add(group);
      first.push(name);
    }
  }
  const rows = groups.map((title) => ({ title, items: [] }));
  for (const name of fixed.slice(0, opt.maxTechnologies))
    rows[0].items.push(name);
  for (const name of [...first, ...rest].slice(
    0,
    Math.max(0, opt.maxTechnologies - fixed.length),
  ))
    rows[categories.get(name) ?? 4].items.push(name);
  return rows.filter((r) => r.items.length);
}

// Read public source metadata as data only. Never run commands from a project.
export async function scanRepository(
  repo,
  languages,
  token,
  request = fetch,
  options = {},
  graphql,
) {
  const record = evidence(repo, languages);
  const sha = repo.defaultBranchRef?.target?.oid;
  if (!sha) return record;
  const base = "https://api.github.com/repos/" + repo.nameWithOwner + "/git/";
  const maxFiles = Math.min(64, Math.max(1, options.maxFilesPerRepository ?? 6));
  const maxManifests = Math.min(16, Math.max(1, options.maxManifestsPerRepository ?? 2));
  async function get(path) {
    const blobMatch = path.match(/^blobs\/(.+)$/);
    if (blobMatch && graphql) {
      const file = bySha.get(blobMatch[1]);
      if (!file) return null;
      const [owner, name] = repo.nameWithOwner.split("/");
      const data = await graphql(
        `query($owner:String!,$name:String!,$expression:String!){
          repository(owner:$owner,name:$name){
            object(expression:$expression){... on Blob{text isBinary}}
          }
        }`,
        { owner, name, expression: "HEAD:" + file.path },
      );
      const blob = data.repository?.object;
      if (!blob || blob.isBinary || typeof blob.text !== "string") return null;
      return {
        encoding: "base64",
        content: Buffer.from(blob.text, "utf8").toString("base64"),
      };
    }
    const res = await request(base + path, {
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
      },
      signal: AbortSignal.timeout(25000),
    });
    if ([403, 404, 409, 410, 451].includes(res.status)) {
      console.warn(
        "Optional source unavailable for " +
          repo.name +
          " (HTTP " +
          res.status +
          ")",
      );
      return null;
    }
    if (!res.ok)
      throw Error(
        "Stack scan failed for " + repo.name + " (HTTP " + res.status + ")",
      );
    return res.json();
  }
  let listing;
  if (graphql) {
    const [owner, name] = repo.nameWithOwner.split("/");
    let directories = 0;
    let truncated = false;
    async function readTree(expression, prefix = "") {
      if (++directories > (options.maxDirectoriesPerRepository ?? 80)) {
        truncated = true;
        return [];
      }
      const data = await graphql(
        `query($owner:String!,$name:String!,$expression:String!){
          repository(owner:$owner,name:$name){
            object(expression:$expression){
              ... on Commit { tree { entries { name type oid mode object { ... on Blob { byteSize } } } } }
              ... on Tree { entries { name type oid mode object { ... on Blob { byteSize } } } }
            }
          }
        }`,
        { owner, name, expression },
      );
      const object = data.repository?.object;
      if (!object) {
        truncated = true;
        return [];
      }
      const entries = object.tree?.entries ?? object.entries ?? [];
      const rows = [];
      for (const entry of entries) {
        const path = prefix ? prefix + "/" + entry.name : entry.name;
        if (entry.type === "TREE") {
          rows.push(...(await readTree("HEAD:" + path, path)));
        } else if (entry.type === "BLOB") {
          rows.push({
            path,
            type: "blob",
            mode: entry.mode || "100644",
            size: entry.object?.byteSize ?? 0,
            sha: entry.oid,
          });
        }
      }
      return rows;
    }
    listing = { tree: await readTree("HEAD"), truncated };
  } else {
    listing = await get("trees/" + sha + "?recursive=1");
  }
  if (!listing) return record;
  const { tree, truncated } = listing;
  const bySha = new Map(
    tree.filter((f) => f.type === "blob").map((f) => [f.sha, f]),
  );
  if (truncated) console.warn("Partial tree: " + repo.name);
  const paths = new Set(
    tree
      .filter((f) => f.type === "blob" && f.mode !== "120000")
      .map((f) => f.path),
  );
  if (!truncated)
    record.files = Object.fromEntries(
      indicators.map((path) => [path, paths.has(path)]),
    );
  record.signals = await collect(tree, get, maxFiles);
  record.signals.partial ||= !!truncated;
  const manifests = [];
  for (const f of tree) {
    if (f.type !== "blob" || f.mode === "120000") continue;
    if (inspect(record, f.path) && f.size <= 160000) manifests.push(f);
  }
  manifests.sort(
    (a, b) =>
      a.path.split("/").length - b.path.split("/").length ||
      a.path.localeCompare(b.path),
  );
  if (manifests.length > maxManifests) record.signals.partial = true;
  if (manifests.length > maxManifests)
    console.warn("Manifest limit reached for " + repo.name);
  for (const f of manifests.slice(0, maxManifests)) {
    const blob = await get("blobs/" + f.sha);
    if (blob?.encoding !== "base64") continue;
    try {
      inspect(
        record,
        f.path,
        Buffer.from(blob.content, "base64").toString("utf8"),
      );
    } catch {
      console.warn("Skipped malformed manifest in " + repo.name);
    }
  }
  return record;
}
