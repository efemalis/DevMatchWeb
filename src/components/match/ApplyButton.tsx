import { ArrowUpRight, Check } from "lucide-react";
import { useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import { ME } from "../../data/candidates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { Job } from "../../types";
import { ConfettiActionButton } from "../TransitionsUI";

/** `track` dış ilanda "Başvurdum" düğmesini baştan gösterir; yoksa şirketin sayfası açılınca belirir. */
export default function ApplyButton({ job, canvasRef, track = false }: { job: Job; canvasRef: RefObject<HTMLCanvasElement | null>; track?: boolean }) {
  const { t } = useT();
  const db = useDb();
  const jobId = job.id;
  const [opened, setOpened] = useState(track);
  const applied = db.applications.some((a) => a.candidateId === ME && a.jobId === jobId);
  if (job.url) {
    if (db.outside?.some((o) => o.jobId === jobId)) {
      return (
        <Link to="/basvurular#takip" onClick={(e) => e.stopPropagation()} className="btn btn-ghost">
          <Check aria-hidden="true" className="h-4 w-4" />
          {t("job.applied")}
        </Link>
      );
    }
    return (
      <span className="flex flex-wrap gap-2">
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            setOpened(true);
          }}
          className={`btn ${track ? "btn-solid" : "btn-ghost"}`}
        >
          {t("job.apply")}
          <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          <span className="sr-only">{t("job.applyOutside", { company: job.company })}</span>
        </a>
        {opened && (
          <button type="button" onClick={() => actions.trackOutside(job)} aria-label={t("out.markLabel", { job: job.title })} className="btn btn-ghost">
            {t("out.mark")}
          </button>
        )}
      </span>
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
  if (!applied && db.profile?.verified === false) {
    return (
      <Link to="/kanitlarim#dogrula" onClick={(e) => e.stopPropagation()} className="btn btn-ghost">
        {t("own.toApply")}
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
