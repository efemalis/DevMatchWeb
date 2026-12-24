import type { Authors, ScanErrorCode, ScanStage } from "../types";
import { isVendored, pickFiles, SKILLS } from "./skills";

/** Taramanın GitHub'dan aldığı her şey. Puanlama yalnızca buna bakar. */
export interface RepoFacts {
  name: string;
  branch: string;
  language: string;
  description: string;
  createdAt: number;
  pushedAt: number;
  commits: number;
  /** GitHub bildirmediyse yoktur. */
  authors?: Authors;
  paths: string[];
  files: { path: string; text: string }[];
}
export interface Snapshot {
  login: string;
  name: string;
  bio: string;
  location: string;
  /** Fork, arşiv ve boş repolar hariç toplam. */
  eligible: number;
  repos: RepoFacts[];
}

export class ScanError extends Error {
  code: ScanErrorCode;
  resetAt?: number;
  constructor(code: ScanErrorCode, resetAt?: number) {
    super(code);
    this.code = code;
    this.resetAt = resetAt;
  }
}

interface ApiRepo {
  name: string;
  fork: boolean;
  archived: boolean;
  size: number;
  default_branch: string;
  language: string | null;
  description: string | null;
  created_at: string;
  pushed_at: string;
}

export type OnStep = (stage: ScanStage, percent: number, ...lines: string[]) => void;

/** Girişsiz API saatte 60 istek verir; repo başına 3 istek harcanır. */
export const MAX_REPOS = 8;
export const MAX_FILE = 60_000;
const CACHE_MS = 30 * 60_000;
const YEAR = 365 * 86_400_000;

async function get(url: string, signal: AbortSignal): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) });
  } catch (e) {
    if (signal.aborted) throw e;
    throw new ScanError("network");
  }
  if (res.status === 429 || (res.status === 403 && (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.has("retry-after")))) {
    const retry = Number(res.headers.get("retry-after"));
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    throw new ScanError("limit", retry ? Date.now() + retry * 1000 : reset ? reset * 1000 : undefined);
  }
  if (res.status >= 500) throw new ScanError("network");
  return res;
}

const api = (path: string, signal: AbortSignal) => get(`https://api.github.com${path}`, signal);
const raw = (user: string, repo: string, branch: string, path: string) =>
  `https://raw.githubusercontent.com/${[user, repo, ...branch.split("/"), ...path.split("/")].map(encodeURIComponent).join("/")}`;

/** Önce her dilin en güncel reposu, sonra kalan en güncel repolar. */
export function chooseRepos<T extends { language: string | null; pushed_at: string }>(repos: T[], max: number): T[] {
  const recent = [...repos].sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
  const languages = new Set<string | null>();
  const first = recent.filter((r) => r.language && !languages.has(r.language) && languages.add(r.language));
  return [...new Set([...first, ...recent])].slice(0, max).sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
}

/** Tek kayıtlık sayfanın son sayfa numarası, toplam kayıt sayısıdır. */
export function countFromLink(link: string | null, length: number) {
  const last = link?.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/);
  return last ? Number(last[1]) : length;
}

const LANGUAGES = SKILLS.filter((s) => s.ext);
export const hasExt = (path: string, ext: string[]) => ext.includes(path.slice(path.lastIndexOf(".") + 1).toLowerCase()) && !isVendored(path);

/** GitHub'ın katkı listesi; en çok katkı veren 100 kişi. */
export function countAuthors(list: { login?: string; type: string; contributions: number }[], login: string): Authors | undefined {
  const authors: Authors = { own: 0, others: 0, unknown: 0 };
  for (const { login: who, type, contributions } of list) {
    if (type === "Bot" || who?.endsWith("[bot]")) continue;
    authors[!who ? "unknown" : who.toLowerCase() === login.toLowerCase() ? "own" : "others"] += contributions;
  }
  return authors.own + authors.others + authors.unknown > 0 ? authors : undefined;
}

/** Commit'lerin en az %90'ı başka hesaplara aitse repo kişinin emeğini göstermez. Sahibi belirsiz commit'ler aleyhe sayılmaz. */
export const isBorrowed = (a?: Authors) => a !== undefined && a.others * 10 >= (a.own + a.others + a.unknown) * 9;

/** Her dil için tek bir kaynak dosya okunur; dosyayı en çok içeren repodan. */
export function pickSources(repos: RepoFacts[]) {
  return LANGUAGES.flatMap(({ ext }) => {
    const counted = repos.map((repo) => ({ repo, own: repo.paths.filter((p) => hasExt(p, ext!) && !/\.(min|config|d)\.\w+$/.test(p)) })).filter((c) => c.own.length > 0);
    // Kişinin kendi yazdığı repo öne alınır.
    const best = counted.sort((a, b) => Number(isBorrowed(a.repo.authors)) - Number(isBorrowed(b.repo.authors)) || b.own.length - a.own.length)[0];
    if (!best) return [];
    const path = [...best.own].sort((a, b) => a.split("/").length - b.split("/").length || a.length - b.length)[0];
    return [{ repo: best.repo, path }];
  });
}

