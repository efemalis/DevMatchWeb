import { Copy } from "lucide-react";
import { useState } from "react";
import { useT } from "../../lib/prefs";
import { questionsFor } from "../../lib/questions";
import type { Candidate, Job } from "../../types";
import { StatusMark } from "../evidence/Status";

export default function QuestionList({ candidate, job, onClaim }: { candidate: Candidate; job: Job; onClaim: (id: string) => void }) {
  const { t, lang } = useT();
  const [state, setState] = useState<"q.copy" | "rep.copied" | "rep.copyFail">("q.copy");
  const list = questionsFor(candidate, job, lang);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText([`${candidate.name} · ${job.title}`, ...list.map((q, i) => `${i + 1}. ${q.text}\n   (${q.claim})`)].join("\n\n"));
      setState("rep.copied");
    } catch {
      setState("rep.copyFail");
    }
    window.setTimeout(() => setState("q.copy"), 2000);
  };

  return (
    <div className="glass rounded-[30px] p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-fg">{t("q.title")}</h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">{t("q.hint")}</p>
        </div>
        {list.length > 0 && (
          <button type="button" onClick={copy} aria-live="polite" className="btn btn-ghost">
            <Copy className="h-4 w-4" />
            {t(state)}
          </button>
        )}
      </div>
      {list.length === 0 && <p className="mt-6 text-sm text-soft">{t("q.none")}</p>}
      <ol className="mt-6">
        {list.map((q, i) => (
          <li key={q.id}>
            <hr className="hairline" />
            <div className="grid gap-x-6 gap-y-3 py-7 sm:grid-cols-[56px_1fr] lg:grid-cols-[56px_1fr_260px] lg:gap-x-8">
              <span aria-hidden="true" className="metal text-[40px] font-light leading-none tracking-[-0.04em] tabular-nums sm:row-span-2 lg:row-span-1">{i + 1}</span>
              <p className="max-w-2xl text-[17px] leading-relaxed text-fg">{q.text}</p>
              <div className="flex items-start gap-3 text-[13px] leading-5 text-muted sm:col-start-2 lg:col-start-3 lg:pt-1">
                <StatusMark status={q.status} />
                <span className="min-w-0">
                  {q.claimId ? (
                    <button type="button" onClick={() => onClaim(q.claimId!)} className="cursor-pointer text-left text-soft underline decoration-tint/30 underline-offset-4 hover:text-fg">{q.claim}</button>
                  ) : (
                    <span className="text-soft">{q.claim}</span>
                  )}
                  <span className="mt-0.5 block">
                    {t(q.claimId ? `ev.${q.status}` : "q.notInCv")}
                    {q.inJob && ` · ${t("q.inJob")}`}
                  </span>
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
