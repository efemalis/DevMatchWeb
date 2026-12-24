import type { Candidate, Job, Repo } from "../types";
import { matchCriteria, skillsWith } from "./match";
import { canonical } from "./skills";
import { timelineOf } from "./timeline";

export interface ProvenSkill {
  skill: string;
  /** Eski taramalarda tarih bilgisi bulunmaz. */
  span?: { from: number; to: number };
  repos: string[];
}

export interface TailoredCv {
  /** İlanın istediği ve kodda kanıtlanan teknolojiler. */
  wanted: ProvenSkill[];
  /** Kanıtlanan diğer teknolojiler. */
  others: string[];
  projects: (Repo & { skills: string[] })[];
  /** İlanda istenen ama kanıtlanmadığı için CV'ye yazılmayanlar. */
  left: string[];
}

const same = (a: string, b: string) => canonical(a).toLowerCase() === canonical(b).toLowerCase();

/** Kodda kanıtlanmamış hiçbir teknoloji bu CV'ye girmez. */
export function tailoredCv(candidate: Candidate, job: Job, now: number): TailoredCv {
  const criteria = matchCriteria(candidate, job.stack);
  const rows = timelineOf(candidate, now);
  const wanted = criteria
    .filter((c) => c.status === "verified")
    .map(({ skill }) => {
      const row = rows.find((r) => same(r.skill, skill));
      return { skill, span: row && { from: row.from, to: row.to }, repos: row?.repos ?? [] };
    });
  const isWanted = (skill: string) => wanted.some((w) => same(w.skill, skill));
  const projects = candidate.repos
    .map((repo) => {
      const skills = rows.filter((r) => r.repos.includes(repo.name)).map((r) => r.skill);
      return { ...repo, skills: [...skills.filter(isWanted), ...skills.filter((s) => !isWanted(s))] };
    })
    .sort((a, b) => b.skills.filter(isWanted).length - a.skills.filter(isWanted).length || b.commits - a.commits)
    .slice(0, 4);
  return {
    wanted,
    others: skillsWith(candidate, "verified").filter((s) => !isWanted(s)),
    projects,
    left: criteria.filter((c) => c.status !== "verified").map((c) => c.skill),
  };
}
