import { Copy } from "lucide-react";
import { useState } from "react";
import { useT } from "../../lib/prefs";
import { questionsFor } from "../../lib/questions";
import type { Candidate, Job } from "../../types";
import { StatusMark } from "../evidence/Status";
import { Section } from "../ui/PageHead";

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
        <Section title={t("q.title")}><p className="-mt-2 max-w-xl text-[13px] leading-relaxed text-muted">{t("q.hint")}</p></Section>
        {list.length > 0 && (
          <button type="button" onClick={copy} aria-live="polite" className="btn btn-ghost">
            <Copy className="h-4 w-4" />
            {t(state)}
          </button>
        )}
      </div>
      {list.length === 0 && <p className="mt-6 text-sm text-soft">{t("q.none")}</p>}
      <ol className="mt-4">
        {list.map((q) => (
          <li key={q.id}>
            <hr className="hairline" />
            <div className="py-6">
              <p className="max-w-3xl text-[17px] leading-relaxed text-fg">{q.text}</p>
              <div className="mt-3 flex items-start gap-3 text-[13px] leading-5 text-muted">
                <StatusMark status={q.status} />
                <span className="min-w-0">
                  {q.claimId ? (
                    <button type="button" onClick={() => onClaim(q.claimId!)} className="cursor-pointer text-left text-soft underline decoration-tint/30 underline-offset-4 hover:text-fg">{q.claim}</button>
                  ) : (
                    <span className="text-soft">{q.claim}</span>
                  )}
                  {" · "}
                  {t(q.claimId ? `ev.${q.status}` : "q.notInCv")}
                  {q.inJob && ` · ${t("q.inJob")}`}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
