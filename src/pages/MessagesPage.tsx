import { ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Thread from "../components/process/Thread";
import PageHead, { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtAgo } from "../lib/dates";
import { useT } from "../lib/prefs";
import { useRole } from "../lib/session";
import { findCandidate, isCompanyJob, useDb } from "../lib/store";

export default function MessagesPage() {
  const { t, lang } = useT();
  const db = useDb();
  const role = useRole()!;
  const [params] = useSearchParams();
  const company = role === "company";

  const threads = db.applications
    .flatMap((app) => {
      const job = db.jobs.find((j) => j.id === app.jobId);
      const candidate = findCandidate(db, app.candidateId);
      if (!job || !candidate || (company ? !isCompanyJob(job) : app.candidateId !== ME)) return [];
      const messages = db.messages.filter((m) => m.appId === app.id);
      const last = messages.at(-1);
      return [{ app, job, last, name: company ? candidate.name : job.company, unread: messages.filter((m) => m.from !== role && !m.read).length, at: last?.at ?? 0 }];
    })
    .sort((a, b) => b.at - a.at || b.app.createdAt - a.app.createdAt);
  // Hiç yazışma yokken de başvuru seçilip ilk mesaj yazılabilir.
  const picked = threads.find((x) => x.app.id === params.get("app"));
  const open = picked ?? threads[0];

  return (
    <>
      <PageHead title={t("msg.title")} />
      {threads.length === 0 ? (
        <div className="mt-8">
          <Empty title={t("msg.empty")} hint={t("msg.emptyHint")}>
            {!company && <Link to="/ilanlar" className="btn btn-solid">{t("app.browse")}</Link>}
          </Empty>
        </div>
      ) : (
        <div className="glass mt-8 grid overflow-hidden rounded-[30px] lg:h-[calc(100vh-190px)] lg:min-h-[480px] lg:grid-cols-[320px_1fr]">
          <ul aria-label={t("msg.list")} className={`scroll-thin overflow-y-auto p-3 lg:border-r lg:border-tint/10 ${picked ? "hidden lg:block" : ""}`}>
            {threads.map(({ app, job, last, name, unread }) => {
              const active = open?.app.id === app.id;
              return (
                <li key={app.id}>
                  <Link
                    to={`/mesajlar?app=${app.id}`}
                    aria-current={active ? "true" : undefined}
                    className={`block rounded-[20px] px-4 py-3.5 transition hover:bg-tint/[0.05] ${active ? "lg:bg-tint/[0.1]" : ""}`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className={`truncate text-sm text-fg ${unread ? "font-semibold" : "font-medium"}`}>{name}</span>
                      {last && <span className="shrink-0 text-xs text-muted">{fmtAgo(last.at, lang)}</span>}
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-3 text-[13px] text-muted">
                      <span className="truncate">{last?.text ?? job.title}</span>
                      {unread > 0 && (
                        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-(--solid) px-1.5 text-[11px] font-semibold text-(--on-solid)">
                          {unread}
                          <span className="sr-only"> {t("msg.unread")}</span>
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {open && (
            <section aria-label={open.name} className={`h-[calc(100dvh-290px)] min-h-0 flex-col p-5 sm:p-7 lg:h-auto ${picked ? "flex" : "hidden lg:flex"}`}>
              <div className="mb-4 flex items-center gap-3">
                <Link to="/mesajlar" aria-label={t("common.back")} className="btn btn-ghost btn-icon lg:!hidden"><ArrowLeft className="h-4 w-4" /></Link>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-fg">
                    <Link to={company ? `/adaylar/${open.app.candidateId}?job=${open.job.id}` : `/ilanlar/${open.job.id}`}>{open.name}</Link>
                  </h2>
                  <p className="truncate text-[13px] text-muted">{open.job.title}</p>
                </div>
              </div>
              <hr className="hairline mb-3" />
              <div className="min-h-0 flex-1"><Thread key={open.app.id} app={open.app} role={role} /></div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
