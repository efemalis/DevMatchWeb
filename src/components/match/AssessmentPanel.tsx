import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { fmtSlot } from "../../lib/dates";
import { isScanned, matchCriteria } from "../../lib/match";
import { useT } from "../../lib/prefs";
import { actions, canAssess, useDb } from "../../lib/store";
import type { Application, Candidate, EvidenceStatus, Job } from "../../types";
import { StatusMark } from "../evidence/Status";
import { Empty } from "../ui/PageHead";

const LEVELS = [1, 2, 3, 4] as const;

/** Kod ile mülakatın ayrıldığı yer; aynı yöndeyse boş. */
function gap(status: EvidenceStatus, rating?: number) {
  if (status === "verified" && rating === 1) return "asm.gapWeak";
  if (status === "missing" && rating && rating >= 3) return "asm.gapStrong";
  return null;
}

export default function AssessmentPanel({ app, job, candidate }: { app: Application; job: Job; candidate: Candidate }) {
  const { t, lang } = useT();
  const saved = useDb().assessments?.find((a) => a.appId === app.id);
  const [ratings, setRatings] = useState<Record<string, number>>(saved?.ratings ?? {});
  const [note, setNote] = useState(saved?.note ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const scanned = isScanned(candidate);

  if (!saved && !canAssess(app)) {
    const chosen = app.interview?.status === "confirmed" ? app.interview.chosen : undefined;
    return <Empty title={t("asm.early")} hint={chosen ? t("asm.earlyAt", { when: fmtSlot(chosen, lang) }) : t("asm.earlyHint")} />;
  }

  const rows = matchCriteria(candidate, job.stack);
  const filled = Object.keys(ratings).length > 0 || note.trim() !== "";
  const edit = (fn: () => void) => {
    fn();
    setState("idle");
  };
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setState("saving");
        setState((await actions.assess(app.id, ratings, note.trim())) ? "saved" : "failed");
      }}
      className="glass rounded-[30px] p-6 sm:p-8"
    >
      <h2 className="text-lg font-semibold text-fg">{t("asm.title")}</h2>
      <p className="mt-1.5 flex items-start gap-2 text-[13px] leading-5 text-muted">
        <LockKeyhole aria-hidden="true" className="mt-[3px] h-3.5 w-3.5 shrink-0" />
        {t("asm.hint")}
      </p>
      <ul className="mt-6">
        {rows.map(({ skill, status }, i) => {
          const differs = scanned && gap(status, ratings[skill]);
          return (
            <li key={skill}>
              {i > 0 && <hr className="hairline" />}
              <div className="grid items-center gap-x-8 gap-y-3 py-4 md:grid-cols-[minmax(0,5fr)_7fr]">
                <div>
                  <p className="text-[15px] font-medium text-fg">{skill}</p>
                  <p className="mt-1 flex items-center gap-2 text-[13px] text-soft">
                    {scanned && <StatusMark status={status} />}
                    {t("asm.inCode", { status: t(scanned ? `ev.${status}` : "cand.unscanned") })}
                  </p>
                </div>
                <div>
                  <div role="radiogroup" aria-label={t("asm.rate", { skill })} className="grid grid-cols-4 gap-1.5">
                    {LEVELS.map((n) => (
                      <label key={n} className="cursor-pointer rounded-2xl bg-tint/[0.05] px-1 py-2.5 text-center text-[13px] text-soft transition hover:bg-tint/[0.11] has-checked:bg-(--solid) has-checked:font-medium has-checked:text-(--on-solid) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-fg">
                        <input type="radio" name={`${app.id}-${skill}`} checked={ratings[skill] === n} onChange={() => edit(() => setRatings({ ...ratings, [skill]: n }))} className="sr-only" />
                        {t(`asm.l${n}`)}
                      </label>
                    ))}
                  </div>
                  <div className="mt-2 flex min-h-5 flex-wrap justify-between gap-x-4 text-[13px] text-muted">
                    <span>{differs ? t(differs) : !ratings[skill] && t("asm.notAsked")}</span>
                    {ratings[skill] && (
                      <button type="button" onClick={() => edit(() => setRatings(Object.fromEntries(Object.entries(ratings).filter(([k]) => k !== skill))))} className="cursor-pointer transition hover:text-fg">
                        {t("common.clear")}
                        <span className="sr-only">: {skill}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <label className="mt-4 block">
        <span className="mb-2 block text-[13px] text-muted">{t("asm.note")}</span>
        <textarea rows={4} maxLength={2000} value={note} onChange={(e) => edit(() => setNote(e.target.value))} className="field block" />
      </label>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="submit" disabled={!filled || state === "saving"} className="btn btn-solid">{t(state === "saving" ? "jf.saving" : "jf.save")}</button>
        <p role="status" className="text-[13px] text-soft">{state === "saved" ? t("jf.saved") : state === "idle" && saved ? t("asm.savedAt", { when: fmtSlot(saved.at, lang) }) : ""}</p>
        {state === "failed" && <p role="alert" className="text-[13px] text-(--danger)">{t("acc.saveFailed")}</p>}
      </div>
    </form>
  );
}
