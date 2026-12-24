import type { Candidate, Job } from "../types";
import { withSkill } from "./growth";
import { GOOD_MATCH, jobScore, matchCriteria, type Criterion } from "./match";
import { canonical } from "./skills";

export interface Demand {
  skill: string;
  /** Bu teknolojiyi isteyen açık ilan sayısı. */
  jobs: number;
  status: Criterion["status"];
}

export interface Market {
  jobs: number;
  companies: number;
  /** Geliştiriciye iyi uyan ilanlar. */
  matching: number;
  demand: Demand[];
  /** Kanıtlanırsa daha çok ilanı iyi uyuma taşıyan teknolojiler. */
  unlocks: (Demand & { opens: number })[];
}

const good = (me: Candidate, job: Job) => (jobScore(me, job) ?? 0) >= GOOD_MATCH;

export function marketOf(all: Job[], me: Candidate): Market {
  const jobs = all.filter((j) => !j.closed);
  const asks = new Map<string, Job[]>();
  for (const job of jobs) {
    for (const skill of new Set(job.stack.map(canonical))) asks.set(skill, [...(asks.get(skill) ?? []), job]);
  }
  const demand = [...asks]
    .map(([skill, list]) => ({ skill, jobs: list.length, status: matchCriteria(me, [skill])[0].status }))
    .sort((a, b) => b.jobs - a.jobs || a.skill.localeCompare(b.skill, "en"));
  const unlocks = demand
    .filter((d) => d.status !== "verified")
    .map((d) => ({ ...d, opens: asks.get(d.skill)!.filter((j) => !good(me, j) && good(withSkill(me, d.skill), j)).length }))
    .sort((a, b) => b.opens - a.opens || b.jobs - a.jobs);
  return {
    jobs: jobs.length,
    companies: new Set(jobs.map((j) => j.company)).size,
    matching: jobs.filter((j) => good(me, j)).length,
    demand,
    unlocks,
  };
}
