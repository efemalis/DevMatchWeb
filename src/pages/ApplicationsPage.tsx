import { ArrowUpRight, Check, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import DirectInvites from "../components/process/DirectInvites";
import SlotPicker from "../components/process/SlotPicker";
import { fireStageConfetti } from "../components/TransitionsUI";
import ConfirmButton from "../components/ui/ConfirmButton";
import PageHead, { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtAgo, fmtSlot } from "../lib/dates";
import { useExternalJobs } from "../lib/externalJobs";
import { useT } from "../lib/prefs";
import { actions, busySlots, useDb } from "../lib/store";
import type { Application, Job, OutsideApplication, OutsideStage, Stage } from "../types";

const STAGES: Stage[] = ["applied", "reviewing", "interview", "offer"];

export default function ApplicationsPage() {
  const { t } = useT();
  const db = useDb();
  const outside = db.outside ?? [];
  const mine = db.applications.flatMap((app) => {
    const job = db.jobs.find((j) => j.id === app.jobId);
    return app.candidateId === ME && job ? [{ app, job }] : [];
  });

  return (
    <>
      <PageHead title={t("app.title")} subtitle={t("cand.count", { n: mine.length + outside.length })} />
      <div className="mt-8 space-y-5">
        <DirectInvites role="candidate" />
        {mine.length + outside.length === 0 && (
          <Empty title={t("app.empty")} hint={t("app.emptyHint")}>
            <Link to="/ilanlar" className="btn btn-solid">{t("app.browse")}</Link>
          </Empty>
        )}
        {mine.map(({ app, job }) => <Row key={app.id} app={app} job={job} />)}
        {outside.length > 0 && <OutsideList list={outside} />}
      </div>
    </>
  );
}

const OUTSIDE_STAGES: OutsideStage[] = ["applied", "interview", "offer", "rejected"];

/** Şirketlerin kendi sayfalarında yapılan başvurular; gelişmeleri site bilemez, geliştirici işler. */
function OutsideList({ list }: { list: OutsideApplication[] }) {
  const { t, lang } = useT();
  const { hash } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const { jobs } = useExternalJobs();

  useEffect(() => {
    if (hash === "#takip") ref.current?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <section ref={ref} id="takip" className="glass scroll-mt-6 rounded-[30px] p-6 sm:p-8">
      <h2 className="text-lg font-semibold text-fg">{t("out.title")}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t("out.hint")}</p>
      <ul className="mt-3">
        {list.map((o) => {
          const open = jobs.some((j) => j.id === o.jobId);
          return (
            <li key={o.jobId}>
              <hr className="hairline" />
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-6">
                <div className="min-w-0">
                  <h3 className={`text-[17px] font-semibold tracking-tight ${o.stage === "rejected" ? "text-soft" : "text-fg"}`}>
                    {open ? <Link to={`/ilanlar/${o.jobId}`}>{o.title}</Link> : o.title}
                  </h3>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {o.company} · {fmtAgo(o.createdAt, lang)}
                    {jobs.length > 0 && !open && ` · ${t("out.gone")}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                  <select
                    value={o.stage}
                    onChange={(e) => actions.trackOutside({ id: o.jobId, title: o.title, company: o.company, url: o.url }, e.target.value as OutsideStage)}
                    aria-label={t("out.stageOf", { job: o.title })}
                    className="select !h-10 !px-4 !text-sm"
                  >
                    {OUTSIDE_STAGES.map((s) => <option key={s} value={s}>{t(`out.${s}`)}</option>)}
                  </select>
                  <a href={o.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-muted transition hover:text-fg">
                    {t("out.page")}
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </a>
                  <ConfirmButton onConfirm={() => actions.forgetOutside(o.jobId)} className="cursor-pointer text-sm text-muted transition hover:text-fg">{t("out.remove")}</ConfirmButton>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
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
      {app.stage === "rejected" && <p className="mt-7 text-sm text-soft">{t("app.rejected")}</p>}
      {app.stage === "offer" && <p className="mt-7 text-sm text-soft">{t("app.offer")}</p>}
      {app.stage === "interview" && app.interview && (
        <InterviewPanel
          app={app}
          onConfirmed={() => canvasRef.current && fireStageConfetti(canvasRef.current, null)}
        />
      )}
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link to={`/mesajlar?app=${app.id}`} className="flex items-center gap-2 text-sm text-muted transition hover:text-fg">
          <MessageCircle className="h-4 w-4" />
          {t("msg.write")}
        </Link>
        {app.stage !== "rejected" && (
          <ConfirmButton onConfirm={() => actions.withdraw(app.id)} className="cursor-pointer text-sm text-muted transition hover:text-fg">{t("app.withdraw")}</ConfirmButton>
        )}
      </div>
    </article>
  );
}

function InterviewPanel({ app, onConfirmed }: { app: Application; onConfirmed: () => void }) {
  const { t, lang } = useT();
  const db = useDb();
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
      <SlotPicker
        key={slots.join()}
        options={slots.map((slot) => ({ key: String(slot), label: fmtSlot(slot, lang), busy: busy.has(slot), past: slot < Date.now() }))}
        onPick={async (key) => {
          const ok = await actions.chooseSlot(app.id, Number(key));
          if (ok) onConfirmed();
          return ok;
        }}
        onNone={() => actions.declineSlots(app.id)}
      />
    </div>
  );
}
