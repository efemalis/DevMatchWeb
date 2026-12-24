import type { RefObject } from "react";
import { Link } from "react-router-dom";
import { ME } from "../../data/candidates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import { ConfettiActionButton } from "../TransitionsUI";

export default function ApplyButton({ jobId, canvasRef }: { jobId: string; canvasRef: RefObject<HTMLCanvasElement | null> }) {
  const { t } = useT();
  const db = useDb();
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
      initialDone={db.applications.some((a) => a.candidateId === ME && a.jobId === jobId)}
      onSuccess={() => actions.apply(jobId)}
      stageCanvasRef={canvasRef}
    />
  );
}
