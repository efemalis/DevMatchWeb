import { Check, MessageCircle } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fireStageConfetti } from "../components/TransitionsUI";
import PageHead, { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtAgo, fmtSlot } from "../lib/dates";
import { useT } from "../lib/prefs";
import { actions, busySlots, useDb } from "../lib/store";
import type { Application, Job, Stage } from "../types";

const STAGES: Stage[] = ["applied", "reviewing", "interview", "offer"];

export default function ApplicationsPage() {
  const { t } = useT();
  const db = useDb();
  const mine = db.applications.flatMap((app) => {
    const job = db.jobs.find((j) => j.id === app.jobId);
    return app.candidateId === ME && job ? [{ app, job }] : [];
  });

  return (
    <>
      <PageHead title={t("app.title")} subtitle={t("cand.count", { n: mine.length })} />
      <div className="mt-8 space-y-5">
        {mine.length === 0 && (
          <Empty title={t("app.empty")} hint={t("app.emptyHint")}>
            <Link to="/ilanlar" className="btn btn-solid">{t("app.browse")}</Link>
          </Empty>
        )}
        {mine.map(({ app, job }) => <Row key={app.id} app={app} job={job} />)}
      </div>
    </>
  );
}

function Row({ app, job }: { app: Application; job: Job }) {
  const { t, lang } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const at = STAGES.indexOf(app.stage);
  return (
    <article className="glass rise overflow-hidden rounded-[30px] p-6 sm:p-8">
      <canvas ref={canvasRef} className="t-confetti-canvas" aria-hidden="true" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-[21px] font-semibold tracking-tight text-fg"><Link to={`/ilanlar/${job.id}`}>{job.title}</Link></h2>
        <p className="text-[13px] text-muted">{job.company} · {fmtAgo(app.createdAt, lang)}</p>
      </div>
      <ol className="mt-7 grid grid-cols-4 gap-1.5">
        {STAGES.map((s, i) => (
          <li key={s} aria-current={i === at ? "step" : undefined} className={`text-[13px] ${i === at ? "font-medium text-fg" : i < at ? "text-soft" : "text-faint"}`}>
            <span className={`mb-3 block h-[3px] rounded-full ${i < at ? "bg-tint/50" : i === at ? "bg-fg shadow-[0_0_18px_3px_var(--glow)]" : "bg-tint/15"}`} />
            {t(`stage.${s}`)}
          </li>
        ))}
      </ol>
      {app.stage === "offer" && <p className="mt-7 text-sm text-soft">{t("app.offer")}</p>}
      {app.stage === "interview" && app.interview && (
        <SlotPicker
          key={app.interview.slots.join()}
          app={app}
          onConfirmed={() => canvasRef.current && fireStageConfetti(canvasRef.current, null)}
        />
      )}
      <Link to={`/mesajlar?app=${app.id}`} className="mt-7 flex w-fit items-center gap-2 text-sm text-muted transition hover:text-fg">
        <MessageCircle className="h-4 w-4" />
        {t("msg.write")}
      </Link>
    </article>
  );
}

function SlotPicker({ app, onConfirmed }: { app: Application; onConfirmed: () => void }) {
  const { t, lang } = useT();
  const db = useDb();
  const [picked, setPicked] = useState<number | null>(null);
  const [taken, setTaken] = useState(false);
  const [saving, setSaving] = useState(false);
  const { status, slots, note, chosen } = app.interview!;
  const busy = busySlots(db, app.id);

  if (status === "confirmed") {
    return (
      <div className="mt-7 flex flex-wrap items-center gap-3 text-sm text-fg">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-(--solid) text-(--on-solid)"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
        {t("inv.confirmed", { slot: fmtSlot(chosen!, lang) })}
        {note && <span className="w-full text-[13px] text-muted">{note}</span>}
      </div>
    );
  }
  if (status === "declined") return <p className="mt-7 text-sm text-soft">{t("app.askedNew")}</p>;

  return (
    <div className="mt-7">
      <p className="text-sm text-fg">{t("app.pick")}</p>
      {note && <p className="mt-1 text-[13px] text-muted">{note}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {slots.map((slot) => {
          const blocked = busy.has(slot) ? t("inv.busy") : slot < Date.now() ? t("app.expired") : null;
          return (
            <button key={slot} type="button" disabled={Boolean(blocked)} aria-pressed={picked === slot} onClick={() => setPicked(slot)} className={`btn tabular-nums ${picked === slot ? "btn-solid" : "btn-ghost"}`}>
              {fmtSlot(slot, lang)}{blocked && ` (${blocked})`}
            </button>
          );
        })}
      </div>
      {taken && <p role="alert" className="mt-3 text-[13px] text-(--danger)">{t("app.taken")}</p>}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={picked === null || saving}
          onClick={async () => {
            if (picked === null) return;
            setSaving(true);
            const ok = await actions.chooseSlot(app.id, picked);
            setSaving(false);
            if (ok) onConfirmed();
            else {
              setTaken(true);
              setPicked(null);
            }
          }}
          className="btn btn-solid"
        >
          {t("app.confirm")}
        </button>
        <button type="button" onClick={() => actions.declineSlots(app.id)} className="btn btn-ghost">{t("app.none")}</button>
      </div>
    </div>
  );
}
