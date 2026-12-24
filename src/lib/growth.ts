import type { ArchSignal, Candidate, Job } from "../types";
import { matchJob } from "./match";
import { ARCH_POINTS } from "./profile";
import { findSkill } from "./skills";

export type Suggestion = { gain: number } & (
  | { kind: "skill"; skill: string; partial: boolean; proof?: string; claimId?: string }
  | { kind: "arch"; signal: ArchSignal }
);

/** Teknolojiyi kodunda kanıtlamış olsaydı. */
export const withSkill = (candidate: Candidate, skill: string): Candidate => ({
  ...candidate,
  claims: [...candidate.claims, { id: "what-if", text: skill, status: "verified", skills: [skill], snippets: [] }],
});

/** İlan uyumunu artıracak adımlar; kazanç, puanın yeniden hesaplanmasıyla bulunur. */
export function suggestions(candidate: Candidate, job: Job): Suggestion[] {
  const now = matchJob(candidate, job);
  const skills: Suggestion[] = now.criteria
    .filter((c) => c.status !== "verified")
    .map((c) => ({
      kind: "skill",
      skill: c.skill,
      partial: c.status === "partial",
      proof: findSkill(c.skill)?.proof,
      claimId: c.claimId,
      gain: matchJob(withSkill(candidate, c.skill), job).score - now.score,
    }));
  // Yapısal işaretler yalnızca gerçek taramada bilinir.
  const { live } = candidate;
  const arch: Suggestion[] = live
    ? (Object.keys(ARCH_POINTS) as ArchSignal[])
        .filter((s) => !live.signals.includes(s))
        .map((signal) => ({ kind: "arch", signal, gain: matchJob({ ...candidate, archScore: candidate.archScore + ARCH_POINTS[signal] }, job).score - now.score }))
    : [];
  return [...skills, ...arch].filter((s) => s.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 6);
}
