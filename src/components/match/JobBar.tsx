import { Pencil, SlidersHorizontal } from "lucide-react";
import { useT } from "../../lib/prefs";
import { actions } from "../../lib/store";
import type { Job } from "../../types";
import { useShellOutlet } from "../shell/Shell";
import ConfirmButton from "../ui/ConfirmButton";

/** Seçili ilanın durumu ve işlemleri. */
export default function JobBar({ job, weightsOpen, onWeights }: { job: Job; weightsOpen: boolean; onWeights: () => void }) {
  const { t } = useT();
  const { openJobForm } = useShellOutlet();
  const facts = [job.location, job.workMode, job.seniority, job.salary].filter(Boolean).join("  ·  ");
  return (
    <section aria-label={job.title} className="glass mt-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[26px] px-6 py-5">
      <div className="min-w-0 flex-1 basis-72">
        <p className="flex items-center gap-2.5 text-sm font-medium text-fg">
          <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${job.closed ? "bg-tint/30" : "bg-(--tone-strong) shadow-[0_0_14px_2px_var(--tone-strong)]"}`} />
          {t(job.closed ? "job.closed" : "job.open")}
          <span className="min-w-0 truncate font-normal text-soft">{job.stack.join("  ·  ")}</span>
        </p>
        {facts && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{facts}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={weightsOpen} onClick={onWeights} className="btn btn-ghost h-9">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {t("cand.weights")}
        </button>
        <button type="button" onClick={() => openJobForm(job.id)} className="btn btn-ghost h-9">
          <Pencil className="h-3.5 w-3.5" />
          {t("job.edit")}
        </button>
        {job.closed ? (
          <button type="button" onClick={() => actions.setClosed(job.id, false)} className="btn btn-ghost h-9">{t("job.reopen")}</button>
        ) : (
          <ConfirmButton onConfirm={() => actions.setClosed(job.id, true)} className="btn btn-ghost h-9">{t("job.close")}</ConfirmButton>
        )}
      </div>
    </section>
  );
}
