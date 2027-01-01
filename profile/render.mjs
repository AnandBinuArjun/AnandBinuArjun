import { evidence, documents } from "./evidence.mjs";
import { gallery } from "./gallery.mjs";
import { reports, validateCalendar } from "./review.mjs";
import { brandAssets } from "./social.mjs";
import { selectStack } from "./stack.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as icons from "simple-icons";
import subset from "subset-font";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = (p) => JSON.parse(fs.readFileSync("profile/" + p));
import { apply, clean, https } from "./sync.mjs";
import { analyse } from "./metrics.mjs";
import { exportsForProfile } from "./exports.mjs";
const config = read("config.json");
const cache =
  fs.existsSync("profile/data/github.json") && read("data/github.json");
const data =
  cache?.username === config.username ? cache : read("snapshot.json");
if (
  data.username !== config.username ||
  !data.days?.length ||
  (process.env.CI === "true" && data.partial)
)
  throw Error("Run an authenticated refresh before publishing this profile");
const sample = false,
  c = apply(config, data);
const range = (n) => Array.from({ length: n }, (_, i) => i);
const rand = (i) => Math.abs(Math.sin(i * 472.7 + 71) * 937) % 1;
const stored = fs.existsSync("profile/history.json")
  ? read("history.json")
  : [];
const tools = selectStack(config, data.stackRecords)
  .filter((r) => r.title !== "Professional tools")
  .flatMap((r) => r.items);
Object.assign(data, validateCalendar(data));
const insights = analyse(data, stored, tools);
const audit = reports(c, data, insights);
const info = evidence(c, data, insights, audit);

import { occasion } from "./metrics.mjs";
const season = occasion(c, data.asOf, data.profile.createdAt);
if (!data.partial)
  fs.writeFileSync(
    "profile/history.json",
    JSON.stringify(insights.history, null, 1) + "\n",
  );
const font = fs.readFileSync(
  "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2",
);
const photo = await sharp("profile/" + (data.avatar || c.photo))
  .resize(155, 155, { position: sharp.strategy.attention })
  .ensureAlpha()
  .composite(
    c.mask && !data.avatar
      ? [
          {
            input: Buffer.from(
              `<svg width="155" height="155"><path d="${c.mask}"/></svg>`,
            ),
            blend: "dest-in",
          },
        ]
      : [],
  )
  .png()
  .toBuffer();
const face = await sharp(photo)
  .resize(40, 40)
  .sharpen({ sigma: 1.1, m1: 1.4, m2: 2 })
  .removeAlpha()
  .greyscale()
  .raw()
  .toBuffer();
const alpha = await sharp(photo)
  .resize(40, 40)
  .extractChannel(3)
  .raw()
  .toBuffer();
const pixels = {
  A: "0e11111f111111",
  B: "1e11111e11111e",
  C: "0f10101010100f",
  D: "1e11111111111e",
  E: "1f10101e10101f",
  F: "1f10101e101010",
  G: "0f10101711110f",
  H: "1111111f111111",
  I: "1f04040404041f",
  J: "0702020212120c",
  K: "11121418141211",
  L: "1010101010101f",
  M: "111b1515111111",
  N: "11191513111111",
  O: "0e11111111110e",
  P: "1e11111e101010",
  Q: "0e11111115120d",
  R: "1e11111e141211",
  S: "0f10100e01011e",
  T: "1f040404040404",
  U: "1111111111110e",
  V: "11111111110a04",
  W: "11111115151b11",
  X: "11110a040a1111",
  Y: "11110a04040404",
  Z: "1f01020408101f",
  " ": "00000000000000",
};
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const frames = {
  pop: "scale(.05)",
  flip: "scaleX(.01)",
  drop: "translateY(-32px)",
  draw: "scaleY(0)",
  rise: "translateY(9px)",
};
const css =
  Object.entries(frames)
    .map(
      ([name, t]) =>
        `@keyframes ${name}{0%,98%,100%{opacity:0;transform:${t}}4%,94%{opacity:1;transform:none}}`,
    )
    .join("") +
  `
@keyframes packet{0%,10%,29%,43%,62%,76%,95%,100%{opacity:0}11%,44%,77%{opacity:1}}
@keyframes blink{0%,10%,20%,30%,40%,50%,60%,70%,80%,90%,100%{opacity:0}5%,15%,25%,35%,45%,55%,65%,75%,85%,95%{opacity:1}}
@keyframes bow{0%,98%,100%{opacity:0;transform:translateY(15px)}6%,45%,87%,94%{opacity:1;transform:translateY(0)}25%,66%{opacity:1;transform:translateY(-23px)}}
@keyframes shine{0%,12%,30%,100%{opacity:0}18%,23%{opacity:.65}}
@keyframes snake{0%,5%,11%,40%,46%,75%,81%,100%{opacity:0}6%,41%,76%{opacity:1}}
@keyframes day{0%,13%,98%,100%{opacity:0}14%,94%{opacity:1}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
`;
const anim = (delay = 0, type = "pop") =>
  ` style="transform-box:fill-box;transform-origin:${type === "draw" ? "top" : "center"};animation:${type} 12s ${delay.toFixed(3)}s both infinite"`;
