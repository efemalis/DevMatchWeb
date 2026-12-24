import { ArrowUpRight } from "lucide-react";
import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { ME } from "../../data/candidates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { Job } from "../../types";
import { ConfettiActionButton } from "../TransitionsUI";

export default function ApplyButton({ job, canvasRef }: { job: Job; canvasRef: RefObject<HTMLCanvasElement | null> }) {
  const { t } = useT();
  const db = useDb();
  const jobId = job.id;
  const applied = db.applications.some((a) => a.candidateId === ME && a.jobId === jobId);
  if (job.url) {
    return (
      <a href={job.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="btn btn-ghost">
        {t("job.apply")}
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
        <span className="sr-only">{t("job.applyOutside", { company: job.company })}</span>
      </a>
    );
  }
  if (!applied && job.closed) return <span className="text-sm text-muted">{t("job.closed")}</span>;
  if (!db.scan?.done) {
    return (
      <Link to="/kanitlarim" onClick={(e) => e.stopPropagation()} className="btn btn-ghost">
        {t("job.scanToApply")}
      </Link>
    );
  }
  return (
    <ConfettiActionButton
      idleLabel={t("job.apply")}
      loadingLabel={t("job.applying")}
      doneLabel={t("job.applied")}
      initialDone={applied}
      onSuccess={() => actions.apply(jobId)}
      stageCanvasRef={canvasRef}
    />
  );
}
