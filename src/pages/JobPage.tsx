import { ArrowLeft, FileDown } from "lucide-react";
import { useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ApplyButton from "../components/match/ApplyButton";
import GrowthPanel from "../components/match/GrowthPanel";
import MatchBreakdown from "../components/match/MatchBreakdown";
import ScoreWell from "../components/match/ScoreWell";
import { LikeButton } from "../components/TransitionsUI";
import PageHead, { Empty, Section } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtAgo } from "../lib/dates";
import { showsDate, useAllJobs } from "../lib/externalJobs";
import { jobScore, matchJob } from "../lib/match";
import { useT } from "../lib/prefs";
import { actions, findCandidate, useDb } from "../lib/store";

const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-2 pl-4 text-sm leading-relaxed text-soft marker:text-faint">
    {items.map((x) => <li key={x}>{x}</li>)}
  </ul>
);

export default function JobPage() {
  const { id } = useParams();
  const { t, lang } = useT();
  const db = useDb();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { jobs, loading } = useAllJobs();
  const job = jobs.find((j) => j.id === id);

  if (!job && loading) return <p role="status" className="text-sm text-muted">{t("job.loading")}</p>;
  if (!job) {
    return (
      <Empty title={t("job.notFound")}>
        <Link to="/ilanlar" className="btn btn-solid">{t("nav.jobs")}</Link>
      </Empty>
    );
  }
  const me = findCandidate(db, ME)!;
  const unscored = jobScore(me, job) === null;
  const scanned = db.scan?.done && !unscored;
  const facts = [job.team, job.location, job.workMode, job.employment, job.seniority, job.salary].filter(Boolean);

  // Mobilden açılan ilanlarda bu alanlar boştur.
  const expectations = [...job.expectations, job.education].filter(Boolean);
  const conditions = [...job.conditions, ...job.benefits];

  return (
    <>
      <Link to="/ilanlar" className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="h-4 w-4" />
        {t("nav.jobs")}
      </Link>
      <PageHead title={job.title} subtitle={[job.company, showsDate(job) && t("job.posted", { when: fmtAgo(job.createdAt, lang) })].filter(Boolean).join(" · ")}>
        <LikeButton liked={db.savedJobs.includes(job.id)} onToggle={() => actions.toggleSavedJob(job.id)} />
      </PageHead>

      <div className={`mt-8 grid grid-cols-1 gap-5 ${scanned ? "md:grid-cols-[300px_1fr]" : ""}`}>
        {scanned && <ScoreWell label={t("job.yourMatch")} score={matchJob(me, job).score} />}
        <div className="glass flex flex-col overflow-hidden rounded-[30px] p-6 sm:p-8">
          <canvas ref={canvasRef} className="t-confetti-canvas" aria-hidden="true" />
          {job.closed && <p className="mb-4 text-sm text-fg">{t("job.closedHint")}</p>}
          {job.summary && <p className="mb-4 max-w-2xl text-[17px] leading-relaxed text-fg">{job.summary}</p>}
          <p className="text-sm leading-relaxed text-muted">{facts.join("  ·  ")}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-8">
            <ApplyButton job={job} canvasRef={canvasRef} track />
            {db.scan?.done && (
              <Link to={`/ilanlar/${job.id}/cv`} className="btn btn-ghost">
                <FileDown aria-hidden="true" className="h-4 w-4" />
                {t("tcv.open")}
              </Link>
            )}
          </div>
          {job.url && <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">{t("job.outsideHint", { company: job.company })}{unscored && ` ${t("job.unscored")}`}</p>}
        </div>
      </div>

      {scanned && (
        <div className="mt-5">
          <MatchBreakdown candidate={me} job={job} onClaim={(c) => navigate(`/kanitlarim?iddia=${c}`)} />
          <GrowthPanel candidate={me} job={job} />
        </div>
      )}

      {(!scanned || expectations.length > 0 || conditions.length > 0 || job.about) && <div className="glass mt-5 grid gap-x-12 gap-y-9 rounded-[30px] p-6 sm:p-8 md:grid-cols-2">
        {!scanned && (
          <Section title={t("match.criteria")}><p className="text-sm text-soft">{job.stack.join("  ·  ") || t("job.noStack")}</p></Section>
        )}
        {expectations.length > 0 && <Section title={t("job.expect")}><Bullets items={expectations} /></Section>}
        {conditions.length > 0 && <Section title={t("job.conditions")}><Bullets items={conditions} /></Section>}
        {job.about && <Section title={t("job.about")}><p className="text-sm leading-relaxed text-soft">{job.about}</p></Section>}
      </div>}
    </>
  );
}
