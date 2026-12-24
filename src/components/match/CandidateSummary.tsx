import type { ReactNode } from "react";
import { useT } from "../../lib/prefs";
import { summaryOf } from "../../lib/summary";
import type { Candidate, Job } from "../../types";

/** Sayfayı okumadan karar vermeye yetecek üç satır. */
export default function CandidateSummary({ candidate, job, onAsk }: { candidate: Candidate; job: Job; onAsk?: () => void }) {
  const { t, lang } = useT();
  const s = summaryOf(candidate, job, lang);
  const row = (label: string, main: ReactNode, note?: string) => (
    <div className="grid gap-x-6 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[130px_1fr]">
      <dt className="text-[13px] leading-6 text-muted">{label}</dt>
      <dd className="text-[15px] leading-6 text-fg">
        {main}
        {note && <span className="block text-[13px] text-muted">{note}</span>}
      </dd>
    </div>
  );
  return (
    <section aria-label={t("sum.title")} className="glass mt-5 rounded-[30px] p-6 sm:p-8">
      <dl className="divide-y divide-tint/10">
        {row(t("sum.strong"), s.strong.join(", ") || t("sum.noStrong"), job.stack.length ? t("sum.wanted", { n: s.wanted, total: job.stack.length }) : undefined)}
        {row(t("sum.gaps"), s.missing.join(", ") || t(s.partial.length ? "sum.noMissing" : "sum.noGaps"), s.partial.length ? t("sum.partial", { skills: s.partial.join(", ") }) : undefined)}
        {row(t("sum.ask"), s.ask ? s.ask.text : t("q.none"), s.ask?.claimId && t("sum.about", { claim: s.ask.claim }))}
      </dl>
      {onAsk && s.ask && <button type="button" onClick={onAsk} className="btn btn-ghost mt-5">{t("sum.all")}</button>}
    </section>
  );
}
