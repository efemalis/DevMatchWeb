import { useNavigate } from "react-router-dom";
import { matchJob } from "../../lib/match";
import { useT } from "../../lib/prefs";
import { findCandidate, useDb } from "../../lib/store";
import type { Application, Job } from "../../types";
import GlassDialog from "../ui/GlassDialog";
import Meter from "../ui/Meter";

export default function CompareDialog({ pair, onClose }: { pair: { app: Application; job: Job }[]; onClose: () => void }) {
  const { t } = useT();
  const navigate = useNavigate();
  const db = useDb();

  if (pair.length < 2) {
    return (
      <GlassDialog title={t("cand.compare")} onClose={onClose} width="max-w-md">
        <p className="py-6 text-center text-sm text-muted">{t("cmp.hint")}</p>
      </GlassDialog>
    );
  }

  const cols = pair.map(({ app, job }) => {
    const candidate = findCandidate(db, app.candidateId)!;
    const match = matchJob(candidate, job);
    return { app, job, candidate, score: match.score, lang: match.coverage, arch: candidate.archScore, act: candidate.actScore };
  });
  const [a, b] = cols;
  const best = a.score > b.score ? a : b;

  return (
    <GlassDialog title={t("cand.compare")} onClose={onClose} width="max-w-3xl">
      <div className="grid grid-cols-2 gap-x-8 sm:gap-x-14">
        {cols.map((c) => (
          <div key={c.app.id} className="min-w-0">
            <h3 className="truncate text-base font-semibold text-fg">{c.candidate.name}</h3>
            <p className="text-[13px] text-muted">{c.job.title}</p>
            <p className="mt-7 text-6xl font-light leading-none tracking-[-0.04em] text-fg tabular-nums sm:text-7xl">
              {c.score}
              <span className="ml-1 align-top text-lg tracking-normal text-muted">%</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        {(["lang", "arch", "act"] as const).map((key) => (
          <div key={key}>
            <hr className="hairline" />
            <div className="py-5">
              <p className="mb-3 text-[13px] text-muted">{t(`w.${key}`)}</p>
              <div className="grid grid-cols-2 gap-x-8 sm:gap-x-14">
                {cols.map((c) => (
                  <div key={c.app.id} className="flex items-center gap-4">
                    <span className="w-8 text-lg text-fg tabular-nums">{c[key]}</span>
                    <div className="flex-1"><Meter value={c[key]} /></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
        <hr className="hairline" />
      </div>

      <p className="mt-6 text-sm leading-relaxed text-soft">
        {a.score === b.score ? t("cmp.tie") : t("cmp.best", { name: best.candidate.name })}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-x-8 sm:gap-x-14">
        {cols.map((c) => (
          <button key={c.app.id} type="button" onClick={() => navigate(`/adaylar/${c.candidate.id}?job=${c.job.id}`)} className="btn btn-ghost">
            {t("cmp.open")}
          </button>
        ))}
      </div>
    </GlassDialog>
  );
}
