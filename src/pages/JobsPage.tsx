import { useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ApplyButton from "../components/match/ApplyButton";
import NextStepCard from "../components/match/NextStepCard";
import SavedSearches from "../components/match/SavedSearches";
import { LikeButton } from "../components/TransitionsUI";
import Meter from "../components/ui/Meter";
import PageHead, { Empty, SearchField, TagRow } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtAgo } from "../lib/dates";
import { showsDate, useAllJobs } from "../lib/externalJobs";
import { GOOD_MATCH, jobScore } from "../lib/match";
import { pointerLight } from "../lib/pointerLight";
import { topTags } from "../lib/tags";
import { useT } from "../lib/prefs";
import { actions, findCandidate, useDb } from "../lib/store";
import { useQueryFilters } from "../lib/useQueryFilters";
import type { Job } from "../types";

export default function JobsPage() {
  const { t } = useT();
  const db = useDb();
  const [, setParams] = useSearchParams();
  const { q, tag, high, saved, remote, set } = useQueryFilters();
  const { jobs, loading } = useAllJobs();
  const scanned = Boolean(db.scan?.done);
  const me = findCandidate(db, ME)!;
  const all = t("common.all");
  const needle = q.trim().toLocaleLowerCase("tr");

  const open = jobs.filter((j) => !j.closed);
  const visible = open
    .map((job) => ({ job, score: scanned ? jobScore(me, job) : null }))
    .filter(
      ({ job, score }) =>
        (!high || (score ?? 0) >= GOOD_MATCH) &&
        (!saved || db.savedJobs.includes(job.id)) &&
        (!remote || job.workMode === "Uzaktan") &&
        (!tag || job.stack.some((s) => s.toLowerCase() === tag.toLowerCase())) &&
        (!needle || [job.title, job.company, ...job.stack].some((s) => s.toLocaleLowerCase("tr").includes(needle)))
    )
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || b.job.createdAt - a.job.createdAt);

  return (
    <>
      <PageHead title={t("job.title")} subtitle={t("job.count", { n: visible.length })}>
        <SearchField value={q} onChange={(v) => set("q", v)} label={t("job.search")} />
      </PageHead>

      <NextStepCard jobs={jobs} />

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:mt-9">
        <TagRow tags={[all, ...topTags(open, tag)]} active={tag || all} onPick={(v) => set("tag", v === all ? "" : v)} label={t("ov.skill")} />
        <div className="flex flex-wrap gap-2">
          <Link to="/piyasa" className="btn btn-ghost h-9 lg:hidden">{t("nav.market")}</Link>
          <button type="button" aria-pressed={remote} onClick={() => set("remote", remote ? "" : "1")} className="btn btn-ghost h-9">{t("job.remote")}</button>
          <button type="button" aria-pressed={saved} onClick={() => set("saved", saved ? "" : "1")} className="btn btn-ghost h-9">{t("job.saved")}</button>
          {scanned && (
            <button type="button" aria-pressed={high} onClick={() => set("high", high ? "" : "1")} className="btn btn-ghost h-9">{t("cand.high")}</button>
          )}
        </div>
      </div>

      <SavedSearches />

      <div className="mt-6">
        {loading && <p role="status" className="mb-5 text-sm text-muted">{t("job.loading")}</p>}
        {open.length === 0 && loading ? null : open.length === 0 ? (
          <Empty title={t("job.noneTitle")} hint={t("job.noneHint")} />
        ) : visible.length === 0 ? (
          <Empty title={t("job.empty")} hint={t("cand.emptyHint")}>
            <button type="button" onClick={() => setParams({})} className="btn btn-solid">{t("common.clearFilters")}</button>
          </Empty>
        ) : (
          <div className={`grid gap-5 md:grid-cols-2 ${visible.length > 4 ? "2xl:grid-cols-3" : ""}`}>
            {visible.map(({ job, score }, i) => (
              <JobCard key={job.id} job={job} score={score} index={i} saved={db.savedJobs.includes(job.id)} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function JobCard({ job, score, index, saved }: { job: Job; score: number | null; index: number; saved: boolean }) {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const to = `/ilanlar/${job.id}`;
  return (
    <article
      {...pointerLight}
      onClick={() => navigate(to)}
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className="match-card glass rise flex min-h-[300px] cursor-pointer flex-col overflow-hidden rounded-[30px] p-6"
    >
      <canvas ref={canvasRef} className="t-confetti-canvas" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] font-semibold leading-tight tracking-tight text-fg">
            <Link to={to} onClick={(e) => e.stopPropagation()}>{job.title}</Link>
          </h2>
          <p className="mt-1 text-[13px] text-muted">{[job.company, job.url && job.location, job.workMode].filter(Boolean).join(" · ")}</p>
        </div>
        <LikeButton liked={saved} onToggle={() => actions.toggleSavedJob(job.id)} />
      </div>
      <div className="mt-auto pt-8">
        <div className="flex items-end justify-between gap-3">
          {score === null ? (
            <p className="line-clamp-2 max-w-[90%] text-sm leading-relaxed text-soft">{job.summary}</p>
          ) : (
            <p className="text-[64px] font-light leading-[0.8] tracking-[-0.04em] text-fg tabular-nums">
              {score}
              <span className="ml-1 align-top text-lg font-normal leading-none tracking-normal text-muted">%</span>
            </p>
          )}
          {score !== null && showsDate(job) && <p className="text-right text-xs text-muted">{t("job.posted", { when: fmtAgo(job.createdAt, lang) })}</p>}
        </div>
        {score !== null && <div className="mt-6"><Meter value={score} /></div>}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
        <span className="min-w-0 truncate text-[13px] text-soft">{job.stack.join("  ·  ") || t("job.noStack")}</span>
        <div className="shrink-0"><ApplyButton job={job} canvasRef={canvasRef} /></div>
      </div>
    </article>
  );
}