const cacheKey = (user: string) => `devmatch.github.3.${user.toLowerCase()}`;

function cached(user: string): Snapshot | null {
  try {
    const hit = JSON.parse(sessionStorage.getItem(cacheKey(user)) ?? "null") as { at: number; data: Snapshot } | null;
    return hit && Date.now() - hit.at < CACHE_MS ? hit.data : null;
  } catch {
    return null;
  }
}

export async function fetchSnapshot(user: string, signal: AbortSignal, onStep: OnStep): Promise<Snapshot> {
  const hit = cached(user);
  if (hit) {
    onStep("extracting", 85, ...hit.repos.flatMap((r) => r.files.map((f) => `${r.name}/${f.path}`)));
    return hit;
  }

  onStep("fetching", 5, `GET /users/${user}`);
  const profileRes = await api(`/users/${encodeURIComponent(user)}`, signal);
  if (profileRes.status === 404) throw new ScanError("user");
  if (!profileRes.ok) throw new ScanError("network");
  const profile = (await profileRes.json()) as { login: string; name: string | null; bio: string | null; location: string | null };

  onStep("fetching", 10, `GET /users/${profile.login}/repos`);
  const listRes = await api(`/users/${encodeURIComponent(profile.login)}/repos?per_page=100&sort=pushed&type=owner`, signal);
  if (!listRes.ok) throw new ScanError("network");
  const eligible = ((await listRes.json()) as ApiRepo[]).filter((r) => !r.fork && !r.archived && r.size > 0);
  if (eligible.length === 0) throw new ScanError("empty");

  const left = Number(listRes.headers.get("x-ratelimit-remaining") ?? 60);
  const reset = Number(listRes.headers.get("x-ratelimit-reset"));
  const chosen = chooseRepos(eligible, Math.min(MAX_REPOS, Math.floor(left / 3)));
  if (chosen.length === 0) throw new ScanError("limit", reset ? reset * 1000 : undefined);

  const since = new Date(Date.now() - YEAR).toISOString();
  const repos: RepoFacts[] = [];
  for (const [i, r] of chosen.entries()) {
    onStep("fetching", 12 + Math.round((i / chosen.length) * 40), `${profile.login}/${r.name}`);
    const base = `/repos/${encodeURIComponent(profile.login)}/${encodeURIComponent(r.name)}`;
    const [tree, commits, people] = await Promise.all([
      api(`${base}/git/trees/${encodeURIComponent(r.default_branch)}?recursive=1`, signal),
      api(`${base}/commits?per_page=1&since=${since}&author=${encodeURIComponent(profile.login)}`, signal),
      api(`${base}/contributors?per_page=100&anon=1`, signal),
    ]);
    if (!tree.ok) continue; // Boş veya erişime kapatılmış repo.
    const { tree: nodes } = (await tree.json()) as { tree: { path: string; type: string; size?: number }[] };
    repos.push({
      name: r.name,
      branch: r.default_branch,
      language: r.language ?? "",
      description: r.description ?? "",
      createdAt: Date.parse(r.created_at),
      pushedAt: Date.parse(r.pushed_at),
      commits: commits.ok ? countFromLink(commits.headers.get("link"), ((await commits.json()) as unknown[]).length) : 0,
      // Boş repoda 204, geçmişi çok büyük repoda 403 döner.
      authors: people.status === 200 ? countAuthors((await people.json()) as Parameters<typeof countAuthors>[0], profile.login) : undefined,
      paths: nodes.filter((n) => n.type === "blob" && (n.size ?? 0) <= MAX_FILE).map((n) => n.path),
      files: [],
    });
  }
  if (repos.length === 0) throw new ScanError("empty");

  const wanted = [...repos.flatMap((repo) => pickFiles(repo.paths).map((path) => ({ repo, path }))), ...pickSources(repos)].filter(
    (w, i, all) => all.findIndex((x) => x.repo === w.repo && x.path === w.path) === i
  );
  for (let i = 0; i < wanted.length; i += 6) {
    const batch = wanted.slice(i, i + 6);
    onStep("extracting", 52 + Math.round((i / wanted.length) * 38), ...batch.map((w) => `${w.repo.name}/${w.path}`));
    await Promise.all(
      batch.map(async ({ repo, path }) => {
        const res = await get(raw(profile.login, repo.name, repo.branch, path), signal);
        if (res.ok) repo.files.push({ path, text: await res.text() });
      })
    );
  }
  // Paralel indirmenin sırası sonucu etkilemesin.
  for (const repo of repos) {
    repo.files.sort((a, b) => a.path.split("/").length - b.path.split("/").length || a.path.localeCompare(b.path, "en"));
    repo.paths = repo.paths.filter((p) => !isVendored(p)).slice(0, 4000);
  }

  const data: Snapshot = {
    login: profile.login,
    name: profile.name?.trim() || profile.login,
    bio: profile.bio?.trim() ?? "",
    location: profile.location?.trim() ?? "",
    eligible: eligible.length,
    repos,
  };
  try {
    sessionStorage.setItem(cacheKey(user), JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* Önbelleğe sığmazsa bir sonraki tarama yeniden indirir. */
  }
  return data;
}
