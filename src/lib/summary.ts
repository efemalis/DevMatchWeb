import type { Candidate, Job } from "../types";
import type { Lang } from "./i18n";
import { matchCriteria, topSkills } from "./match";
import { questionsFor, type Question } from "./questions";
import { canonical } from "./skills";

export interface Summary {
  /** Kodda doğrulananlar; ilanda istenenler başta. */
  strong: string[];
  /** Güçlü olanlardan kaçı ilanda isteniyor. */
  wanted: number;
  /** İlanda istenip kodda kanıtı olmayan veya kısmi kalanlar. */
  missing: string[];
  partial: string[];
  ask?: Question;
}

export function summaryOf(candidate: Candidate, job: Job, lang: Lang): Summary {
  const criteria = matchCriteria(candidate, job.stack);
  const of = (status: string) => criteria.filter((c) => c.status === status).map((c) => c.skill);
  const wanted = of("verified");
  const known = new Set(wanted.map(canonical));
  return {
    strong: [...wanted, ...topSkills(candidate, 20).filter((s) => !known.has(canonical(s)))].slice(0, Math.max(4, Math.min(wanted.length, 6))),
    wanted: wanted.length,
    missing: of("missing"),
    partial: of("partial"),
    ask: questionsFor(candidate, job, lang)[0],
  };
}
