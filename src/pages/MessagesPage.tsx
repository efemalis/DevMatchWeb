import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useStatusText } from "../components/process/ApplicationStatus";
import Thread from "../components/process/Thread";
import Avatar from "../components/ui/Avatar";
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
  const statusOf = useStatusText();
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
  const groups = [
    { key: "active", list: threads.filter((x) => x.last) },
    { key: "new", list: threads.filter((x) => !x.last) },
  ].filter((g) => g.list.length > 0);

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
        <div className="glass mt-8 grid grid-cols-1 overflow-hidden rounded-[30px] lg:h-[calc(100vh-190px)] lg:min-h-[480px] lg:grid-cols-[340px_1fr]">
          <nav aria-label={t("msg.list")} className={`scroll-thin overflow-y-auto p-3 lg:border-r lg:border-tint/10 ${picked ? "hidden lg:block" : ""}`}>
            {groups.map(({ key, list }) => (
              <div key={key}>
                {key === "new" && <h2 className="px-3 pb-2 pt-5 text-[13px] text-muted first:pt-3">{t("msg.start")}</h2>}
                <ul>
                  {list.map(({ app, job, last, name, unread }) => {
                    const active = open?.app.id === app.id;
                    return (
                      <li key={app.id}>
                        <Link
                          to={`/mesajlar?app=${app.id}`}
                          aria-current={active ? "true" : undefined}
                          className={`flex items-center gap-3.5 rounded-[20px] px-3 py-3 transition hover:bg-tint/[0.05] ${active ? "lg:bg-tint/[0.1]" : ""}`}
                        >
                          <Avatar name={name} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-3">
                              <span className={`truncate text-sm text-fg ${unread ? "font-semibold" : "font-medium"}`}>{name}</span>
                              {last && <span className="shrink-0 text-xs text-muted">{fmtAgo(last.at, lang)}</span>}
                            </span>
                            <span className="mt-0.5 flex items-center justify-between gap-3 text-[13px] text-muted">
                              <span className={`truncate ${unread ? "text-soft" : ""}`}>
                                {last ? `${last.from === role ? `${t("msg.you")}: ` : ""}${last.text}` : job.title}
                              </span>
                              {unread > 0 && (
                                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-(--solid) px-1.5 text-[11px] font-semibold text-(--on-solid)">
                                  {unread}
                                  <span className="sr-only"> {t("msg.unread")}</span>
                                </span>
                              )}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          {open && (
            <section aria-label={open.name} className={`h-[calc(100dvh-290px)] min-h-0 min-w-0 flex-col p-4 sm:p-7 lg:h-auto ${picked ? "flex" : "hidden lg:flex"}`}>
              <div className="mb-4 flex items-center gap-3.5">
                <Link to="/mesajlar" aria-label={t("common.back")} className="btn btn-ghost btn-icon lg:!hidden"><ArrowLeft className="h-4 w-4" /></Link>
                <span className="hidden sm:block"><Avatar name={open.name} /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-semibold leading-tight text-fg">{open.name}</h2>
                  <p className="mt-0.5 truncate text-[13px] text-muted">{open.job.title} · {statusOf(open.app)}</p>
                </div>
                <Link
                  to={company ? `/adaylar/${open.app.candidateId}?job=${open.job.id}` : `/ilanlar/${open.job.id}`}
                  aria-label={t(company ? "msg.openCandidate" : "msg.openJob")}
                  title={t(company ? "msg.openCandidate" : "msg.openJob")}
                  className="btn btn-ghost btn-icon"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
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
