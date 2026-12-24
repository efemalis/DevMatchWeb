import type { Candidate, Job } from "../../types";
import { matchJob } from "../../lib/match";
import { useT } from "../../lib/prefs";
import Meter from "../ui/Meter";
import { Section } from "../ui/PageHead";
import { StatusMark } from "../evidence/Status";

export default function MatchBreakdown({ candidate, job, onClaim }: { candidate: Candidate; job: Job; onClaim?: (id: string) => void }) {
  const { t } = useT();
  const { coverage, criteria } = matchJob(candidate, job);
  const rows = [
    { key: "lang", value: coverage },
    { key: "arch", value: candidate.archScore },
    { key: "act", value: candidate.actScore },
  ] as const;

  return (
    <div className="glass space-y-9 rounded-[30px] p-6 sm:p-8">
      <Section title={t("match.criteria")}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {criteria.map((c) => {
            const body = (
              <>
                <StatusMark status={c.status} />
                <span className="flex-1 text-sm text-fg">{c.skill}</span>
                <span className="text-[13px] text-muted">{t(`ev.${c.status}`)}</span>
              </>
            );
            const box = "flex w-full items-center gap-3 rounded-2xl bg-tint/[0.05] px-4 py-3 text-left";
            return (
              <li key={c.skill}>
                {c.claimId && onClaim ? (
                  <button type="button" onClick={() => onClaim(c.claimId!)} className={`${box} cursor-pointer transition hover:bg-tint/[0.11]`}>
                    {body}
                  </button>
                ) : (
                  <div className={box}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
      <hr className="hairline" />
      <Section title={t("match.breakdown")}>
        <div className="grid gap-x-10 gap-y-7 sm:grid-cols-3">
          {rows.map(({ key, value }) => (
            <div key={key}>
              <p className="text-3xl font-light tracking-tight text-fg tabular-nums">{value}</p>
              <p className="mb-4 mt-1 flex justify-between gap-2 text-[13px] text-muted">
                {t(`w.${key}`)}
                <span>{t("match.weight", { n: job.weights[key] })}</span>
              </p>
              <Meter value={value} />
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
