import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import DirectInvites from "../components/process/DirectInvites";
import PageHead from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { addDays, fmtMonth, fmtSlot, fmtTime, fmtWeekday, startOfDay } from "../lib/dates";
import { downloadIcs } from "../lib/ics";
import { useT } from "../lib/prefs";
import { useRole } from "../lib/session";
import { canAssess, findCandidate, isCompanyJob, useDb } from "../lib/store";

interface Entry {
  id: string;
  at: number;
  confirmed: boolean;
  title: string;
  detail: string;
  to: string;
}

const monthStart = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
};

export default function CalendarPage() {
  const { t, lang } = useT();
  const db = useDb();
  const company = useRole() === "company";
  const [month, setMonth] = useState(() => monthStart(Date.now()));

  const direct = (db.invites ?? []).flatMap((v): Entry[] =>
    v.slots.flatMap((s) => (s.at && (!v.chosen || s.text === v.chosen) ? [{ id: v.id, at: s.at, confirmed: Boolean(v.chosen), title: v.name, detail: v.role, to: company ? "/takvim#davetler" : "/basvurular#davetler" }] : []))
  );
  const entries: Entry[] = db.applications
    .flatMap((app) => {
      const job = db.jobs.find((j) => j.id === app.jobId);
      const { interview } = app;
      if (!job || !interview || interview.status === "declined") return [];
      if (company ? !isCompanyJob(job) : app.candidateId !== ME) return [];
      const confirmed = interview.status === "confirmed";
      return (confirmed ? [interview.chosen!] : interview.slots).map((at) => ({
        id: app.id,
        at,
        confirmed,
        title: company ? (findCandidate(db, app.candidateId)?.name ?? "") : job.company,
        detail: job.title,
        to: company ? `/adaylar/${app.candidateId}?job=${job.id}` : "/basvurular",
      }));
    })
    .concat(direct)
    .sort((a, b) => a.at - b.at);

  const waiting = company
    ? db.applications
        .filter((a) => a.stage !== "rejected" && canAssess(a) && isCompanyJob(db.jobs.find((j) => j.id === a.jobId)) && !db.assessments?.some((x) => x.appId === a.id))
        .sort((a, b) => b.interview!.chosen! - a.interview!.chosen!)
    : [];

  const today = startOfDay(Date.now());
  const upcoming = entries.filter((e) => e.at >= Date.now());
  const offset = (new Date(month).getDay() + 6) % 7;
  const first = addDays(month, -offset);
  const daysInMonth = new Date(new Date(month).getFullYear(), new Date(month).getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, i) => addDays(first, i));
  const shift = (n: number) => {
    const d = new Date(month);
    setMonth(new Date(d.getFullYear(), d.getMonth() + n, 1).getTime());
  };

  return (
    <>
      <PageHead title={t("cal.title")} />
      <div className="mt-8 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <section className="glass rounded-[30px] p-4 sm:p-7">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-semibold capitalize text-fg">{fmtMonth(month, lang)}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMonth(monthStart(Date.now()))} className="btn btn-ghost h-9">{t("cal.today")}</button>
              <button type="button" onClick={() => shift(-1)} aria-label={t("cal.prev")} className="btn btn-ghost btn-icon"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => shift(1)} aria-label={t("cal.next")} className="btn btn-ghost btn-icon"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-7 text-center text-[13px] text-muted sm:text-left">
            {cells.slice(0, 7).map((d) => (
              <span key={d} className="px-2 pb-2">{fmtWeekday(d, lang)}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((day) => {
              const list = entries.filter((e) => startOfDay(e.at) === day);
              const inMonth = monthStart(day) === month;
              return (
                <div
                  key={day}
                  className={`min-h-14 min-w-0 rounded-2xl p-1.5 text-center sm:min-h-[104px] sm:p-2 sm:text-left ${inMonth ? "bg-tint/[0.045]" : "opacity-35"}`}
                >
                  <span className={`inline-grid h-6 min-w-6 place-items-center rounded-full px-1 text-[13px] tabular-nums ${day === today ? "bg-(--solid) font-semibold text-(--on-solid)" : "text-soft"}`}>
                    {new Date(day).getDate()}
                  </span>
                  <div className="mt-1 flex flex-wrap justify-center gap-1 sm:block sm:space-y-1">
                    {list.map((e) => (
                      <Link
                        key={e.id + e.at}
                        to={e.to}
                        title={`${fmtTime(e.at, lang)} ${e.title} · ${t(e.confirmed ? "cal.confirmed" : "cal.proposed")}`}
                        aria-label={`${fmtSlot(e.at, lang)}, ${e.title}, ${t(e.confirmed ? "cal.confirmed" : "cal.proposed")}`}
                        className={`block h-2.5 w-2.5 truncate rounded-full text-[11px] leading-5 sm:h-auto sm:w-auto sm:rounded-lg sm:px-1.5 ${
                          e.confirmed ? "bg-(--solid) text-(--on-solid)" : "border border-dashed border-tint/40 text-soft"
                        }`}
                      >
                        <span className="hidden sm:inline">{fmtTime(e.at, lang)} {e.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="glass rounded-[30px] p-6 sm:p-7">
          {waiting.length > 0 && (
            <>
              <h2 className="text-lg font-semibold text-fg">{t("asm.waiting")}</h2>
              <ul className="mt-2">
                {waiting.map((a) => (
                  <li key={a.id}>
                    <Link to={`/adaylar/${a.candidateId}?job=${a.jobId}&sekme=assessment`} className="block py-3">
                      <span className="block text-sm font-medium text-fg">{findCandidate(db, a.candidateId)?.name}</span>
                      <span className="mt-0.5 block text-[13px] text-soft">{fmtSlot(a.interview!.chosen!, lang)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <hr className="hairline my-5" />
            </>
          )}
          <h2 className="text-lg font-semibold text-fg">{t("cal.upcoming")}</h2>
          {upcoming.length === 0 && (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {t("cal.none")}. {t(company ? "cal.noneCompany" : "cal.noneDev")}
            </p>
          )}
          <ul className="mt-3">
            {upcoming.map((e, i) => (
              <li key={e.id + e.at}>
                {i > 0 && <hr className="hairline" />}
                <Link to={e.to} className="block py-4">
                  <span className="flex items-baseline justify-between gap-3 text-sm font-medium text-fg">
                    {fmtSlot(e.at, lang)}
                    <span className="text-[13px] font-normal text-muted">{t(e.confirmed ? "cal.confirmed" : "cal.proposed")}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] text-soft">{[e.title, e.detail].filter(Boolean).join(" · ")}</span>
                </Link>
                {e.confirmed && (
                  <button
                    type="button"
                    onClick={() => downloadIcs({ ...e, title: t("cal.event", { name: e.title }) })}
                    className="-mt-2 mb-4 flex cursor-pointer items-center gap-2 text-[13px] text-muted transition hover:text-fg"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    {t("cal.add")}
                    <span className="sr-only">: {e.title}, {fmtSlot(e.at, lang)}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
      {company && <div className="mt-5"><DirectInvites role="company" /></div>}
    </>
  );
}
