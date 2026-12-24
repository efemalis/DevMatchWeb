import { FileDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DisputeList } from "../components/evidence/Disputes";
import CodeView from "../components/evidence/CodeView";
import { OwnerBadge } from "../components/evidence/GitHubOwner";
import { EvidenceBar, EvidenceLegend, StatusMark } from "../components/evidence/Status";
import SkillTimeline from "../components/evidence/SkillTimeline";
import CopyLink from "../components/ui/CopyLink";
import { InfoLinks } from "../components/ui/PlainPage";
import Logo from "../components/ui/Logo";
import { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtSlot } from "../lib/dates";
import { countStatuses, STATUSES } from "../lib/match";
import { useT } from "../lib/prefs";
import { ApiError, request } from "../lib/api";
import { findCandidate, useDb } from "../lib/store";
import type { Candidate } from "../types";
import { hasTimeline } from "../lib/timeline";

const ACCOUNT_ID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
type Remote = { id: string; report: Candidate | null; status: "ready" | "private" | "offline" };

/** Hesabı olan geliştiricinin yayına aldığı raporu sunucudan alır. */
function useReport(id: string | undefined) {
  const [remote, setRemote] = useState<Remote | null>(null);
  useEffect(() => {
    if (!id) return;
    let current = true;
    const done = (report: Candidate | null, status: Remote["status"]) => current && setRemote({ id, report, status });
    request<Candidate>("GET", `web/reports/${id}`).then(
      (report) => done(report, "ready"),
      (e: unknown) => done(null, e instanceof ApiError && e.status === 404 ? "private" : "offline")
    );
    return () => {
      current = false;
    };
  }, [id]);
  return remote?.id === id ? remote : null;
}

/** Girişsiz açılan kanıt raporu. İletişim bilgisi ve ilan uyumu burada yer almaz. */
export default function PublicProfilePage() {
  const { id } = useParams();
  const { t, lang } = useT();
  const db = useDb();
  const local = findCandidate(db, id);
  const wanted = !local && id && ACCOUNT_ID.test(id) ? id : undefined;
  const remote = useReport(wanted);
  const candidate = local ?? remote?.report ?? undefined;
  const hidden = id === ME && !(db.publicProfile && db.scan?.done);
  const [today] = useState(() => new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { dateStyle: "long" }).format(Date.now()));

  useEffect(() => {
    if (!candidate || hidden) return;
    const previous = document.title;
    document.title = `${candidate.name} · ${t("rep.title")}`;
    return () => {
      document.title = previous;
    };
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const counts = candidate && countStatuses(candidate);

  return (
    <div className="min-h-screen">
      <div aria-hidden="true" className="backdrop" />
      <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-8 print:max-w-none print:p-0">
        <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-4">
          <Link to="/" aria-label="DevMatch"><Logo /></Link>
          {candidate && !hidden && (
            <div className="no-print flex gap-2">
              <CopyLink path={`/p/${candidate.id}`} />
              <button type="button" onClick={() => window.print()} className="btn btn-solid">
                <FileDown className="h-4 w-4" />
                {t("cand.pdf")}
              </button>
            </div>
          )}
        </header>

        <main className="mt-10 print:mt-8">
          {!candidate && !wanted && <Empty title={t("cand.notFound")} />}
          {!candidate && wanted && !remote && (
            <div role="status" className="glass rounded-[36px] p-6 sm:p-10">
              <span className="sr-only">{t("rep.loading")}</span>
              <span className="skeleton block h-3 w-1/3" />
              <span className="skeleton mt-6 block h-10 w-3/5" />
              <span className="skeleton mt-5 block h-3 w-1/2" />
              <span className="skeleton mt-10 block h-1.5 w-full" />
              <span className="skeleton mt-12 block h-44 w-full !rounded-[20px]" />
            </div>
          )}
          {remote?.status === "private" && !candidate && <Empty title={t("rep.private")} hint={t("rep.privateHint")} />}
          {remote?.status === "offline" && !candidate && <Empty title={t("acc.offline")} hint={t("acc.reportOffline")} />}
          {candidate && hidden && <Empty title={t("rep.private")} hint={t("rep.privateHint")} />}
          {candidate && counts && !hidden && (
            <article className="glass rounded-[36px] p-6 sm:p-10">
              <p className="text-[13px] text-muted">{t("rep.title")} · {candidate.live ? t("me.liveFrom", { user: candidate.github, when: fmtSlot(candidate.live.at, lang) }) : `${today} · ${t("rep.sample")}`}</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-fg sm:text-5xl">{candidate.name}</h1>
              <p className="mt-2 text-sm text-soft">{[candidate.title, candidate.location, t("cv.commitsYear", { n: candidate.commitsLastYear })].filter(Boolean).join(" · ")}</p>
              <OwnerBadge candidate={candidate} className="mt-3" />
              <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-soft">{candidate.bio}</p>
              <div className="keep mt-8 space-y-5">
                <EvidenceBar counts={counts} />
                <EvidenceLegend counts={counts} />
              </div>
              {hasTimeline(candidate) && (
                <section>
                  <hr className="hairline my-9 print:my-6" />
                  <SkillTimeline candidate={candidate} />
                </section>
              )}
              {STATUSES.filter((s) => counts[s] > 0).map((s) => (
                <section key={s}>
                  <hr className="hairline my-9 print:my-6" />
                  <div className="keep">
                    <h2 className="text-lg font-semibold text-fg">{t(`ev.${s}`)}</h2>
                    <p className="mt-1 text-[13px] text-muted">{t(`ev.${s}.why`)}</p>
                  </div>
                  <ul className="mt-6 space-y-6">
                    {candidate.claims.filter((c) => c.status === s).map((c) => (
                      <li key={c.id} className="keep">
                        <p className="flex items-start gap-3 text-sm font-medium leading-5 text-fg"><StatusMark status={s} />{c.text}</p>
                        {c.snippets[0] && <div className="mt-3.5"><CodeView snippet={c.snippets[0]} status={s} authors={candidate.authors?.[c.snippets[0].repo]} /></div>}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </article>
          )}
          {candidate && !hidden && <DisputeList candidate={candidate} />}
          <InfoLinks className="no-print mt-8" />
        </main>
      </div>
    </div>
  );
}
