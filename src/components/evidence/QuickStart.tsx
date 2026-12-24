import { useState } from "react";
import { Link } from "react-router-dom";
import { ME } from "../../data/candidates";
import { fmtPct } from "../../lib/dates";
import { useAllJobs } from "../../lib/externalJobs";
import { jobScore, skillsWith } from "../../lib/match";
import { useT } from "../../lib/prefs";
import { actions, findCandidate, useDb } from "../../lib/store";

/** GitHub'ı bağlı kişi tek düğmeyle hem izin verir hem taramayı başlatır. */
export function QuickStart({ user, onStart, onForm }: { user: string; onStart: () => void; onForm: () => void }) {
  const { t } = useT();
  const [auto, setAuto] = useState(false);
  return (
    <section className="glass rise max-w-3xl rounded-[32px] p-6 sm:p-9">
      <h2 className="text-2xl font-semibold tracking-tight text-fg">{t("quick.title")}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-soft">{t("quick.lead", { user })}</p>
      <ul className="mt-5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-soft">
        <li>{t("quick.reads")}</li>
        <li>{t("quick.never")}</li>
        <li>{t("quick.visible")}</li>
      </ul>
      <label className="mt-6 flex cursor-pointer items-start gap-3.5 text-sm leading-relaxed text-fg">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-(--solid)" />
        <span>{t("auto.title")}<span className="block text-[13px] text-muted">{t("auto.short")}</span></span>
      </label>
      <div className="mt-7 flex flex-wrap gap-2">
        <button type="button" onClick={() => { actions.startScan(user, "", [], auto); onStart(); }} className="btn btn-solid h-11 px-6">{t("quick.start")}</button>
        <button type="button" onClick={onForm} className="btn btn-ghost h-11">{t("quick.withCv")}</button>
      </div>
      <p className="mt-5 text-[13px] text-muted">{t("prv.signup")} <Link to="/gizlilik" className="text-soft underline underline-offset-2 hover:text-fg">{t("info.privacy")}</Link></p>
    </section>
  );
}

/** İlk taramadan hemen sonra: ne kanıtlandı ve hangi ilanlar uyuyor. */
export function FirstMatches() {
  const { t, lang } = useT();
  const db = useDb();
  const { jobs, loading } = useAllJobs();
  const me = findCandidate(db, ME)!;
  const best = jobs
    .filter((j) => !j.closed)
    .flatMap((job) => {
      const score = jobScore(me, job);
      return score === null ? [] : [{ job, score }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return (
    <section className="glass rise mt-8 rounded-[30px] p-6 sm:p-8">
      <h2 className="text-lg font-semibold text-fg">{t("quick.doneTitle", { n: skillsWith(me, "verified").length })}</h2>
      <p className="mt-1 text-[13px] text-muted">{t(best.length ? "quick.doneHint" : loading ? "job.loading" : "quick.doneNone")}</p>
      {best.length > 0 && (
        <ul className="mt-5 divide-y divide-tint/10">
          {best.map(({ job, score }) => (
            <li key={job.id}>
              <Link to={`/ilanlar/${job.id}`} className="group flex items-center justify-between gap-5 py-3.5">
                <span className="min-w-0">
                  <span className="block truncate text-[15px] text-fg underline-offset-4 group-hover:underline">{job.title}</span>
                  <span className="block truncate text-[13px] text-muted">{[job.company, job.location, job.workMode].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-2xl font-light text-fg tabular-nums">{fmtPct(score, lang)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link to="/ilanlar" className="btn btn-solid mt-5">{t("quick.allJobs")}</Link>
    </section>
  );
}
