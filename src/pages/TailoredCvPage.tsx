import { ArrowLeft, FileDown } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { OwnerBadge } from "../components/evidence/GitHubOwner";
import { Connecting, SyncNotice } from "../components/shell/AccountStatus";
import { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtSpan } from "../lib/dates";
import { useAllJobs } from "../lib/externalJobs";
import { useT } from "../lib/prefs";
import { useRole } from "../lib/session";
import { actions, findCandidate, useDb, useSync } from "../lib/store";
import { tailoredCv } from "../lib/tailoredCv";
import type { Candidate, Job } from "../types";

/** Yazdırılabilir CV. Yalnızca kodda kanıtlanan teknolojiler girer; kişinin kendi yazdıkları ayrı bölümde durur. */
export default function TailoredCvPage() {
  const { id } = useParams();
  const { t } = useT();
  const role = useRole();
  const db = useDb();
  const { ready } = useSync();
  const { jobs, loading } = useAllJobs();
  const job = jobs.find((j) => j.id === id);

  if (role !== "candidate") return <Navigate to="/" replace />;
  if (db.account && !ready) return <Connecting />;
  if (!db.scan?.done) return <Navigate to={job || loading ? `/ilanlar/${id}` : "/ilanlar"} replace />;

  return (
    <div className="min-h-screen">
      <div aria-hidden="true" className="backdrop" />
      <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-8 print:max-w-none print:p-0">
        <header className="no-print flex flex-wrap items-center justify-between gap-4">
          <Link to={`/ilanlar/${id}`} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
            <ArrowLeft className="h-4 w-4" />
            {t("common.back")}
          </Link>
          {job && (
            <button type="button" onClick={() => window.print()} className="btn btn-solid">
              <FileDown className="h-4 w-4" />
              {t("cand.pdf")}
            </button>
          )}
        </header>
        <main className="mt-8 print:mt-0">
          {!job && (loading ? <p role="status" className="text-sm text-muted">{t("job.loading")}</p> : <Empty title={t("job.notFound")} />)}
          {job && <Cv job={job} me={findCandidate(db, ME)!} />}
        </main>
      </div>
      <SyncNotice />
    </div>
  );
}

function Cv({ job, me }: { job: Job; me: Candidate }) {
  const { t, lang } = useT();
  const db = useDb();
  const [now] = useState(() => Date.now());
  const [text, setText] = useState(db.cv ?? { intro: "", history: "" });
  const cv = tailoredCv(me, job, now);
  const email = db.account?.email || me.email;
  const history = text.history.split("\n").map((l) => l.trim()).filter(Boolean);
  const save = () => {
    if (text.intro !== (db.cv?.intro ?? "") || text.history !== (db.cv?.history ?? "")) actions.setCvText(text);
  };

  // Tarayıcı PDF dosyasına sayfanın adını verir.
  useEffect(() => {
    const previous = document.title;
    document.title = `${me.name} CV, ${job.company}`;
    return () => {
      document.title = previous;
    };
  }, [me.name, job.company]);

  return (
    <>
      <section className="glass no-print mb-5 rounded-[30px] p-6 sm:p-8">
        {me.verified === false && (
          <p className="mb-6 text-sm leading-relaxed text-fg">
            {t("tcv.verify")} <Link to="/kanitlarim#dogrula" className="underline underline-offset-4">{t("own.connect")}</Link>
          </p>
        )}
        <h2 className="text-lg font-semibold text-fg">{t("tcv.edit")}</h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t("tcv.editHint")}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-[13px] text-muted">{t("tcv.intro")}</span>
            <textarea rows={4} maxLength={1000} value={text.intro} onChange={(e) => setText({ ...text, intro: e.target.value })} onBlur={save} placeholder={t("tcv.introPh")} className="field block" />
          </label>
          <label className="block">
            <span className="mb-2 block text-[13px] text-muted">{t("tcv.history")}</span>
            <textarea rows={4} maxLength={4000} value={text.history} onChange={(e) => setText({ ...text, history: e.target.value })} onBlur={save} placeholder={t("tcv.historyPh")} className="field block" />
          </label>
        </div>
        {cv.wanted.length === 0 && <p className="mt-5 text-[13px] leading-relaxed text-soft">{t("tcv.none")}</p>}
        {cv.left.length > 0 && <p className="mt-5 text-[13px] leading-relaxed text-soft">{t("tcv.left", { skills: cv.left.join(", ") })}</p>}
      </section>

      <article className="glass rounded-[36px] p-6 sm:p-10">
        <h1 className="text-4xl font-semibold tracking-[-0.03em] text-fg sm:text-5xl">{me.name}</h1>
        <p className="mt-2 text-sm text-soft">{[me.title, me.location].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-soft">
          {email && <span>{email}</span>}
          {me.live && <a href={`https://github.com/${me.github}`} className="underline-offset-4 hover:underline">github.com/{me.github}</a>}
        </p>
        <OwnerBadge candidate={me} className="mt-3" />
        <p className="mt-5 text-[13px] text-muted">{t("tcv.for", { job: job.title, company: job.company })}</p>
        {text.intro.trim() && <p className="mt-5 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-soft">{text.intro.trim()}</p>}

        {cv.wanted.length > 0 && (
          <Part title={t("tcv.wanted")}>
            <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2 print:grid-cols-2">
              {cv.wanted.map((w) => (
                <li key={w.skill} className="keep">
                  <p className="text-[15px] font-semibold text-fg">{w.skill}</p>
                  <p className="mt-0.5 break-words text-[13px] leading-relaxed text-muted">
                    {[w.repos.slice(0, 3).join(", "), w.span && fmtSpan(w.span.from, w.span.to, lang)].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        )}
        {cv.others.length > 0 && (
          <Part title={t("tcv.others")}>
            <p className="text-sm leading-relaxed text-soft">{cv.others.join("  ·  ")}</p>
          </Part>
        )}
        {cv.projects.length > 0 && (
          <Part title={t("tcv.projects")}>
            <ul className="space-y-5">
              {cv.projects.map((r) => (
                <li key={r.name} className="keep">
                  <p className="text-[15px] font-semibold text-fg">
                    {me.live ? <a href={`https://github.com/${me.github}/${r.name}`} className="underline-offset-4 hover:underline">{r.name}</a> : r.name}
                  </p>
                  {r.description && <p className="mt-0.5 text-sm leading-relaxed text-soft">{r.description}</p>}
                  <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{[r.skills.slice(0, 6).join(", ") || r.language, t("cv.commits", { n: r.commits })].filter(Boolean).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </Part>
        )}
        {(history.length > 0 || me.experience.length > 0 || me.education.length > 0) && (
          <Part title={t("tcv.history")}>
            <ul className="space-y-2 text-sm leading-relaxed text-soft">
              {history.length > 0
                ? history.map((l, i) => <li key={i}>{l}</li>)
                : [
                    ...me.experience.map((x) => <li key={x.company + x.period}>{x.role}, {x.company} · {x.period}</li>),
                    ...me.education.map((x) => <li key={x.school}>{x.degree}, {x.school} · {x.year}</li>),
                  ]}
            </ul>
          </Part>
        )}
        <hr className="hairline mb-5 mt-9 print:mt-6" />
        <p className="text-xs leading-relaxed text-muted">{t(me.live ? "tcv.by" : "tcv.bySample", { user: me.github })}</p>
      </article>
    </>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <hr className="hairline my-8 print:my-5" />
    <h2 className="mb-4 text-lg font-semibold text-fg">{title}</h2>
    {children}
  </section>
);
