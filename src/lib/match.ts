import type { Candidate, Claim, EvidenceStatus, Job, Weights } from "../types";
import { canonical } from "./skills";

export const DEFAULT_WEIGHTS: Weights = { lang: 45, arch: 30, act: 25 };
/** Bu puandan sonrası iyi uyum sayılır; filtre ve bildirimler bunu kullanır. */
export const GOOD_MATCH = 70;
export const STATUSES: EvidenceStatus[] = ["verified", "partial", "missing", "unverifiable"];

export interface Criterion {
  skill: string;
  /** Adayın CV'sinde hiç geçmeyen kriter de "missing" sayılır. */
  status: Exclude<EvidenceStatus, "unverifiable">;
  claimId?: string;
}

export interface Match {
  score: number;
  coverage: number;
  criteria: Criterion[];
}

const same = (a: string, b: string) => a.toLocaleLowerCase("en") === b.toLocaleLowerCase("en");

/** Birden çok teknoloji içeren iddiada tek teknolojinin durumu. */
export const statusOf = (claim: Claim, skill: string) => claim.skillStatus?.[skill] ?? claim.status;

/** CV iddiaları ve CV'de geçmeyip kodda görülenler. */
export const allClaims = (candidate: Candidate) => [...candidate.claims, ...(candidate.extra ?? [])];

const RANK = { verified: 2, partial: 1, missing: 0 } as const;
const POINTS = { verified: 1, partial: 0.5, missing: 0 } as const;

export function matchCriteria(candidate: Candidate, stack: string[]): Criterion[] {
  return stack.map((skill) => {
    let best: Criterion = { skill, status: "missing" };
    for (const claim of allClaims(candidate)) {
      const named = claim.skills.find((s) => same(canonical(s), canonical(skill)));
      const status = named && statusOf(claim, named);
      if (!status || status === "unverifiable") continue;
      if (!best.claimId || RANK[status] > RANK[best.status]) best = { skill, status, claimId: claim.id };
    }
    return best;
  });
}

/** Doğrulanamaz iddialar puana hiç girmez; aday bunlar için ceza almaz. */
export function matchJob(candidate: Candidate, job: Job, weights: Weights = job.weights): Match {
  const criteria = matchCriteria(candidate, job.stack);
  const coverage = criteria.length
    ? Math.round((criteria.reduce((sum, c) => sum + POINTS[c.status], 0) / criteria.length) * 100)
    : 0;
  const total = weights.lang + weights.arch + weights.act || 1;
  const score = Math.round(
    (coverage * weights.lang + candidate.archScore * weights.arch + candidate.actScore * weights.act) / total
  );
  return { score, coverage, criteria };
}

/** Mobilden başvuran aday sitede hiç taranmamış olabilir; bu, sıfır puan demek değildir. */
export const isScanned = (c: Candidate) => c.claims.length > 0 || c.repos.length > 0 || Boolean(c.live);
export const scoreOf = (candidate: Candidate, job: Job) => (isScanned(candidate) ? matchJob(candidate, job).score : null);

/** Serbest metinden okunan ilanda tek teknoloji, uyumu söylemeye yetmez; yanıltan bir puan yerine puan verilmez. */
export const jobScore = (candidate: Candidate, job: Job) => (job.stack.length > (job.url ? 1 : 0) ? matchJob(candidate, job).score : null);

export function countStatuses(candidate: Candidate) {
  const counts: Record<EvidenceStatus, number> = { verified: 0, partial: 0, missing: 0, unverifiable: 0 };
  for (const claim of candidate.claims) counts[claim.status] += 1;
  return counts;
}

export const skillsWith = (candidate: Candidate, ...statuses: EvidenceStatus[]) => [
  ...new Set(allClaims(candidate).flatMap((c) => c.skills.filter((s) => statuses.includes(statusOf(c, s))))),
];
export const topSkills = (candidate: Candidate, n = 3) => skillsWith(candidate, "verified").slice(0, n);

export function toneVar(score: number) {
  if (score >= 75) return "var(--tone-strong)";
  if (score >= 50) return "var(--tone-mid)";
  return "var(--tone-low)";
}
