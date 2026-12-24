import { useState } from "react";
import { Link } from "react-router-dom";
import { fmtPct, fmtSlot } from "../../lib/dates";
import { postpone, postponed, stepsFor } from "../../lib/nextStep";
import { useT } from "../../lib/prefs";
import { useDb } from "../../lib/store";
import type { Job } from "../../types";

/** Geliştiriciye tek bir öneri gösterir; "Sonra" deyince sıradaki gelir. */
export default function NextStepCard({ jobs }: { jobs: Job[] }) {
  const { t, lang } = useT();
  const db = useDb();
  const [later, setLater] = useState(() => postponed());
  if (db.tour) return null;
  const step = stepsFor(db, jobs).find((s) => s.must || !later[s.id]);
  if (!step) return null;
  const { score, ...rest } = step.params ?? {};
  return (
    <section aria-label={t("next.title")} className="glass mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[26px] py-5 pl-6 pr-5">
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-[13px] text-muted">{t("next.title")}</h2>
        <p className="mt-1 text-[15px] leading-relaxed text-fg">
          {t(step.text, { ...rest, ...(score !== undefined && { score: fmtPct(score, lang) }), ...(step.slot && { slot: fmtSlot(step.slot, lang) }) })}
        </p>
      </div>
      <div className="flex gap-2">
        {!step.must && <button type="button" onClick={() => setLater(postpone(step.id))} className="btn btn-ghost">{t("next.later")}</button>}
        <Link to={step.to} className="btn btn-solid">{t(step.cta)}</Link>
      </div>
    </section>
  );
}