function streaks(days) {
  let best = [],
    run = [];
  for (const day of days) {
    if (day[1]) run.push(day[0]);
    else if (day !== days.at(-1)) run = [];
    if (run.length > best.length) best = run.slice();
  }
  return [run, best];
}
function percentages(langs) {
  const rows = Object.entries(langs)
    .filter((x) => x[1] > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (rows.length > 6)
    rows.push(["Other", rows.splice(5).reduce((s, x) => s + x[1], 0)]);
  const sum = rows.reduce((s, x) => s + x[1], 0);
  const parts = rows.map(([name, n]) => ({
    name,
    p: Math.floor((100 * n) / sum),
    rest: ((100 * n) / sum) % 1,
  }));
  const left = 100 - parts.reduce((s, x) => s + x.p, 0);
  for (const item of [...parts].sort((a, b) => b.rest - a.rest).slice(0, left))
    item.p++;
  return parts;
}
const cards = [];
fs.mkdirSync("profile/cards", { recursive: true });
for (const dark of [false, true]) {
  const theme = dark ? "dark" : "light";
  const [bg, border, ink, muted, ...sq] = (
    dark
      ? "140A0B 2E1A1C FBF3EC A98F8B 24100F 5A0D12 9A1218 E1141A FF5A5E"
      : "FBF3EC EAD3CC 1E0B0C 7A5E5A F1E2DD F7C6BF F08A80 E1141A 9A0B10"
  )
    .split(" ")
    .map((x) => "#" + x);
  const red = sq[4],
    palette = [
      red,
      sq[3],
      dark ? "#FF967F" : "#EA7165",
      dark ? "#FFCABB" : "#F9AB95",
      muted,
      ink,
    ];
  if (season)
    sq[3] =
      season === "Christmas"
        ? "#188361"
        : season === "Kerala Day"
          ? "#EC8A19"
          : "#C93574";
  let body = "",
    letters = "";
  function rect(x, y, w, h, color, r = 3, a = "") {
    body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"${a}/>`;
  }
  function block(x, y, s, color, d, type) {
    rect(x, y, s, s, color, Math.min(3, s / 5), d == null ? "" : anim(d, type));
  }
  function txt(x, y, s, size = 24, color = ink, d = 0, anchor = "start") {
    letters += s;
    body += `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"${anim(d, "rise")}>${esc(s)}</text>`;
  }
  function group(d, fn, type = "rise") {
    body += "<g" + anim(d, type) + ">";
    fn();
    body += "</g>";
  }
  function logo(name, x, y, s, color) {
    const alias = {
      HTML: "HTML5",
      Vue: "Vue.js",
      "React Native": "React",
      Shell: "GNU Bash",
      Angular: "Angular",
      Jupyter: "Jupyter",
    };
    const icon = Object.values(icons).find(
      (i) => i.title.toLowerCase() === (alias[name] || name).toLowerCase(),
    );
    const paths = {
      PowerShell: "M5 3H23L19 21H1ZM8 7L13 12 6 16M12 16H17",
      Azure: "M2 20L9 4H15L22 20H15L12 16H18M9 4L15 20M12 12L8 20H2",
      WebSockets: "M2 8H21L16 3M22 16H3L8 21",
      AWS: "M2 15Q12 22 22 15M18 14L22 14 21 18M5 12L8 4 11 12M6 10H10M13 5L15 12 17 7 19 12 21 5",
      LinkedIn: "M3 9V21M3 4V5M9 9V21M9 14C9 7 20 7 20 14V21",
      Email: "M2 5H22V19H2ZM2 6L12 13 22 6",
    };
    body += `<path transform="translate(${x} ${y}) scale(${s / 24})" ${icon ? `fill="${color}" d="${icon.path}"` : `fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" d="${paths[name] || "M8 5L1 12 8 19M16 5L23 12 16 19"}"`}/>`;
  }
  function title(s, w = 1280, stats = false) {
    for (let i = 0; i < 4; i++)
      block(
        36 + (i % 2) * 14,
        31 + Math.floor(i / 2) * 14,
        11,
        sq[i + 1],
        i * 0.05,
      );
    txt(78, 54, s, 29);
    if (stats && sample) txt(w - 32, 52, "Sample data", 19, muted, 0, "end");
  }
  async function save(id, w, h, alt, url) {
    if (!dark)
      cards.push({ id, pct: w === 1280 ? 100 : w === 630 ? 49 : 23, alt, url });
    const encoded = (
      await subset(font, [...new Set(letters)].join(""), {
        targetFormat: "woff2",
      })
    ).toString("base64");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${encoded}) format('woff2')}text{font-family:JB,monospace}${css}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="22" stroke="${border}" stroke-width="2" fill="${bg}"/>${body}</svg>`;
    // Reuse animation CSS and keep per-square timing compact.
    const delays = new Set();
    const compact = svg.replace(
      / style="transform-box:fill-box;transform-origin:(top|center);animation:(\w+) 12s ([\d.]+)s both infinite"/g,
      (_, origin, kind, delay) => {
        const tick = Math.round(Number(delay) * 40);
        delays.add(tick);
        return ' class="' + kind + " t" + tick + '"';
      },
    );
    const kinds = new Set(
      Array.from(compact.matchAll(/class="(\w+) t\d+"/g), (m) => m[1]),
    );
    const styles = [...kinds]
      .map(
        (k) =>
          "." +
          k +
          "{transform-box:fill-box;transform-origin:" +
          (k === "draw" ? "top" : "center") +
          ";animation:" +
          k +
          " 12s both infinite}",
      )
      .join("");
    fs.writeFileSync(
      "profile/cards/" + id + "-" + theme + ".svg",
      compact
        .replace(/@keyframes (\w+)\{[^\n]+/g, (line, name) =>
          kinds.has(name) ? line : "",
        )
        .replace(
          "</style>",
          styles +
            [...delays]
              .map((t) => ".t" + t + "{animation-delay:" + t * 25 + "ms}")
              .join("") +
            "</style>",
        ),
    );
    body = letters = "";
  }
  const shades = (
    dark
      ? "FF888A FF5A5E E1141A BD1016 9A1218 701015 490E12"
      : "61080C 9A0B10 BF1016 E1141A F05650 F08A80 F7C6BF"
  ).split(" ");
  for (let i = 0; i < 1600; i++) {
    const x = i % 40,
      y = Math.floor(i / 40);
    block(
      40 + x * 9,
      31 + y * 9,
      7.6,
      alpha[i] < 120
        ? sq[0]
        : "#" + shades[Math.min(6, Math.floor((face[i] + 6) / 30))],
      (x + y) * 0.016,
    );
  }
  const name = c.name.toUpperCase(),
    cols = name.length * 6 - 1;
  if (!/^[A-Z ]{1,8}$/.test(name))
    throw Error("Use 1–8 letters for the header");
  const pitch = Math.min(26, Math.floor(790 / cols));
  for (let x = 0; x < Math.floor(790 / pitch); x++)
    for (let y = 0; y < 9; y++) {
      const X = 446 + x * pitch,
        Y = 156 + (y - 4) * pitch - pitch / 2;
      const v = rand(x * 9 + y);
      block(
        X,
        Y,
        pitch - 4,
        sq[v > 0.94 ? 2 : v > 0.72 ? 1 : 0],
        0.009 * (x + y),
      );
      if (
        y &&
        y < 8 &&
        x < cols &&
        x % 6 < 5 &&
        parseInt(pixels[name[Math.floor(x / 6)]].slice(2 * y - 2, 2 * y), 16) &
          (16 >> (x % 6))
      ) {
        block(
          X,
          Y,
          pitch - 4,
          (x + y) % 5 === 0 ? red : sq[3],
          0.35 + (x / cols) * 1.15 + y * 0.016,
        );
        rect(
          X,
          Y,
          pitch - 4,
          pitch - 4,
          "white",
          3,
          ' opacity="0"' + anim((x / cols) * 1.4, "shine"),
        );
      }
    }
  if (season === "Birthday") {
    for (let t = 0; t < 26; t++)
      block(
        457 + t * 30,
        19 + Math.round(6 * Math.sin(0.8 * t)),
        8,
        sq[(t % 4) + 1],
        t * 0.04,
        "drop",
      );
  }
  txt(446, 326, c.role, Math.min(34, 1270 / c.role.length), ink, 0.7);
  txt(
    446,
    373,
    season === "Birthday"
      ? "Birthday · " +
          new Date(data.asOf).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            timeZone: "UTC",
          })
      : c.location,
    26,
    muted,
    0.9,
  );
  txt(1232, 373, "@" + c.username, 23, red, 1, "end");
  await save("header", 1280, 420, [c.fullName, c.role, c.location].join(" · "));
  // The complete terminal card links to the portfolio.
  Array.from("$ whoami").forEach((ch, i) =>
    txt(36 + i * 15, 53, ch, 25, red, i * 0.06),
  );
  txt(204, 53, c.fullName, 25, ink, 0.55);
  txt(
    1240,
    53,
    new URL(c.portfolio).hostname + "  /  portfolio",
    23,
    red,
    0.45,
    "end",
  );
  const size = Math.min(24, 1910 / c.intro.length);
  let column = 0;
  for (const word of c.intro.split(" ")) {
    txt(
      36 + column * size * 0.6,
      107,
      word,
      size,
      muted,
      0.64 + column * 0.013,
    );
    column += word.length + 1;
  }
  rect(
    47 + c.intro.length * size * 0.6,
    85,
    14,
    25,
    red,
    1,
    anim(1.55, "blink"),
  );
  await save(
    "terminal",
    1280,
    144,
    c.fullName + " · " + c.intro + " Open portfolio",
    c.portfolio,
  );
  title("Professional achievements");
  txt(1240, 54, c.impact.role, 22, muted, 0, "end");
  const digits = [
    "755557",
    "262227",
    "717447",
    "717117",
    "557111",
    "747117",
    "747557",
    "711111",
    "757557",
    "757117",
  ];
  c.impact.metrics.forEach(([value, name], i) => {
    const centre = 125 + i * 206;
    if (i) rect(centre - 103, 90, 2, 112, border);
    const str = String(value);
    Array.from(str).forEach((ch, j) => {
      const left = centre - (str.length * 48 - 12) / 2 + j * 48;
      Array.from(digits[ch]).forEach((bits, row) => {
        for (let k = 0; k < 3; k++)
          if (bits & (4 >> k))
            block(
              left + 12 * k,
              89 + 12 * row,
              10,
              row < 2 ? sq[3] : red,
              i * 0.16 + 0.07 * row + 0.04 * k,
              "drop",
            );
      });
    });
    txt(centre, 199, name, 21, ink, 0.55 + i * 0.16, "middle");
  });
  await save(
    "impact",
    1280,
    234,
    "Professional achievements · " +
      c.impact.role +
      " · " +
      c.impact.metrics.map((m) => m.join(" ")).join(", "),
  );
  title("git log --graph");
  txt(1240, 53, "Recent public pushes", 19, muted, 0.1, "end");
  for (const [i, { message, date }] of c.about.entries()) {
    const y = 112 + i * 60,
      d = 0.23 + i * 0.32;
    if (i) rect(49, y - 60, 4, 60, sq[2], 0, anim(d - 0.25, "draw"));
    block(41, y - 10, 20, i ? sq[2] : red, d);
    txt(
      83,
      y + 8,
      c.about[i].hash ||
        (c.sync.activity
          ? "push " + String(i + 1).padStart(2, "0")
          : createHash("sha1").update(message).digest("hex").slice(0, 7)),
      23,
      red,
      d,
    );
    if (!i)
      txt(
        206,
        y + 8,
        c.sync.activity ? "(latest)" : "(HEAD -> main)",
        22,
        red,
        d,
      );
    const start = i ? 206 : 410;
    txt(
      start,
      y + 8,
      message,
      Math.min(24, Math.floor((1090 - start) / (0.61 * message.length))),
      ink,
      d + 0.09,
    );
    txt(1240, y + 8, date, 22, muted, d + 0.14, "end");
  }
  await save(
    "about",
    1280,
    104 + 60 * c.about.length,
    c.about.map((a) => a.date + " · " + a.message).join(" / "),
  );
  // Each digit is a palette index in a small pixel icon.
  function sprite(
    rows,
    cx,
    cy,
    pitch,
    delay = 0,
    colors = [bg, red, ink, sq[2], sq[3], muted],
  ) {
    const w = Math.max(...rows.map((r) => r.length));
    rows.forEach((row, y) =>
      Array.from(row).forEach((n, x) => {
        if (+n)
          block(
            cx + (x - w / 2) * pitch,
            cy + (y - rows.length / 2) * pitch,
            pitch * 0.91,
            colors[n],
            delay + (x + y) * 0.026,
          );
      }),
    );
  }
  const iconsGrid = [
    [
      "000222000",
      "000202000",
      "000222000",
      "000010000",
      "011111110",
      "010000010",
      "222000222",
      "202000202",
      "222000222",
    ],
    [
      "000111000",
      "001000100",
      "011000110",
      "100000001",
      "100020001",
      "011121110",
      "000222000",
      "000020000",
      "000020000",
    ],
    [
      "000111000",
      "001000100",
      "001000100",
      "111111111",
      "100000001",
      "100020001",
      "100020001",
      "100000001",
      "111111111",
    ],
    [
      "111111111",
      "100000001",
      "100020001",
      "100202001",
      "122002221",
      "100000001",
      "111111111",
      "000010000",
      "001111100",
    ],
    [
      "001110000",
      "010001000",
      "100000100",
      "100200100",
      "100000100",
      "010001000",
      "001110200",
      "000000020",
      "000000002",
    ],
    [
      "000020000",
      "000020000",
      "001002100",
      "010020010",
      "100020001",
      "010200010",
      "001200100",
      "000200000",
      "000200000",
    ],
    [
      "111111100",
      "100000100",
      "102220100",
      "100000100",
      "102220100",
      "100000102",
      "100002120",
      "111110200",
      "000000000",
    ],
    [
      "000002000",
      "000022000",
      "000220000",
      "002222200",
      "000022000",
      "000220000",
      "002200000",
      "002000000",
      "020000000",
    ],
  ];
  title("Security command centre");
  txt(1240, 54, "SIMULATED ACTIVITY", 19, muted, 0, "end");
  rect(811, 91, 2, 311, border);
  function plane(cx, cy, w, h, fill) {
    body +=
      '<path d="M' +
      cx +
      " " +
      (cy - h) +
      "l" +
      w +
      " " +
      h +
      " -" +
      w +
      " " +
      h +
      " -" +
      w +
      " -" +
      h +
      'Z" fill="' +
      fill +
      '"/>';
  }
  for (let r = 0; r < 14; r++)
    for (let k = 0; k < 14; k++) {
      const x = 413 + 26 * (k - r),
        y = 245 + 11 * (k + r - 13);
      rect(x - 2, y - 2, 4, 4, border, 1);
    }
  const nodes = [
    ["Endpoint", 170, 164, 3],
    ["Cloud", 653, 164, 1],
    ["Firewall", 170, 335, 2],
    ["SIEM", 653, 335, 0],
  ];
  for (const [i, [name, x, y, id]] of nodes.entries()) {
    for (let j = 0; j < 14; j++) {
      const f = (j + 1) / 16,
        X = x + (413 - x) * f,
        Y = y + (244 - y) * f;
      block(X - 4, Y - 4, 8, sq[1], j * 0.04);
      rect(
        X - 5,
        Y - 5,
        10,
        10,
        red,
        2,
        ' opacity="0"' +
          anim((i < 2 ? j : 13 - j) * 0.115 + i * 0.52, "packet"),
      );
    }
    group(i * 0.1, () => {
      plane(x, y + 14, 88, 33, sq[1]);
      plane(x, y + 6, 88, 33, sq[0]);
    });
    sprite(iconsGrid[id], x, y - 23, 7, 0.15 + i * 0.09);
    txt(x, y + 64, name, 21, ink, 0.5 + i * 0.1, "middle");
  }
  plane(413, 274, 120, 51, sq[1]);
  plane(413, 264, 120, 51, sq[0]);
  sprite(
    [
      "0000001000000",
      "0000114110000",
      "0011444441100",
      "1144444444411",
      "1444444444441",
      "1444444444241",
      "1444444442241",
      "1442444422441",
      "1442244224441",
      "0144222244410",
      "0144422444410",
      "0014444444100",
      "0001444441000",
      "0000114110000",
      "0000001000000",
    ],
    413,
    214,
    12,
    0.18,
    [bg, red, "#FFFFFF", muted, sq[3]],
  );
  txt(856, 123, "Event log", 25, ink, 0.15);
  // The search beam travels across the simulated SIEM.
  for (let k = 0; k < 12; k++) {
    const h = 6 + ((k * 17) % 29);
    rect(384 + 10 * k, 391 - h, 7, h, sq[k === 7 ? 4 : 2], 1, anim(0.08 * k));
  }
  txt(278, 391, "Signals", 18, muted, 0.14);
  const events = [
    "Endpoint joined zone A",
    "Firewall blocked flow",
    "Event sent to Splunk",
    "Analyst opened case",
  ];
  events.forEach((s, i) => {
    const y = 181 + i * 59;
    if (i < 3) rect(870, y, 3, 57, border, 0, anim(0.3 + i * 0.32, "draw"));
    block(863, y - 13, 17, sq[1 + i], 0.22 + i * 0.34);
    txt(905, y + 3, s, 22, muted, 0.3 + i * 0.34);
  });
  rect(36, 435, 1208, 2, border);
  ["Zone A", "Firewall", "Zone B", "Splunk", "Review"].forEach((s, i) => {
    const x = 38 + 250 * i;
    rect(x, 469, 196, 60, sq[0], 9);
    txt(x + 98, 507, s, 23, i === 1 ? red : ink, 0.2 * i, "middle");
    if (i < 4)
      for (let j = 0; j < 3; j++)
        block(x + 205 + j * 14, 495, 9, sq[2 + j], 0.16 * i + 0.08 * j);
  });
  await save(
    "command",
    1280,
    566,
    "Security command centre · Simulated network and event log. " +
      events.join(". "),
  );
  title("Security expertise");
  caption("Project documentation / open evidence  +");
  const topics = info.auto.skills;
  if (!topics.length)
    txt(36, 126, "No matching documentation available.", 22, muted);
  topics.forEach(({ area: name, hits }, i) => {
    const tools =
      hits.slice(0, 2).join(" · ").length < 23
        ? hits.slice(0, 2).join(" · ")
        : hits[0];
    const x = 34 + (i % 4) * 305,
      y = 85 + Math.floor(i / 4) * 179;
    rect(x, y, 292, 166, sq[0], 10);
    sprite(iconsGrid[i], x + 46, y + 44, 6, 0.11 * i);
    txt(
      x + 18,
      y + 106,
      name,
      Math.min(25, 420 / name.length),
      ink,
      0.18 + i * 0.11,
    );
    txt(
      x + 18,
      y + 141,
      tools,
      Math.min(22, 420 / tools.length),
      muted,
      0.26 + i * 0.11,
    );
  });
  await save(
    "expertise",
    1280,
    topics.length > 4 ? 460 : 278,
    "Security expertise · " +
      topics.map((x) => x.area + " / " + x.v.name).join("; "),
    "profile/reports/Evidence.md",
  );
  const stackRows = selectStack(c, sample ? null : data.stackRecords);
  title("Technology stack");
  const live = !sample && Array.isArray(data.stackRecords);
  const mode = !c.dynamicStack?.enabled
    ? "Manual selection"
    : live
      ? "Public repositories"
      : "Saved snapshot";
  txt(1242, 53, mode, 20, muted, 0.1, "end");
  const tiles = stackRows.flatMap(({ title, items }) =>
    items.map((name) => ({ name, pinned: title === "Professional tools" })),
  );
  const y = 110 + Math.ceil(tiles.length / 8) * 152;
  tiles.forEach(({ name, pinned }, i) => {
    const x = 36 + (i % 8) * 152,
      Y = 92 + Math.floor(i / 8) * 152;
    const delay = 0.06 + (1.42 * i) / tiles.length;
    group(
      delay,
      () => {
        rect(x, Y, 140, 140, sq[0], 12);
        if (pinned) block(x + 12, Y + 12, 11, red, delay);
        logo(name, x + 43, Y + 23, 54, pinned ? red : ink);
        const lines =
          name.length > 10 && name.includes(" ") ? name.split(" ") : [name];
        lines.forEach((word, k) =>
          txt(
            x + 70,
            Y + (lines.length > 1 ? 103 : 115) + k * 22,
            word,
            Math.min(22, 212 / word.length),
            ink,
            delay,
            "middle",
          ),
        );
      },
      "flip",
    );
  });
  if (tiles.some((t) => t.pinned)) {
    block(695, 37, 14, red, 0.1);
    txt(724, 53, "Pinned tools", 21, muted);
  }
  if (!tiles.length) txt(36, 96, "No matching technologies", 21, muted);
  await save(
    "stack",
    1280,
    y + 12,
    "Technology stack · " +
      mode +
      ". " +
      stackRows.map((r) => r.title + " - " + r.items.join(", ")).join(". "),
  );
  title("Featured cybersecurity projects");
  txt(1240, 54, "Project details  +", 23, red, 0.1, "end");
  await save(
    "projects",
    1280,
    86,
    "Featured cybersecurity projects and detailed GitHub metrics",
    "profile/reports/Projects.md",
  );
  for (const [i, p] of c.projects.entries()) {
    const fit = (s, n) => (s.length > n ? s.slice(0, n - 3) + "..." : s);
    const mark = createHash("sha256").update(p.name).digest();
    // Small silhouette selected from the project's declared category.
    const subject = [p.name, p.description, ...p.tags].join(" ").toLowerCase();
    const design = /music|carnatic|audio/.test(subject)
      ? [7, 5, 5, 29, 24]
      : /identity|auth|access/.test(subject)
        ? [14, 17, 31, 27, 31]
        : /forensic|evidence/.test(subject)
          ? [14, 17, 17, 14, 3]
          : /cyber|safe|security/.test(subject)
            ? [31, 21, 27, 14, 4]
            : /cloud/.test(subject)
              ? [0, 14, 17, 17, 31]
              : null;
    for (let r = 0; r < 5; r++)
      for (let k = 0; k < 5; k++)
        if (
          design
            ? design[r] & (16 >> k)
            : mark[r] & (1 << Math.min(k, 4 - k)) || (r === 2 && k === 2)
        )
          block(
            35 + 10 * k,
            29 + 10 * r,
            8,
            r % 2 ? sq[3] : red,
            (r + k) * 0.06,
          );
    txt(103, 64, p.name, Math.min(31, 740 / p.name.length));
    txt(592, 61, "↗", 29, red, 0.12, "end");
    const lines = [""];
    for (const word of p.description.split(" ")) {
      if (lines.at(-1).length + word.length > 37 && lines.at(-1))
        lines.push("");
      lines[lines.length - 1] += word + " ";
    }
    lines
      .slice(0, 3)
      .forEach((line, j) =>
        txt(36, 118 + j * 29, fit(line.trim(), 37), 24, muted, 0.16 + j * 0.11),
      );
    const tags = [p.language, ...p.tags].filter(Boolean).join("  /  ");
    txt(36, 214, fit(tags, 40), 22, red, 0.35);
    rect(36, 239, 558, 2, border);
    txt(
      36,
      282,
      "Updated " + (p.pushedAt?.slice(0, 10) || "—"),
      21,
      muted,
      0.45,
    );
    txt(594, 282, "View repository +", 21, ink, 0.45, "end");
    const rows = [
      ["Stars", p.stars],
      ["Forks", p.forks],
      ["Issues", p.issues],
      p.release || !data.partial
        ? ["Release", p.release]
        : ["Created", p.createdAt.slice(0, 10)],
      data.partial ? ["Revision", p.oid?.slice(0, 7)] : ["CI", p.ci],
      ["Licence", p.license === "NOASSERTION" ? null : p.license],
    ];
    await save(
      "project-" + (i + 1),
      630,
      316,
      [
        p.name,
        p.description,
        p.language,
        ...rows.map(([k, v]) => k + " " + (v ?? "unavailable")),
      ].join(" · "),
      p.url,
    );
  }
  const label = data.partial ? "Public snapshot, " + data.asOf + ". " : "";
  title("Activity", 630, true);
  const values = [data.commits, data.prs, data.issues, data.stars, data.repos],
    names = ["Commits", "PRs", "Issues", "Stars", "Repos"];
  values.forEach((n, i) => {
    const height = Math.ceil(
        (10 * Math.log1p(n)) / Math.log1p(Math.max(1, ...values)),
      ),
      x = 86 + 114 * i;
    for (let j = 0; j < height; j++)
      for (let k = 0; k < 4; k++) {
        const X = x - 41 + k * 21,
          Y = 316 - j * 21;
        block(X, Y, 18, sq[0]);
        if (j < height)
          block(
            X,
            Y,
            18,
            sq[Math.max(1, 4 - Math.floor((height - j - 1) / 3))],
            0.1 + i * 0.09 + j * 0.095 + k * 0.02,
            "drop",
          );
      }
    txt(x, 322 - 21 * height, n, 26, ink, 0.4 + height * 0.1, "middle");
    txt(x, 369, names[i], 21, ink, 0.2, "middle");
  });
  await save(
    "stats",
    630,
    406,
    label + names.map((n, i) => n + " " + values[i]).join(", "),
  );
  title(data.partial ? "Languages by repo" : "Languages by bytes", 630, true);
  const langs = percentages(data.languages);
  const cells = langs.flatMap(({ p }, i) => Array(p).fill(palette[i]));
  range(100).forEach((i) =>
    block(
      36 + (i % 10) * 27,
      96 + Math.floor(i / 10) * 27,
      23,
      cells[i] || sq[0],
      i * 0.015,
    ),
  );
  langs.forEach(({ name, p }, i) => {
    const y = 131 + (6 - langs.length) * 20 + 41 * i;
    block(336, y - 16, 17, palette[i], i * 0.13);
    txt(367, y, name, Math.min(21, 260 / name.length), ink, i * 0.13);
    txt(594, y, p + "%", 21, muted, i * 0.13, "end");
  });
  if (!langs.length) txt(346, 236, "No language data", 21, muted);
  await save(
    "languages",
    630,
    406,
    label +
      (langs.map((l) => l.name + " " + l.p + "%").join(", ") ||
        "No language data"),
  );
  title("Contribution streak", 1280, true);
  const days = data.days,
    [current, longest] = streaks(days);
  const date = (s) => new Date(s + "T00:00Z"),
    offset = date(days[0][0]).getUTCDay();
  const fmt = (s) =>
    date(s).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  const span = (a) =>
    a.length
      ? a.length === 1
        ? fmt(a[0])
        : fmt(a[0]) + " – " + fmt(a.at(-1))
      : "—";
  const peak = Math.max(1, ...days.map((d) => d[1]));
  let last = -5;
  days.forEach(([s, n], i) => {
    const col = Math.floor((i + offset) / 7),
      row = (i + offset) % 7,
      x = 36 + col * 16,
      y = 132 + row * 16;
    if (date(s).getUTCDate() === 1 && col - last > 3 && col < 52) {
      txt(x, 112, fmt(s).split(" ")[1], 18, muted, col * 0.012);
      last = col;
    }
    block(
      x,
      y,
      13,
      sq[n ? Math.ceil(4 * Math.sqrt(n / peak)) : 0],
      col * 0.024 + row * 0.035,
    );
    const j = longest.indexOf(s);
    if (j >= 0)
      rect(
        x,
        y,
        13,
        13,
        red,
        2,
        ' stroke="' +
          ink +
          '" stroke-width="1.5"' +
          anim((j / longest.length) * 1.7, "day"),
      );
  });
  txt(36, 291, days[0][0] + " / " + days.at(-1)[0], 20, muted);
  txt(675, 291, "Less", 18, muted);
  sq.forEach((color, i) => block(730 + i * 19, 277, 15, color, 0.1 * i));
  txt(833, 291, "More", 18, muted);
  rect(917, 82, 2, 216, border);
  [
    ["Contributions", data.total, ""],
    ["Current", current.length, span(current)],
    ["Longest", longest.length, span(longest)],
  ].forEach(([key, n, dates], i) => {
    const y = [111, 177, 259][i];
    txt(953, y, key, 22, muted, 0.25 * i);
    txt(1240, y, n, 30, i === 2 ? red : ink, 0.25 * i, "end");
    if (dates) txt(953, y + 28, dates, 18, muted, 0.25 * i);
  });
  await save(
    "streak",
    1280,
    332,
    label +
      data.total +
      " contributions. Current streak " +
      current.length +
      " days. Longest " +
      longest.length +
      " days, " +
      span(longest),
  );
  title("Contribution City", 1280, true);
  txt(
    sample ? 1040 : 1244,
    53,
    days[0][0] + " / " + days.at(-1)[0],
    20,
    muted,
    0.1,
    "end",
  );
  rect(36, 82, 1208, 2, border);
  function shape(d, fill, stroke = "none", width = 1, extra = "") {
    body +=
      '<path d="' +
      d +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      width +
      '" stroke-linejoin="round"' +
      extra +
      "/>";
  }
  // Project week and weekday onto the two axes of the isometric floor.
  // Paint back to front so nearer towers occlude more distant ones.
  const city = days
    .map(([date, count], i) => {
      const week = Math.floor((offset + i) / 7),
        row = (offset + i) % 7;
      return { date, count, week, row, depth: week + row };
    })
    .sort((a, b) => a.depth - b.depth);
  const faces = dark
    ? [
        ["#422126", "#30161a", "#231013"],
        ["#9A272E", "#77131B", "#500D12"],
        ["#E63840", "#B01922", "#830E18"],
        ["#FF6968", "#ED333B", "#A7151F"],
        ["#FFC1A7", "#FF5A5E", "#D62430"],
      ]
    : [
        ["#F1E2DD", "#EAD3CC", "#D9BDB8"],
        ["#F7B6AC", "#EA968B", "#CA706B"],
        ["#F56D64", "#E34946", "#B12F32"],
        ["#E1141A", "#B5141A", "#830F14"],
        ["#A80C13", "#870B10", "#5B090D"],
      ];
  for (const { count, week, row, depth } of city) {
    const x = 179 + (week - row) * 20,
      y = 213 + depth * 9;
    const fraction = count / peak,
      h = 4 + Math.round(107 * fraction ** 0.72);
    const [roof, left, right] =
      faces[count ? Math.ceil(4 * Math.sqrt(fraction)) : 0];
    group(
      0.025 * week + 0.036 * row,
      () => {
        body += '<g transform="translate(' + x + " " + (y - h) + ')">';
        shape("M-19 0L0 8.5v" + h + "l-19 -8.5Z", left);
        shape("M19 0L0 8.5v" + h + "l19 -8.5Z", right);
        shape("M0 -8.5L19 0L0 8.5L-19 0Z", roof);
        if (h > 21)
          for (let level = 9; level < h - 6; level += 10) {
            for (let w = 0; w < 2; w++)
              rect(4 + w * 7, level + 3 - w * 3, 4, 4, roof, 0);
          }
        body += "</g>";
      },
      "pop",
    );
  }
  // Each axis uses the same logarithmic scale and starts at zero.
  const axes = [
    ["Commits", data.commits],
    ["Issues", data.issues],
    ["PRs", data.prs],
    data.reviews == null ? ["Stars", data.stars] : ["Reviews", data.reviews],
    ["Repos", data.repos],
  ];
  const polar = (x, y, turn, r) =>
    [
      x + Math.sin(turn * 2 * Math.PI) * r,
      y - Math.cos(turn * 2 * Math.PI) * r,
    ].map((n) => Math.round(n * 10) / 10);
  const point = (i, r) => polar(1004, 265, i / 5, r);
  const polygon = (points) => "M" + points.join("L") + "Z";
  const maxLog = Math.max(
    1,
    Math.ceil(Math.log10(1 + Math.max(...axes.map((a) => a[1] ?? 0)))),
  );
  for (let j = 1; j <= maxLog; j++)
    shape(
      polygon(range(5).map((i) => point(i, (j * 112) / maxLog))),
      "none",
      muted,
      1.2,
      ' stroke-dasharray="4 5" opacity=".68"',
    );
  const pts = axes.map(([name, value], i) => {
    shape("M1004 265L" + point(i, 112), "none", border, 1.6);
    const [x, y] = point(i, 148),
      anchor = i === 0 ? "middle" : i < 3 ? "start" : "end";
    txt(x, y - 2, name, 20, muted, 0.35 + i * 0.12, anchor);
    txt(x, y + 21, value ?? "—", 21, ink, 0.5 + i * 0.12, anchor);
    return point(i, (112 * Math.log10(1 + (value ?? 0))) / maxLog);
  });
  if (axes.every((a) => a[1] != null))
    group(
      0.7,
      () => {
        shape(polygon(pts), red, red, 3, ' fill-opacity=".29"');
        for (const [x, y] of pts) rect(x - 4, y - 4, 8, 8, red, 1);
      },
      "pop",
    );
  // Donut arcs share the language card's rounded percentages.
  let turn = 0;
  const ring = (t) => polar(148, 610, t, 84);
  if (!langs.length) txt(50, 612, "No language data", 21, muted);
  langs.forEach(({ name, p }, i) => {
    const start = turn;
    turn += p / 100;
    if (p)
      group(0.24 + i * 0.12, () =>
        shape(
          "M" +
            ring(start + 0.002) +
            "A84 84 0 " +
            (p > 50 ? 1 : 0) +
            " 1 " +
            ring(turn - 0.002),
          "none",
          palette[i],
          41,
        ),
      );
    const y = 538 + i * 33;
    block(286, y - 15, 16, palette[i], 0.32 + i * 0.12);
    txt(316, y, name, Math.min(20, 243 / name.length), ink, 0.32 + i * 0.12);
    txt(527, y, p + "%", 20, muted, 0.32 + i * 0.12, "end");
  });
  rect(36, 762, 1208, 2, border);
  const metrics = [
    ["Contributions", data.total],
    ["Stars", data.stars],
    ["Forks", data.forks],
    ["Peak day", Math.max(0, ...days.map((d) => d[1]))],
  ];
  metrics.forEach(([key, value], i) => {
    const x = [42, 473, 731, 979][i];
    txt(x, 821, value ?? "—", 30, red, 1.1 + i * 0.12);
    txt(
      x + String(value ?? "—").length * 18 + 15,
      820,
      key,
      22,
      ink,
      1.1 + i * 0.12,
    );
  });
  await save(
    "city",
    1280,
    860,
    label +
      "Contribution City. Each tower represents one day. " +
      metrics
        .concat(axes)
        .map(([k, v]) => k + " " + (v ?? "unavailable"))
        .join(", ") +
      (data.partial
        ? ". Primary languages by repository."
        : ". Languages by repository bytes."),
  );
  title("Research");
  txt(1240, 54, "MSc dissertation", 21, muted, 0, "end");
  const research = c.research;
  txt(36, 125, research.topic, 30, ink, 0.12);
  txt(36, 169, research.method, 24, red, 0.24);
  research.summary.forEach((s, i) =>
    txt(36, 230 + i * 34, s, 23, muted, 0.4 + i * 0.11),
  );
  const layers = [3, 5, 4, 2].map((n, j) =>
    range(n).map((i) => [788 + j * 135, 195 + (i - (n - 1) / 2) * 50]),
  );
  layers.forEach((layer, j) => {
    if (!j) return;
    for (const [x, y] of layer)
      for (const [a, b] of layers[j - 1]) {
        shape("M" + a + " " + b + "L" + x + " " + y, "none", sq[1], 2);
      }
  });
  for (let j = 1; j < 4; j++) {
    const [x, y] = layers[j][[0, 3, 1, 0][j]],
      [a, b] = layers[j - 1][[0, 3, 1, 0][j - 1]];
    for (let i = 1; i <= 9; i++)
      block(
        a + ((x - a) * i) / 10 - 3,
        b + ((y - b) * i) / 10 - 3,
        6,
        sq[3],
        j * 0.22 + i * 0.035,
      );
  }
  layers.forEach((layer, j) =>
    layer.forEach(([x, y], i) =>
      block(
        x - 10,
        y - 10,
        20,
        i === [0, 3, 1, 0][j] ? red : sq[2],
        j * 0.28 + i * 0.05,
      ),
    ),
  );
  await save(
    "research",
    1280,
    348,
    [research.topic, research.method, ...research.summary].join(" "),
  );
  title("Education and certifications");
  const ed = c.education;
  sprite(
    [
      "0000110000",
      "0011111100",
      "1111111111",
      "0011111101",
      "0000110001",
      "0110000111",
      "0111111110",
      "0001111000",
    ],
    75,
    141,
    8,
    0.1,
  );
  txt(143, 136, ed.degree, 26, ink, 0.2);
  txt(143, 174, ed.university, 20, muted, 0.32);
  ed.credentials.forEach(([name, a, b], i) => {
    const x = 570 + i * 351;
    rect(x - 33, 90, 2, 105, border);
    sprite(
      [
        "0011100",
        "0111110",
        "1122211",
        "1112111",
        "0111110",
        "0011100",
        "0100010",
        "0100010",
      ],
      x + 20,
      115,
      6,
      0.3 + i * 0.2,
    );
    txt(x + 60, 125, name, 28, red, 0.4 + i * 0.2);
    txt(x, 163, a, 20, ink, 0.5 + i * 0.2);
    txt(x, 191, b, 20, muted, 0.6 + i * 0.2);
  });
  await save(
    "education",
    1280,
    230,
    [ed.degree, ed.university, ...ed.credentials.flat()].join(" · "),
  );
  title("Beyond cybersecurity");
  txt(37, 134, c.music.title, 40, ink, 0.2);
  c.music.copy.forEach((s, i) =>
    txt(37, 191 + i * 34, s, 23, muted, 0.35 + i * 0.15),
  );
  txt(37, 313, "Explore NadaVerse", 24, red, 0.7);
  sprite(["00100", "00010", "11111", "00010", "00100"], 314, 305, 6, 0.7);
  // The outline, waist, fingerboard, bridge, f-holes and pegs use one pixel grid.
  for (let i = 0; i < 45; i++) {
    let h = Math.round(
      1 + Math.abs(Math.cos(i * 0.45) * Math.sin(i * 0.17)) * 6,
    );
    for (let j = -h; j <= h; j++)
      block(
        721 + i * 11.5,
        199 + j * 12,
        8,
        Math.abs(j) > 3 ? sq[2] : sq[1],
        i * 0.029,
        "pop",
      );
  }
  body += '<g transform="translate(971 180) rotate(54)">';
  const widths = [
    3, 5, 6, 7, 8, 8, 8, 7, 7, 5, 5, 6, 8, 9, 9, 10, 10, 10, 9, 9, 8, 7, 5, 3,
  ];
  widths.forEach((w, i) => {
    for (let x = -w; x <= w; x++) {
      const a = Math.abs(x);
      let col = a === w ? red : a === w - 1 ? sq[2] : sq[3];
      if ((i === 9 || i === 10) && a > 3) continue;
      if (i >= 9 && i <= 14 && a === [3, 4, 4, 4, 4, 5][i - 9]) col = "#411015";
      if (i === 12 && a <= 2) col = "#FFD5B3";
      if ((i < 10 && a <= (i < 4 ? 1 : 2)) || (i > 15 && a <= (i < 19 ? 2 : 1)))
        col = "#331012";
      block(x * 8 - 4, (i - 4) * 8, 7.7, col, 0.25 + (23 - i) * 0.03);
    }
  });
  for (let i = 0; i < 19; i++) {
    for (let x = -1; x <= 1; x++)
      block(
        x * 8 - 4,
        -40 - i * 8,
        7.7,
        x === 0 ? "#371217" : red,
        0.94 + i * 0.025,
      );
  }
  sprite(
    ["01110", "11411", "01110", "12121", "00100", "12121"],
    0,
    -188,
    8,
    1.1,
  );
  for (const x of [-5, -1, 3, 7])
    rect(x, -166, 1.35, 272, "#FFCFAF", 0, anim(1.16, "draw"));
  body += "</g>";
  body += '<g transform="translate(926 222) rotate(-24)">';
  group(
    0.8,
    () => {
      rect(-6, -190, 6, 325, ink, 2);
      rect(5, -190, 3, 312, sq[2], 1);
      rect(-6, -190, 15, 7, red, 1);
      rect(-8, 104, 19, 26, ink, 2);
      rect(-5, 108, 8, 8, sq[2], 1);
    },
    "bow",
  );
  body += "</g>";
  await save(
    "violin",
    1280,
    374,
    c.music.title + " · " + c.music.copy.join(" "),
    c.music.url,
  );
  function caption(text) {
    txt(1240, 53, text, 19, muted, 0.08, "end");
  }
  function rule(y) {
    rect(36, y, 1208, 2, border);
  }
  function smallLabel(x, y, k, v, delay = 0) {
    txt(x, y, k, 18, muted, delay);
    const s = String(v ?? "—");
    txt(x, y + 40, s, Math.min(30, 433 / s.length), ink, delay + 0.12);
  }
  await gallery({
    c,
    d: data,
    a: audit,
    info,
    read,
    txt,
    rect,
    block,
    shape,
    title,
    caption,
    save,
    sprite,
    group,
    anim,
    rule,
    sq,
    ink,
    red,
    bg,
    muted,
    border,
    dark,
  });
  const avail = c.availability;
  block(36, 35, 21, red, 0.1);
  txt(78, 55, avail.status, 30);
  txt(36, 110, avail.roles, 24, muted, 0.25);
  txt(1240, 53, avail.location, 21, muted, 0.32, "end");
  txt(1240, 110, "Email me  +", 25, red, 0.45, "end");
  await save(
    "availability",
    1280,
    150,
    [avail.status, avail.roles, avail.location, "Email me"].join(" · "),
    c.links.Email,
  );
  for (const [id, label, file] of [
    ["cv", "Download CV", avail.cv],
    ["catalogue", "Project catalogue", "profile/exports/Project-Catalogue.pdf"],
  ]) {
    const icon =
      id === "cv" ? [30, 18, 18, 30, 30, 30, 30] : [31, 17, 31, 0, 31, 17, 31];
    icon.forEach((row, i) => {
      for (let j = 0; j < 5; j++)
        if (row & (16 >> j))
          block(36 + j * 7, 28 + i * 7, 6, red, 0.065 * (j + i));
    });
    txt(98, 64, label, 30, ink, 0.18);
    txt(592, 62, "PDF", 23, red, 0.3, "end");
    await save(id, 630, 104, label + " (PDF)", file);
  }

  title("Career timeline");
  c.career.forEach(([when, what], i) => {
    const Y = 116 + i * 55,
      X = 228 + (i % 2) * 37;
    if (i)
      shape(
        "M" +
          (228 + ((i - 1) % 2) * 37) +
          " " +
          (Y - 55) +
          "V" +
          (Y - 30) +
          "H" +
          X +
          "V" +
          Y,
        "none",
        sq[2],
        4,
        anim(0.25 * i, "draw"),
      );
    block(
      X - 10,
      Y - 10,
      20,
      i === c.career.length - 1 ? red : sq[2],
      0.24 * i,
    );
    txt(37, Y + 8, when, 22, muted, 0.24 * i);
    txt(317, Y + 8, what, 24, ink, 0.24 * i + 0.1);
  });
  const foot = 116 + c.career.length * 55;
  rule(foot - 18);
  txt(36, foot + 28, "RHCSA  /  RHCE", 23, red, 0.6);
  txt(1240, foot + 28, "Red Hat certifications", 21, muted, 0.62, "end");
  await save(
    "career",
    1280,
    foot + 60,
    c.career.flat().join(" · ") + " · RHCSA and RHCE",
  );

  title("Global footprint");
  caption("Education / work / project reach");
  const mapX = 40,
    mapY = 98,
    step = 6.8;
  for (const [j, row] of read("land.json").entries()) {
    for (const [i, v] of [...row].entries())
      if (v === "1")
        block(
          mapX + i * step,
          mapY + j * step,
          5.3,
          (i + j) % 9 ? sq[1] : sq[2],
          (i + j) * 0.008,
        );
  }
  const anchors = c.places.map(([country, role, lng, lat]) => [
    Math.round(mapX + ((lng + 180) / 3) * step),
    Math.round(mapY + ((84 - lat) / 3) * step),
  ]);
  for (const [i, [X, Y]] of anchors.entries()) {
    const [a, b] = anchors[0];
    if (i)
      for (let k = 1; k < 32; k++) {
        let t = k / 32;
        block(
          Math.round(a + (X - a) * t),
          Math.round(b + (Y - b) * t - 44 * Math.sin(Math.PI * t)),
          4,
          red,
          0.3 + k * 0.032,
        );
      }
  }
  c.places.forEach(([country, role], i) => {
    const [X, Y] = anchors[i];
    rect(X - 10, Y - 10, 20, 20, bg, 4, anim(0.25 * i));
    block(X - 7, Y - 7, 14, red, 0.4 + i * 0.2);
    txt(
      X + (i === 2 ? -17 : 17),
      Y + 6,
      country === "India" ? "IN" : country,
      17,
      ink,
      0.8,
      i === 2 ? "end" : "start",
    );
    txt(895, 126 + i * 78, country, 25, red, 0.18 * i);
    txt(895, 155 + i * 78, role, 20, muted, 0.18 * i + 0.08);
  });
  await save(
    "map",
    1280,
    457,
    c.places.map((p) => p[0] + " · " + p[1]).join(", "),
  );

  title("Contribution patterns");
  caption("Through " + data.asOf + " / UTC");
  const m = insights;
  const monthName = (s) =>
    new Date(s + "-01").toLocaleString("en-GB", {
      month: "short",
      timeZone: "UTC",
    });
  m.totals.forEach((v, i) => {
    const n = Math.ceil((10 * v) / Math.max(...m.totals, 1));
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 4; k++)
        block(
          42 + i * 101 + k * 18,
          300 - j * 18,
          15,
          j < n ? sq[1 + Math.floor((3 * j) / 9)] : sq[0],
          i * 0.06 + 0.04 * j,
        );
    txt(75 + 101 * i, 112, v, 21, ink, i * 0.07, "middle");
    txt(
      75 + 101 * i,
      349,
      monthName(m.months[i]),
      21,
      muted,
      0.2 + i * 0.07,
      "middle",
    );
  });
  rule(379);
  [
    ["Top weekday", m.weekday],
    ["Busiest month", m.bestMonth],
    ["Monthly mean", m.avg],
    ["Longest pause", m.quiet + " days"],
    ["Merged / all PRs", m.accept],
    ["External merges", data.external],
    ["Followers", data.followers],
    ["Public repos", data.repos],
  ].forEach(([k, v], i) =>
    smallLabel(
      38 + (i % 4) * 306,
      424 + 98 * Math.floor(i / 4),
      k,
      v,
      i * 0.08,
    ),
  );
  await save(
    "analytics",
    1280,
    603,
    "Monthly contributions " +
      m.months.map((v, i) => v + " " + m.totals[i]).join(", ") +
      ". Most active weekday " +
      m.weekday +
      ". Lifetime PR merge rate " +
      m.accept,
  );
  const ranked = m.recent
    .filter((r) => r.authored > 0)
    .sort((a, b) => b.authored - a.authored);
  const byActivity = ranked.length ? ranked : m.recent;
  title("Repository activity");
  caption(
    ranked.length
      ? "Authored commits / contribution year"
      : "Most recent public pushes",
  );
  byActivity.slice(0, 5).forEach((r, i) => {
    const Y = 112 + i * 52;
    block(38, Y - 16, 18, sq[4 - (i % 4)], i * 0.13);
    txt(84, Y, clean(r.name, 40), 23, ink, i * 0.13);
    txt(765, Y, clean(r.language || "—", 18), 21, muted, 0.13 * i);
    txt(
      1240,
      Y,
      ranked.length ? r.authored + " commits" : r.pushedAt.slice(0, 10),
      21,
      red,
      0.13 * i,
      "end",
    );
  });
  rule(353);
  const base = m.baseline;
  txt(
    36,
    398,
    base
      ? "Tracking since " + base.date
      : "History begins with the first authenticated refresh.",
    23,
    ink,
  );
  txt(
    36,
    442,
    base
      ? "Net repositories " +
          (data.repos - base.repos) +
          "   /   Newly observed tools " +
          (m.firstSeen.join(", ") || "none").slice(0, 44)
      : "Future updates compare repository counts, languages and technology adoption.",
    21,
    muted,
  );
  if (base) {
    const samples = m.history.slice(-24);
    samples.forEach((record, i) => {
      let yy = 581;
      const total =
        Object.values(record.languages).reduce((x, y) => x + y, 0) || 1;
      for (const [j, [name]] of m.languages.slice(0, 5).entries()) {
        const h = (114 * (record.languages[name] || 0)) / total;
        if (h > 0) {
          yy -= h;
          rect(38 + i * 49, yy, 43, h, palette[j], 1, anim(i * 0.048));
        }
      }
    });
    txt(
      36,
      620,
      "Language share / " +
        m.languages
          .slice(0, 5)
          .map((a) => a[0])
          .join(" · ")
          .slice(0, 68),
      19,
      muted,
    );
  }
  await save(
    "history",
    1280,
    base ? 652 : 482,
    "Repository activity: " +
      byActivity
        .slice(0, 5)
        .map((r) => r.name)
        .join(", ") +
      ". Technology and language history.",
  );

  const awards = [
    ["Code architect", data.repos, 50, "repos"],
    ["Century builder", data.repos, 100, "repos"],
    ["Consistent", longest.length, 30, "days"],
    ["Dedicated", longest.length, 100, "days"],
    ["Star collector", data.stars, 100, "stars"],
    ["Contributor", data.external, 10, "external PRs"],
    ["Polyglot", m.languages.length, 10, "languages"],
    ["Community", data.followers, 100, "followers"],
    ["Year in code", data.total, 2000, "contributions"],
  ];
  title("Achievement cabinet");
  caption("Bright tiles mark reached targets");
  awards.forEach(([name, v, t, unit], i) => {
    const x = 36 + (i % 3) * 407,
      y = 89 + Math.floor(i / 3) * 126,
      on = v != null && v >= t;
    rect(x, y, 393, 112, sq[0], 12);
    sprite(
      on
        ? [
            "011111110",
            "110111011",
            "101111101",
            "011111110",
            "001111100",
            "000111000",
            "000010000",
            "001111100",
          ]
        : [
            "000111000",
            "001000100",
            "001000100",
            "011111110",
            "011101110",
            "011101110",
            "011111110",
          ],
      x + 54,
      y + 53,
      8,
      i * 0.1,
      [bg, on ? red : muted],
    );
    txt(x + 110, y + 45, name, 24, on ? ink : muted, i * 0.1);
    txt(
      x + 110,
      y + 80,
      (v ?? "—") + " / " + t + " " + unit,
      18,
      on ? red : muted,
      i * 0.1 + 0.1,
    );
  });
  await save(
    "awards",
    1280,
    477,
    awards
      .map(([k, v, t, u]) => k + " " + (v ?? "unknown") + " of " + t + " " + u)
      .join(", "),
  );

  // Planet radius represents stars. Rings encode the primary language.
  const planets = [...m.recent]
    .sort((a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt))
    .slice(0, 6);
  title("Repository solar system");
  caption("Size / stars     Orbit / recent push");
  for (let i = 0; i < 114; i++)
    block(
      38 + Math.floor(rand(i) * 705),
      92 + Math.floor(rand(i + 800) * 358),
      i % 6 ? 3 : 5,
      sq[i % 4 ? 1 : 2],
      i * 0.009,
    );
  planets
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
    .forEach((r, i) => {
      const radius = 97 + i * 47;
      const orbit = (t) => [
        390 + Math.round(radius * Math.cos(t)),
        272 + Math.round(radius * 0.53 * Math.sin(t)),
      ];
      for (let a = 0; a < 140; a++)
        block(...orbit(a * 0.04488), 3, sq[1], a * 0.006);
      const [X, Y] = orbit([0.6, 3.7, 2, 5.2, 3.1, 0.43][i]);
      const size = 9 + Math.min(17, Math.round(3 * Math.sqrt(r.stars)));
      const col = palette[i % palette.length];
      for (let u = -size; u <= size; u += 5)
        for (let v = -size; v <= size; v += 5)
          if (u * u + v * v < size * size)
            block(X + u, Y + v, 5, u + v > size * 0.5 ? muted : col, 0.21 * i);
      block(782, 112 + i * 56, 15, col, i * 0.12);
      txt(814, 128 + i * 56, clean(r.name, 23), 21, ink, i * 0.12);
      txt(1242, 128 + i * 56, r.stars + " stars", 19, red, i * 0.12, "end");
    });
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++)
      if (i * i + j * j < 28)
        block(
          388 + i * 6,
          270 + j * 6,
          5,
          i + j > 1 ? red : sq[3],
          0.01 * (i + j + 10),
        );
  await save(
    "solar",
    1280,
    485,
    "Most starred repositories orbit by push recency. " +
      planets.map((r) => r.name + " " + r.stars).join(", "),
  );
  title("Contribution universe");
  caption("Seven views of the same public activity");
  const heights = m.totals.map((n) => n / Math.max(1, ...m.totals));
  [
    "Galaxy",
    "Mountains",
    "Language DNA",
    "River",
    "Forest",
    "Snake",
    "Circuit",
  ].forEach((name, i) => {
    let Y = 104 + i * 73;
    txt(36, Y + 11, name, 22, ink, i * 0.1);
    const N = i === 0 ? days.length : 96;
    for (let k = 0; k < N; k++) {
      const x = 262 + k * 10,
        dy = Math.round(21 * Math.sin(k * 0.18)),
        v = heights[Math.floor(k / 8)] || 0,
        delay = (k / N) * 1.26;
      if (i === 0) {
        const n = days[k][1];
        if (n)
          block(
            262 + Math.floor((950 * k) / N),
            Y + Math.floor((rand(k) - 0.5) * 52),
            3 + Math.round((6 * n) / peak),
            sq[1 + Math.ceil((3 * n) / peak)],
            delay,
          );
      }
      if (i === 1) {
        const h = 1 + Math.round(v * (1 + Math.min(k % 8, 7 - (k % 8))) * 1.5);
        for (let j = 0; j < h; j++)
          block(x, Y + 22 - 8 * j, 7, j === h - 1 ? red : sq[2], delay);
      }
      if (i === 2) {
        const color =
          palette[cells.length ? Math.max(0, palette.indexOf(cells[k])) : 0];
        block(x, Y + dy, 8, color, delay);
        block(x, Y - dy, 8, color, delay);
        if (!(k % 4))
          rect(x + 3, Y - Math.abs(dy), 2, Math.abs(dy) * 2, sq[1], 0);
      }
      if (i === 3)
        for (let n = 0; n < 2 + v * 4; n++)
          block(
            x,
            Y + Math.round(dy * 0.64) + n * 6 - 10,
            6,
            n === 0 ? red : sq[2],
            delay,
          );
      if (i === 4 && k % 8 === 3) {
        const h = 1 + Math.round(4 * v);
        rect(x, Y + 8, 6, 17, muted);
        for (let a = 0; a < h; a++)
          for (let b = -a; b <= a; b++)
            block(x + b * 8, Y + 7 - (h - a) * 8, 7, sq[4 - (a % 3)], delay);
      }
      if (i === 5) {
        const n = days.slice(-96)[k]?.[1] || 0;
        block(x, Y + Math.round(dy * 0.9), 8, n ? red : sq[1], delay);
        rect(
          x,
          Y + Math.round(dy * 0.9),
          9,
          9,
          ink,
          2,
          ' opacity="0"' + anim(delay, "snake"),
        );
      }
      if (i === 6) {
        const h = Math.round(36 * v) - 16;
        block(x, Y + h, 8, red, delay);
        if (k % 8 === 0) {
          rect(x, Y - 16, 3, 39, sq[2]);
          block(x - 3, Y - 21, 11, red, delay);
        }
      }
    }
  });
  await save(
    "universe",
    1280,
    602,
    "Pixel galaxy and snake from daily contributions, language DNA and monthly mountains, river, forest and circuit.",
  );
  title("Research and engineering");
  caption("Open a project");
  await save("labs", 1280, 84, "Research projects");
  for (const [i, [name, repo]] of c.labs.entries()) {
    sprite(iconsGrid[i], 63, 61, 7, 0.1);
    txt(129, 54, name, 26);
    txt(129, 89, clean(repo, 35), 19, muted, 0.25);
    await save(
      "lab-" + i,
      630,
      122,
      name + " · " + repo,
      "https://github.com/" + c.username + "/" + repo,
    );
  }
  title("Projects and brands");
  await save("brands", 1280, 84, "Projects and brands");
  for (const [i, [name, sub, url]] of c.brands.entries()) {
    const w = i === 0 ? 1280 : 630;
    for (let k = 0; k < 16; k++)
      block(
        35 + (k % 4) * 14,
        35 + Math.floor(k / 4) * 14,
        12,
        sq[((i + k * 3 + Math.floor(k / 4)) % 4) + 1],
        k * 0.04,
      );
    txt(117, 55, name, 26);
    txt(117, 90, sub, 21, muted, 0.18);
    txt(w - 40, 64, "+", 31, red, 0.3, "end");
    await save("brand-" + i, w, 124, name + " · " + sub, url);
  }
  for (const [key, p] of [
    ["week", m.weekly],
    ["month", m.monthly],
    ["year", m.annual],
  ]) {
    title(key === "year" ? "Year in code" : "Month in code", 630);
    txt(595, 53, p.prefix, 22, red, 0.1, "end");
    txt(35, 150, p.total, 67, red, 0.2);
    txt(35, 192, "contributions", 22, muted, 0.23);
    const parts =
      key === "year"
        ? m.totals
        : key === "week"
          ? days.slice(-7).map((x) => x[1])
          : days.filter((x) => x[0].startsWith(p.prefix)).map((x) => x[1]);
    parts.forEach((v, i) => {
      const step = 258 / parts.length,
        h = 3 + Math.round((88 * v) / Math.max(1, ...parts));
      rect(
        338 + i * step,
        192 - h,
        step - 3,
        h,
        sq[i % 2 ? 3 : 4],
        2,
        anim(i * 0.03),
      );
    });
    const rows = [
      ["Active days", p.active],
      ["New repositories", p.created],
      ["Peak day", p.peak?.[0]],
      ["Previous year to date", p.prior],
      ["Net stars", p.stars],
      ["Net releases", p.releases],
    ];
    rows.forEach(([k, v], i) => {
      txt(36, 255 + i * 41, k, 21, muted, 0.16 * i);
      txt(590, 255 + i * 41, v ?? "—", 22, ink, 0.16 * i, "end");
    });
    txt(36, 536, "Leading language", 21, muted, 0.6);
    txt(590, 536, m.languages[0]?.[0] || "—", 22, ink, 0.64, "end");
    txt(36, 577, "New tools", 21, muted, 0.65);
    txt(590, 577, p.newTools?.length ?? "—", 22, ink, 0.67, "end");
    await save(
      "wrapped-" + key,
      630,
      616,
      [
        p.prefix,
        p.total + " contributions",
        ...rows.map(([k, v]) => k + " " + (v ?? "unavailable")),
      ].join(" · "),
      "profile/exports/" + key + ".png",
    );
  }
  title("From Kerala");
  caption(season || "Personal milestones");
  // Traditional Kerala roofline, palms and a small pixel robot.
  for (let k = 0; k < 43; k++)
    block(
      38 + k * 12,
      247 + Math.round(Math.sin(k * 0.4) * 4),
      10,
      sq[1 + (k % 2)],
      0.018 * k,
    );
  for (let j = 0; j < 7; j++)
    for (let k = -j * 2; k <= j * 2; k++)
      block(312 + k * 9, 107 + j * 10, 8, j % 2 ? red : sq[3], j * 0.08);
  for (let k = -4; k <= 4; k++)
    for (let j = 0; j < 7; j++)
      block(312 + k * 22, 179 + j * 9, 8, muted, j * 0.05);
  for (const [x, y] of [
    [115, 116],
    [492, 146],
  ]) {
    for (let j = 0; j < (236 - y) / 9; j++)
      block(x + Math.round(j * 0.65), y + 9 * j, 8, ink, j * 0.05);
    for (let j = -2; j <= 2; j++)
      for (let k = 1; k <= 6; k++)
        block(
          x + 5 * j * k,
          y - 7 * k + k * k + Math.abs(j) * k,
          8,
          red,
          0.08 * k,
        );
  }
  sprite(
    [
      "000010000",
      "000111000",
      "011111110",
      "110111011",
      "111111111",
      "001111100",
      "011111110",
      "010111010",
      "001000100",
    ],
    643,
    175,
    14,
    0.12,
  );
  txt(
    757,
    126,
    "GitHub since " + data.profile.createdAt.slice(0, 10),
    25,
    ink,
    0.15,
  );
  const reached = awards.filter(([, v, t]) => v >= t);
  const crossed = reached.filter(
    ([name, v, target]) =>
      base &&
      ({ repos: m.history.at(-2)?.repos, stars: m.history.at(-2)?.stars }[
        awards.find((row) => row[0] === name)[3]
      ] ?? target) < target,
  );
  if (crossed.length || season)
    for (let j = 0; j < 40; j++)
      block(
        70 + Math.floor(rand(j) * 1110),
        68 + Math.floor(rand(j + 123) * 165),
        6,
        sq[(j % 4) + 1],
        j * 0.034,
        "drop",
      );
  if (season === "Birthday") {
    sprite(
      [
        "000010000",
        "000010000",
        "000030000",
        "011111110",
        "144444441",
        "133333331",
        "144444441",
        "111111111",
      ],
      643,
      75,
      8,
      0.35,
    );
  }
  txt(757, 177, reached.length + " milestones reached", 24, red, 0.36);
  txt(
    757,
    226,
    (data.partial ? "Snapshot " : "Refreshed ") + data.asOf,
    21,
    muted,
    0.52,
  );
  await save(
    "personal",
    1280,
    300,
    "Kerala · " + (season || "GitHub milestones") + " · " + data.asOf,
  );
  for (const [i, [name, url]] of Object.entries(c.links).entries()) {
    group(0.08, () => logo(name, 32, 32, 36, red), "flip");
    txt(87, 59, name, 24, ink, 0.24);
    for (let j = 0; j < 3; j++)
      block(248 + j * 11, 46, 8, sq[j + 2], 0.4 + j * 0.19);
    await save("link-" + (i + 1), 294, 100, name, url);
  }
  txt(36, 69, "$ git push origin main", 26, ink);
  range(23).forEach((i) =>
    block(432 + i * 18, 51, 15, sq[2 + Math.floor(i / 8)], 0.18 + i * 0.063),
  );
  txt(1240, 69, "Everything up-to-date", 26, red, 1.65, "end");
  await save(
    "footer",
    1280,
    120,
    "git push origin main · Everything up-to-date",
  );
}
const groups = [
  [
    "",
    [
      "header",
      "summary",
      "availability",
      "cv",
      "catalogue",
      "impact",
      "expertise",
      "projects",
      "project-1",
      "project-2",
      "project-3",
      "project-4",
      "stack",
      "city",
      "stats",
      "languages",
    ],
  ],
  ["01  ·  Security operations centre", ["room", "twin", "command"]],
  [
    "02  ·  MITRE ATT&CK and detection engineering",
    ["detection", "attack", "rules"],
  ],
  [
    "03  ·  Case studies and architecture",
    [
      "roles",
      "case-0",
      "case-1",
      "case-2",
      "case-3",
      "design",
      "graph",
      "tree",
    ],
  ],
  [
    "04  ·  Repository maintenance and security",
    ["posture", "hygiene", "maintenance", "about"],
  ],
  [
    "05  ·  Education, certifications and research",
    [
      "education",
      "career",
      "research",
      "benchmark",
      "labs",
      ...c.labs.map((_, i) => "lab-" + i),
      "map",
      "terminal",
    ],
  ],
  [
    "06  ·  Project momentum and technology evolution",
    ["momentum", "evolution", "metro", "history"],
  ],
  [
    "07  ·  Contribution universe and achievements",
    [
      "streak",
      "awards",
      "analytics",
      "time",
      "solar",
      "universe",
      "identity",
      "garden",
    ],
  ],
  ["08  ·  Weekly, monthly and annual Wrapped", ["wrapped-week", "wrapped-month", "wrapped-year"]],
  [
    "09  ·  Brands, Carnatic violin and Kerala",
    [
      "brands",
      ...c.brands.map((_, i) => "brand-" + i),
      "desk",
      "violin",
      "personal",
    ],
  ],
  ["", ["link-1", "link-2", "link-3", "link-4", "footer"]],
];
const field = (v) => String(v ?? "—").replace(/[<>|`\[\]\r\n]/g, " ");
const detail = c.projects.map((p) =>
  [
    "## " + field(p.name),
    p.url,
    field(p.description),
    "| Metric | Value |\n| --- | --- |\n" +
      Object.entries({
        Language: p.language,
        Topics: p.tags.join(", "),
        Stars: p.stars,
        Forks: p.forks,
        "Open issues": p.issues,
        Created: p.createdAt?.slice(0, 10),
        "Last push": p.pushedAt?.slice(0, 10),
        "Latest release": p.release,
        CI: p.ci,
        Licence: p.license,
        Revision: p.oid?.slice(0, 7),
        Website: p.site,
        "Language bytes":
          Object.entries(p.languages || {})
            .map(([n, v]) => n + " " + v)
            .join(", ") || null,
      })
        .map(([k, v]) => "| " + k + " | " + field(v) + " |")
        .join("\n"),
  ].join("\n\n"),
);
fs.writeFileSync(
  "profile/reports/Projects.md",
  [
    "# Featured projects",
    "Public repository data through " +
      data.asOf +
      ". A dash means unavailable.",
    ...detail,
  ].join("\n\n") + "\n",
);
function markup(theme) {
  const preview = !!theme;
  const map = new Map(cards.map((c) => [c.id, c]));
  return groups
    .map(([heading, ids]) => {
      let line = 0;
      const list = ids
        .map((id, i) => {
          const { pct, alt, url } = map.get(id);
          const src = (t) => "profile/cards/" + id + "-" + t + ".svg";
          const source = preview
            ? '<source media="(prefers-reduced-motion: reduce)" srcset="static:' +
              src(theme) +
              '">'
            : '<source media="(prefers-color-scheme: dark)" srcset="' +
              src("dark") +
              '">';
          const pic =
            "<picture>" +
            source +
            '<img loading="lazy" src="' +
            src(theme || "light") +
            '" width="' +
            pct +
            '%" alt="' +
            esc(alt) +
            '"></picture>';
          const href =
            preview && url?.startsWith("profile/") ? "download:" + url : url;
          const item = href
            ? '<a href="' +
              esc(href) +
              '"' +
              (href.startsWith("download:")
                ? ' download="' + url.split("/").pop() + '"'
                : "") +
              ">" +
              pic +
              "</a>"
            : pic;
          line += pct;
          const end = line >= 92 || map.get(ids[i + 1])?.pct !== pct;
          if (end) line = 0;
          return item + (end ? "<br>\n" : " ");
        })
        .join("");
      const extras = heading.includes("Repository maintenance")
        ? '<a style="font-size:16px" href="' +
          (preview ? "download:" : "") +
          'profile/reports/CHANGELOG.md" ' +
          (preview ? 'download="CHANGELOG.md"' : "") +
          ">Public changelog</a>"
        : "";
      const section = '<p align="center">\n' + list + extras + "</p>\n";
      return heading
        ? "<details><summary><strong>" +
            heading +
            "</strong></summary>\n\n" +
            section +
            "\n</details>\n\n"
        : section;
    })
    .join("");
}
await exportsForProfile(
  { ...c, fullName: config.fullName },
  data,
  insights,
  info,
);
await documents({ ...c, fullName: config.fullName }, data, info);
await brandAssets(c, data, insights);
fs.writeFileSync("README.md", markup());
const html =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
  esc(c.name) +
  ' | GitHub preview</title><style>body,p{margin:0}body{font:16px system-ui;background:#0d1117}nav{position:sticky;top:0;background:#161b22;padding:15px;text-align:center;z-index:5}nav a{color:white;margin:16px}section{padding:20px 10px;scroll-margin-top:50px}#light{background:white;color:#261215}#dark{background:#0d1117;color:white}main{max-width:896px;margin:auto}p{font-size:0}p>a:has(picture){display:inline-block;vertical-align:top;width:100%}p>a:has(img[width="49%"]){width:49%;margin-inline:.45%}p>a:has(img[width="23%"]){width:23%;margin-inline:1%}p>a picture img[width]{width:100%;margin-inline:0}img{vertical-align:top;margin-bottom:14px}img[width="49%"]{margin-inline:.45%}img[width="23%"]{margin-inline:1%}summary{padding:18px 6px;cursor:pointer}details{border-top:1px solid #8885}details:last-of-type{margin-bottom:20px}summary:hover{background:#8881}details p{padding-top:4px}details[open] summary{color:#d33}nav a{font-weight:600;text-decoration:none}nav a:hover{text-decoration:underline}p>a[href^="https"]:not(:has(picture)){font-size:16px;color:inherit}@media(max-width:600px){p>a:has(img[width="49%"]){width:100%;margin-inline:0}p>a:has(img[width="23%"]){width:48%}img[width="49%"]{width:100%;margin-inline:0}img[width="23%"]{width:48%}summary{font-size:14px}img{margin-bottom:9px}nav a{margin:8px}summary{line-height:1.5}}</style><nav><a href="#dark">Dark preview</a><a href="#light">Light preview</a></nav>' +
  ["dark", "light"]
    .map(
      (t) => '<section id="' + t + '"><main>' + markup(t) + "</main></section>",
    )
    .join("") +
  "</html>";
fs.writeFileSync(
  "preview.html",
  html
    .replace(/(static:)?(profile\/cards\/[\w-]+\.svg)/g, (_, still, path) => {
      let svg = fs.readFileSync(path, "utf8");
      if (still)
        svg = svg
          .replace(/ class="\w+ t\d+"/g, "")
          .replace(/@keyframes[\s\S]*?<\/style>/, "</style>");
      return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
    })
    .replace(
      /download:(profile\/[\w.\/-]+)/g,
      (_, file) =>
        "data:" +
        (file.endsWith(".pdf")
          ? "application/pdf"
          : file.endsWith(".md")
            ? "text/markdown"
            : "image/png") +
        ";base64," +
        fs.readFileSync(file).toString("base64"),
    ),
);
console.log(cards.length * 2, "SVGs rendered", data.asOf);
