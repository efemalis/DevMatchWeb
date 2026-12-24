import { useState } from "react";
import { Link } from "react-router-dom";
import { useStatusText } from "../components/process/ApplicationStatus";
import FirstJob from "../components/match/FirstJob";
import RejectDialog from "../components/process/RejectDialog";
import InviteDialog from "../components/process/InviteDialog";
import { MobileJobSelect, useJobFilter } from "../components/shell/Navigation";
import PageHead from "../components/ui/PageHead";
import { fmtPct } from "../lib/dates";
import { scoreOf } from "../lib/match";
import { useT } from "../lib/prefs";
import { actions, canInvite, findCandidate, useDb } from "../lib/store";
import type { Stage } from "../types";

const STAGES: Stage[] = ["applied", "reviewing", "interview", "offer"];

export default function BoardPage() {
  const { t, lang } = useT();
  const db = useDb();
  const statusOf = useStatusText();
  const { job, companyJobs } = useJobFilter();
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [inviteId, setInviteId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);

  const cards = db.applications.flatMap((app) => {
    const appJob = companyJobs.find((j) => j.id === app.jobId);
    const candidate = findCandidate(db, app.candidateId);
    if (!appJob || !candidate || (job && appJob.id !== job.id)) return [];
    return [{ app, job: appJob, candidate, score: scoreOf(candidate, appJob) }];
  });

  /** Mülakat sütunu saat önerisi ister; davet gönderilmezse aday yerinde kalır. */
  const move = (id: string, stage: Stage) => {
    if (db.applications.find((a) => a.id === id)?.stage === stage) return;
    if (stage === "interview") setInviteId(id);
    else if (stage === "rejected") setRejectId(id);
    else actions.moveStage(id, stage);
  };
  const invited = db.applications.find((a) => a.id === inviteId);
  const refused = db.applications.find((a) => a.id === rejectId);
  const turnedDown = cards.filter((c) => c.app.stage === "rejected");

  if (companyJobs.length === 0) {
    return (
      <>
        <PageHead title={t("board.title")} />
        <FirstJob />
      </>
    );
  }

  return (
    <>
      <PageHead title={t("board.title")} subtitle={`${job?.title ?? t("nav.allJobs")} · ${t("board.hint")}`} />
      <MobileJobSelect />

      <div role="region" aria-label={t("board.title")} tabIndex={0} className="scroll-thin -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
        {STAGES.map((stage) => {
          const list = cards.filter((c) => c.app.stage === stage).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
          return (
            <section
              key={stage}
              aria-label={t(`stage.${stage}`)}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(stage);
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData("text/plain");
                if (id) move(id, stage);
              }}
              className={`glass flex min-h-[420px] w-[78vw] max-w-[320px] shrink-0 snap-center flex-col rounded-[28px] p-3 transition-shadow lg:w-auto lg:max-w-none ${
                over === stage && dragId ? "!shadow-[inset_0_0_70px_rgb(var(--tint)/0.16)]" : ""
              }`}
            >
              <h2 className="flex items-baseline justify-between px-3 pb-4 pt-3 text-[15px] font-semibold text-fg">
                {t(`stage.${stage}`)}
                <span className="text-[13px] font-normal text-muted tabular-nums">{list.length}</span>
              </h2>
              <ul className="flex flex-1 flex-col gap-2.5">
                {list.map(({ app, job: appJob, candidate, score }) => (
                  <li
                    key={app.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", app.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(app.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOver(null);
                    }}
                    className={`cursor-grab rounded-[20px] bg-tint/[0.07] p-4 transition hover:bg-tint/[0.12] active:cursor-grabbing ${dragId === app.id ? "opacity-40" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Link draggable={false} to={`/adaylar/${candidate.id}?job=${appJob.id}`} className="min-w-0 text-[15px] font-medium leading-snug text-fg hover:underline">
                        {candidate.name}
                      </Link>
                      <span className={`shrink-0 font-light tabular-nums ${score === null ? "text-[13px] leading-[21px] text-muted" : "text-[15px] text-fg"}`}>{score === null ? t("cand.unscanned") : fmtPct(score, lang)}</span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{appJob.title}</p>
                    {app.interview && app.stage === "interview" && <p className="mt-2.5 text-[13px] leading-snug text-soft">{statusOf(app)}</p>}
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <select
                        value={app.stage}
                        onChange={(e) => move(app.id, e.target.value as Stage)}
                        aria-label={`${candidate.name}: ${t("stage.label")}`}
                        className="select"
                      >
                        {[...STAGES, "rejected" as const].map((s) => (
                          <option key={s} value={s}>{t(`stage.${s}`)}</option>
                        ))}
                      </select>
                      {app.stage === "interview" && canInvite(app) && (
                        <button type="button" onClick={() => setInviteId(app.id)} className="btn btn-ghost h-8 px-3">
                          {t(app.interview ? "inv.again" : "inv.title")}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
                {list.length === 0 && (
                  <li className="grid flex-1 place-items-center rounded-[20px] border border-dashed border-tint/15 text-[13px] text-faint">{t("board.empty")}</li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-muted">{t("board.cancelHint")}</p>
      {turnedDown.length > 0 && (
        <details className="glass mt-5 rounded-[28px]">
          <summary className="cursor-pointer px-6 py-5 text-[15px] font-semibold text-fg">
            {t("rej.list")} <span className="ml-1 text-[13px] font-normal text-muted tabular-nums">{turnedDown.length}</span>
          </summary>
          <ul className="px-6 pb-3">
            {turnedDown.map(({ app, job: appJob, candidate }) => (
              <li key={app.id}>
                <hr className="hairline" />
                <div className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <span className="min-w-0 text-sm">
                    <Link to={`/adaylar/${candidate.id}?job=${appJob.id}`} className="font-medium text-fg hover:underline">{candidate.name}</Link>
                    <span className="block text-[13px] text-muted">{appJob.title}</span>
                  </span>
                  <button type="button" onClick={() => actions.moveStage(app.id, "reviewing")} className="btn btn-ghost h-9">{t("rej.undo")}</button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
      {refused && <RejectDialog apps={[refused]} onClose={() => setRejectId(null)} />}
      {invited && <InviteDialog app={invited} onClose={() => setInviteId(null)} />}
    </>
  );
}
