/**
 * Taramanın doğruluğunu, içeriği elle incelenmiş gerçek repolarda ölçer.
 *   npm run measure -- [klon klasörü]
 * Repolar dataset.json'daki commit'te okunur; hiçbir dosyaları çalıştırılmaz.
 * Sonuç yalnızca yazdırılır. --write, src/data/accuracy.json'daki yayınlanan ölçümü değiştirir:
 * bunu yalnızca kurallara hiç etki etmemiş yeni bir B kümesiyle yap. --after, yayınlanan
 * ölçümdeki hangi hataların sonradan düzeldiğini işler, sayılara dokunmaz.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const cache = resolve(process.argv[2] ?? "node_modules/.accuracy");
const dataset = JSON.parse(readFileSync("scripts/accuracy/dataset.json", "utf8"));
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { findEvidence } = await vite.ssrLoadModule("/src/lib/profile.ts");
const { pickSources, MAX_FILE } = await vite.ssrLoadModule("/src/lib/github.ts");
const { pickFiles, isVendored, SKILLS } = await vite.ssrLoadModule("/src/lib/skills.ts");

const git = (dir, ...args) => execFileSync("git", ["-C", dir, "-c", "core.quotepath=off", "-c", "core.longpaths=true", ...args], { encoding: "utf8", maxBuffer: 1 << 29 });

function load({ repo: full, commit, lang }) {
  const dir = join(cache, full.replace("/", "__"));
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    git(dir, "init", "-q");
    git(dir, "fetch", "-q", "--depth", "1", `https://github.com/${full}.git`, commit);
  }
  const paths = git(dir, "ls-tree", "-r", "-l", commit).trim().split("\n").map((l) => l.split("\t")).filter(([meta]) => Number(meta.split(/\s+/)[3]) <= MAX_FILE).map(([, p]) => p);
  const repo = { name: full.split("/")[1], branch: "main", language: lang, description: "", createdAt: 0, pushedAt: 0, commits: 0, paths, files: [] };
  // GitHub taramasıyla aynı dosyalar seçilir.
  const wanted = new Set([...pickFiles(paths), ...pickSources([repo]).map((s) => s.path)]);
  repo.files = [...wanted].map((path) => ({ path, text: git(dir, "cat-file", "blob", `${commit}:${path}`) }));
  repo.paths = paths.filter((p) => !isVendored(p)).slice(0, 4000);
  return repo;
}

const known = new Set(SKILLS.map((s) => s.name));
const repos = dataset.map((row) => {
  for (const s of [...row.present, ...row.unsure]) if (!known.has(s)) throw new Error(`${row.repo}: bilinmeyen teknoloji ${s}`);
  const repo = load(row);
  const found = SKILLS.map((s) => [s.name, findEvidence(s, { login: row.repo.split("/")[0], repos: [repo] }).status]);
  const of = (status) => found.filter(([s, f]) => f === status && !row.unsure.includes(s)).map(([s]) => s);
  const split = (list) => ({ right: list.filter((s) => row.present.includes(s)), wrong: list.filter((s) => !row.present.includes(s)) });
  const [verified, partial] = [split(of("verified")), split(of("partial"))];
  return { set: row.set, repo: row.repo, commit: row.commit, lang: row.lang, present: row.present.length, unsure: row.unsure.length, verified, partial, missed: of("missing").filter((s) => row.present.includes(s)) };
});
await vite.close();

const count = (rows, pick) => rows.reduce((n, r) => n + pick(r), 0);
const totals = (rows) => ({
  repos: rows.length,
  present: count(rows, (r) => r.present),
  unsure: count(rows, (r) => r.unsure),
  verifiedRight: count(rows, (r) => r.verified.right.length),
  verifiedWrong: count(rows, (r) => r.verified.wrong.length),
  partialRight: count(rows, (r) => r.partial.right.length),
  partialWrong: count(rows, (r) => r.partial.wrong.length),
  missed: count(rows, (r) => r.missed.length),
});
const result = { technologies: SKILLS.length, sets: Object.fromEntries(["A", "B"].map((s) => [s, totals(repos.filter((r) => r.set === s))])), repos };
const save = (data) => writeFileSync("src/data/accuracy.json", `${JSON.stringify(data, null, 1)}\n`);
if (process.argv.includes("--write")) save(result);
if (process.argv.includes("--after")) {
  const published = JSON.parse(readFileSync("src/data/accuracy.json", "utf8"));
  for (const old of published.repos) {
    const now = repos.find((r) => r.repo === old.repo);
    old.fixed = [...old.verified.wrong.filter((s) => !now.verified.wrong.includes(s)), ...old.missed.filter((s) => !now.missed.includes(s))];
  }
  save(published);
}
const show = process.argv.find((a) => a.startsWith("--set="))?.slice(6);
for (const r of repos.filter((r) => !show || r.set === show)) console.log(`${r.set} ${r.repo}\n   yanlış doğrulanan: ${r.verified.wrong.join(", ") || "-"} | kısmi doğru: ${r.partial.right.join(", ") || "-"} | kısmi yanlış: ${r.partial.wrong.join(", ") || "-"} | kaçan: ${r.missed.join(", ") || "-"}`);
for (const [s, t] of Object.entries(result.sets)) if (!show || s === show) console.log(s, JSON.stringify(t), `doğruluk %${((t.verifiedRight / (t.verifiedRight + t.verifiedWrong)) * 100).toFixed(1)}`, `bulma %${(((t.verifiedRight + t.partialRight) / t.present) * 100).toFixed(1)}`);
