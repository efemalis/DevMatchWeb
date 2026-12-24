import { ME } from "../data/candidates";
import type { ArchSignal, Candidate, Claim, CodeSnippet, CvClaim, EvidenceStatus, TimelineRow } from "../types";
import { hasExt, isBorrowed, type RepoFacts, type Snapshot } from "./github";
import { CI, COMPOSE, DOCKERFILE, SKILLS, findSkill, type Skill } from "./skills";
import { byStart } from "./timeline";

const DAY = 86_400_000;
const CONTEXT = 3;
const WINDOW = 14;

const COLORS: Record<string, string> = {
  "C#": "#4f9d4a", TypeScript: "#4b8bd4", JavaScript: "#cdb94a", Dart: "#29a9a1", Go: "#45b4d6", Python: "#5b8fc7", Java: "#b8762f",
  Kotlin: "#a37bf0", Swift: "#e0694b", Rust: "#c98a6b", PHP: "#7a80b8", Ruby: "#b5443f", "C++": "#e0608a", HTML: "#d0714e", CSS: "#8a6cc4",
};

const COMMENT = /^\s*(?:#(?!\w*include)|\/\/|--|<!--)/;
const SECRET = /((?:password|passwd|pwd|secret|token|api[_-]?key|connection_?string)[\w-]*["']?\s*[:=]\s*).+/i;

/** Kanıt satırlarını çevresindeki birkaç satırla keser, gizli olabilecek değerleri kapatır. */
export function cut(login: string, repo: RepoFacts, path: string, text: string, hits: number[]): CodeSnippet {
  const lines = text.split(/\r?\n/);
  const start = Math.max(1, (hits[0] ?? 1) - CONTEXT);
  const manifest = /\.(json|\w+proj|toml|mod|txt|props|xml)$/.test(path);
  const code = lines
    .slice(start - 1, start - 1 + WINDOW)
    .map((l) => (manifest ? l : l.replace(SECRET, "$1•••")).slice(0, 200))
    .join("\n")
    .replace(/\s+$/, "");
  const end = start + code.split("\n").length - 1;
  const url = `https://github.com/${[login, repo.name, "blob", ...repo.branch.split("/"), ...path.split("/")].map(encodeURIComponent).join("/")}`;
  return { repo: repo.name, path, start, code, hits: hits.filter((h) => h <= end), url: hits.length ? `${url}#L${hits[0]}` : url };
}

export interface Finding {
  status: "verified" | "partial" | "missing";
  snippets: CodeSnippet[];
  /** Kanıtın bulunduğu bütün repolar; gösterilen dosyalarla sınırlı değildir. */
  repos: string[];
}

/**
 * Bir teknolojinin repolardaki karşılığı. Doğrudan kanıt varsa dolaylı izler gösterilmez.
 * Neredeyse tamamı başkasının olan repodaki kanıt dolaylı sayılır.
 */
export function findEvidence(skill: Skill, { login, repos }: Pick<Snapshot, "login" | "repos">): Finding {
  const direct: CodeSnippet[] = [];
  const indirect: CodeSnippet[] = [];
  const inSource: string[] = [];
  const borrowed = new Set(repos.filter((r) => isBorrowed(r.authors)).map((r) => r.name));
  for (const repo of repos) {
    for (const { path, text } of repo.files) {
      for (const rule of skill.rules) {
        if (!rule.file.test(path)) continue;
        const lines = text.split(/\r?\n/);
        const hits = rule.line ? lines.flatMap((l, i) => (!COMMENT.test(l) && rule.line!.test(l) ? [i + 1] : [])) : [1];
        if (hits.length === 0) continue;
        (rule.weak || borrowed.has(repo.name) ? indirect : direct).push(cut(login, repo, path, text, hits.slice(0, 6)));
        break;
      }
    }
  }
  if (skill.ext) {
    const counts = repos.map((r) => ({ name: r.name, n: r.paths.filter((p) => hasExt(p, skill.ext!)).length }));
    const mine = counts.filter((c) => !borrowed.has(c.name)).reduce((sum, c) => sum + c.n, 0);
    inSource.push(...counts.filter((c) => c.n > 0).map((c) => c.name));
    const samples = repos.flatMap((r) => r.files.filter((f) => hasExt(f.path, skill.ext!)).map((f) => cut(login, r, f.path, f.text, [])));
    const own = samples.find((s) => !borrowed.has(s.repo));
    // Bir iki dosya kopyalanmış olabilir; dil için en az üç kaynak dosya aranır.
    if (own && mine >= 3) direct.push(own);
    else if (samples.length) indirect.push(own ?? samples[0]);
  }
  const reposOf = (list: CodeSnippet[]) => [...new Set([...list.map((s) => s.repo), ...inSource])];
  if (direct.length) return { status: "verified", snippets: direct.slice(0, 3), repos: reposOf(direct).filter((r) => !borrowed.has(r)) };
  if (indirect.length) return { status: "partial", snippets: indirect.slice(0, 3), repos: reposOf(indirect) };
  return { status: "missing", snippets: [], repos: [] };
}

const TESTS = /(^|\/)(tests?|__tests__|spec)\/|\.(test|spec)\.[jt]sx?$|Tests?\.cs$|_test\.(go|dart|py)$|(^|\/)test_[^/]+\.py$/;
export const ARCH_POINTS: Record<ArchSignal, number> = { manifest: 15, layers: 25, tests: 25, ci: 15, container: 10, schema: 10 };

/** Mimari puan: herhangi bir repoda görülen yapısal işaretlerin toplamı. */
export function archSignals(repos: RepoFacts[]): ArchSignal[] {
  const any = (test: (p: string) => boolean) => repos.some((r) => r.paths.some(test));
  const layered = repos.some((r) => {
    const projects = r.paths.filter((p) => /\.csproj$|(^|\/)(package\.json|go\.mod|pubspec\.yaml|pom\.xml)$/.test(p)).length;
    const folders = new Set(r.paths.flatMap((p) => p.match(/(?:^|\/)(?:src|lib|app|internal)\/([^/]+)\//)?.[1] ?? []));
    return projects >= 2 || folders.size >= 4;
  });
  const found: Record<ArchSignal, boolean> = {
    manifest: any((p) => /\.\w+proj$|(^|\/)(package\.json|pubspec\.yaml|go\.mod|Cargo\.toml|requirements\.txt|pyproject\.toml|pom\.xml|build\.gradle(\.kts)?|Gemfile|composer\.json)$/.test(p)),
    layers: layered,
    tests: any((p) => TESTS.test(p) && !p.endsWith("test/widget_test.dart")), // Flutter şablonunun hazır testi sayılmaz.
    ci: any((p) => CI.test(p)),
    container: any((p) => DOCKERFILE.test(p) || COMPOSE.test(p)),
    schema: any((p) => /(^|\/)migrations?\//i.test(p) || /\.(sql|prisma)$/.test(p)),
  };
  return (Object.keys(found) as ArchSignal[]).filter((k) => found[k]);
}

/** Yarısı son commit'in tazeliği, yarısı son bir yıldaki commit sayısı (200 commit tam puan). */
export function activityScore(lastCommitDays: number, commits: number) {
  const fresh = lastCommitDays <= 7 ? 50 : lastCommitDays <= 30 ? 40 : lastCommitDays <= 90 ? 25 : lastCommitDays <= 180 ? 12 : 0;
  return fresh + Math.min(50, Math.round(commits / 4));
}

const uniqueFiles = (snippets: CodeSnippet[]) => snippets.filter((s, i, all) => all.findIndex((x) => x.repo === s.repo && x.path === s.path) === i);

function judge(claim: CvClaim, findings: Map<string, Finding>): Omit<Claim, "id"> {
  const { text, skills } = claim;
  if (skills.length === 0) return { text, status: "unverifiable", skills, snippets: [] };
  const each = skills.map((s) => findings.get(s)!);
  let status: EvidenceStatus = each.every((f) => f.status === "verified") ? "verified" : each.every((f) => f.status === "missing") ? "missing" : "partial";
  // Kapalı kaynak olduğu söylenen iş public repoda aranmaz; aday ceza almaz.
  if (status === "missing" && claim.closed) status = "unverifiable";
  return {
    text,
    status,
    skills,
    skillStatus: Object.fromEntries(skills.map((s, i) => [s, status === "unverifiable" ? "unverifiable" : each[i].status])),
    snippets: uniqueFiles(each.flatMap((f) => f.snippets.slice(0, 2))).slice(0, 4),
  };
}

/** Doğrulanan her teknoloji için, görüldüğü repoların en eski açılışı ve en yeni güncellemesi. */
function buildTimeline(findings: Map<string, Finding>, repos: RepoFacts[]): TimelineRow[] {
  return [...findings]
    .filter(([, f]) => f.status === "verified")
    .map(([skill, f]) => {
      const seen = repos.filter((r) => f.repos.includes(r.name));
      return {
        skill,
        from: Math.min(...seen.map((r) => Math.min(r.createdAt, r.pushedAt))),
        to: Math.max(...seen.map((r) => r.pushedAt)),
        repos: seen.map((r) => r.name),
      };
    })
    .sort(byStart);
}

export function buildProfile(snapshot: Snapshot, cv: CvClaim[], now: number): Candidate {
  const findings = new Map(SKILLS.map((s) => [s.name, findEvidence(s, snapshot)]));
  const fromCode = (names: string[], prefix: string): Claim[] =>
    names
      .map((name) => ({ name, found: findings.get(name)! }))
      .filter(({ found }) => found.status !== "missing")
      .sort((a, b) => Number(a.found.status === "partial") - Number(b.found.status === "partial"))
      .map(({ name, found }, i) => ({ id: `${prefix}-${i + 1}`, text: name, status: found.status, skills: [name], snippets: found.snippets }));

  const claimed = new Set(cv.flatMap((c) => c.skills));
  const rest = SKILLS.map((s) => s.name).filter((n) => !claimed.has(n));
  const commits = snapshot.repos.reduce((n, r) => n + r.commits, 0);
  const own = snapshot.repos.filter((r) => !isBorrowed(r.authors));
  const base = own.length ? own : snapshot.repos;
  const lastCommitDays = Math.max(0, Math.floor((now - Math.max(...base.map((r) => r.pushedAt))) / DAY));
  const signals = archSignals(own);

  const byLanguage = new Map<string, number>();
  for (const r of base) if (r.language) byLanguage.set(r.language, (byLanguage.get(r.language) ?? 0) + 1 + r.commits);
  // Unvanda yalnızca katalogdaki programlama dilleri geçer; HTML veya şablon dilleri unvan olmaz.
  const top = [...byLanguage].filter(([l]) => l !== "HTML" && l !== "CSS" && findSkill(l)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([l]) => l);

  return {
    id: ME,
    name: snapshot.name,
    title: top.length ? `${top.join(" & ")} Developer` : "Developer",
    location: snapshot.location,
    github: snapshot.login,
    email: "",
    phone: "",
    bio: snapshot.bio,
    lastCommitDays,
    commitsLastYear: commits,
    archScore: signals.reduce((n, s) => n + ARCH_POINTS[s], 0),
    actScore: activityScore(lastCommitDays, commits),
    // CV verilmediyse listelenen her şey doğrudan koddan gelir.
    claims: cv.length ? cv.map((c, i) => ({ id: `cv-${i + 1}`, ...judge(c, findings) })) : fromCode(rest, "code"),
    extra: cv.length ? fromCode(rest, "code") : [],
    timeline: buildTimeline(findings, snapshot.repos),
    repos: [...snapshot.repos]
      .sort((a, b) => b.commits - a.commits || b.pushedAt - a.pushedAt)
      .slice(0, 5)
      .map((r) => ({ name: r.name, language: r.language || "–", color: COLORS[r.language] ?? "#8a92a3", commits: r.commits, description: r.description })),
    authors: Object.fromEntries(snapshot.repos.flatMap((r) => (r.authors ? [[r.name, r.authors]] : []))),
    experience: [],
    education: [],
    languages: [],
    live: {
      at: now,
      cv: cv.length > 0,
      repos: snapshot.repos.length,
      eligible: snapshot.eligible,
      files: snapshot.repos.reduce((n, r) => n + r.files.length, 0),
      signals,
    },
  };
}
