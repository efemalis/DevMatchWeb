import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { ME } from "../../data/candidates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import { ConfettiActionButton } from "../TransitionsUI";

export default function ApplyButton({ jobId, canvasRef }: { jobId: string; canvasRef: RefObject<HTMLCanvasElement | null> }) {
  const { t } = useT();
  const db = useDb();
  const applied = db.applications.some((a) => a.candidateId === ME && a.jobId === jobId);
  if (!applied && db.jobs.find((j) => j.id === jobId)?.closed) return <span className="text-sm text-muted">{t("job.closed")}</span>;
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
