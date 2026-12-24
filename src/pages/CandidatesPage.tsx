import { Plus, Scale } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ApplicationCard from "../components/match/ApplicationCard";
import CompareDialog from "../components/match/CompareDialog";
import FirstJob from "../components/match/FirstJob";
import JobBar from "../components/match/JobBar";
import WeightsPanel from "../components/match/WeightsPanel";
import InviteDialog from "../components/process/InviteDialog";
import RejectDialog from "../components/process/RejectDialog";
import { MobileJobSelect, useJobFilter } from "../components/shell/Navigation";
import { useShellOutlet } from "../components/shell/Shell";
import PageHead, { Empty, SearchField, TagRow } from "../components/ui/PageHead";
import { GOOD_MATCH, scoreOf, skillsWith } from "../lib/match";
import { topTags } from "../lib/tags";
import { useT } from "../lib/prefs";
import { actions, findCandidate, useDb } from "../lib/store";
import { useQueryFilters } from "../lib/useQueryFilters";

export default function CandidatesPage() {
  const { t } = useT();
  const db = useDb();
  const { openJobForm } = useShellOutlet();
  const { job, companyJobs } = useJobFilter();
  const [, setParams] = useSearchParams();
  const { q, tag, high, saved, rejected, set } = useQueryFilters();
  const [weightsOpen, setWeightsOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [inviteId, setInviteId] = useState<string | null>(null);
  /** Toplu seçim kapalıyken null. */
  const [picked, setPicked] = useState<string[] | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [moving, setMoving] = useState(false);

  const everyone = db.applications.flatMap((app) => {
    const appJob = companyJobs.find((j) => j.id === app.jobId);
    const candidate = findCandidate(db, app.candidateId);
    if (!appJob || !candidate || (job && appJob.id !== job.id)) return [];
    return [{ app, job: appJob, candidate, score: scoreOf(candidate, appJob) }];
  });
  // Olumsuz sonuçlananlar ayrı listelenir, uyum sıralamasına karışmaz.
  const turnedDown = everyone.filter((x) => x.app.stage === "rejected");
  const showRejected = rejected && turnedDown.length > 0;
  const pool = showRejected ? turnedDown : everyone.filter((x) => x.app.stage !== "rejected");
  const needle = q.trim().toLocaleLowerCase("tr");
  const proven = (c: (typeof pool)[number]["candidate"]) => skillsWith(c, "verified", "partial");
  const visible = pool
    .filter(
      ({ app, candidate, score }) =>
        (!high || (score ?? 0) >= GOOD_MATCH) &&
        (!saved || db.savedCandidates.includes(app.candidateId)) &&
        (!tag || proven(candidate).some((s) => s.toLowerCase() === tag.toLowerCase())) &&
        (!needle || [candidate.name, candidate.title, ...proven(candidate)].some((s) => s.toLocaleLowerCase("tr").includes(needle)))
    )
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  const pair = compareIds.flatMap((id) => {
    const app = db.applications.find((a) => a.id === id);
    const appJob = companyJobs.find((j) => j.id === app?.jobId);
    return app && appJob ? [{ app, job: appJob }] : [];
  });
  const invited = db.applications.find((a) => a.id === inviteId);
  const all = t("common.all");
  // Süzgeç değişince ekranda görünmeyen aday işleme girmez.
  const chosen = picked ? visible.filter((x) => picked.includes(x.app.id) && x.app.stage !== "rejected").map((x) => x.app) : [];
  const fresh = chosen.filter((a) => a.stage === "applied");
  const togglePick = (id: string) => setPicked((prev) => (prev?.includes(id) ? prev.filter((x) => x !== id) : [...(prev ?? []), id]));

  if (companyJobs.length === 0) {
    return (
      <>
        <PageHead title={t("cand.title")} />
        <FirstJob />
      </>
    );
  }

  return (
    <>
      <PageHead title={t("cand.title")} subtitle={`${job?.title ?? t("nav.allJobs")} · ${t("cand.count", { n: visible.length })}`}>
        <SearchField value={q} onChange={(v) => set("q", v)} label={t("cand.search")} />
        <button type="button" onClick={() => openJobForm()} className="btn btn-solid h-11">
          <Plus className="h-4 w-4" />
          {t("nav.newJob")}
        </button>
      </PageHead>
      <MobileJobSelect />
      {job && <JobBar job={job} weightsOpen={weightsOpen} onWeights={() => setWeightsOpen(!weightsOpen)} />}
      {job && weightsOpen && <WeightsPanel job={job} />}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:mt-9">
        <TagRow tags={[all, ...topTags(job ? [job] : companyJobs, tag)]} active={tag || all} onPick={(v) => set("tag", v === all ? "" : v)} label={t("ov.skill")} />
        <div className="flex flex-wrap gap-2">
          <Link to="/yetenek" className="btn btn-ghost h-9 lg:hidden">{t("nav.talent")}</Link>
          <button type="button" aria-pressed={saved} onClick={() => set("saved", saved ? "" : "1")} className="btn btn-ghost h-9">
            {t("cand.saved")}
          </button>
          <button type="button" aria-pressed={high} onClick={() => set("high", high ? "" : "1")} className="btn btn-ghost h-9">
            {t("cand.high")}
          </button>
          <button type="button" onClick={() => setCompareOpen(true)} className="btn btn-ghost h-9">
            <Scale className="h-3.5 w-3.5" />
            {t("cand.compare")} {pair.length}/2
          </button>
          {!showRejected && visible.length > 1 && (
            <button type="button" aria-pressed={picked !== null} onClick={() => setPicked(picked ? null : [])} className="btn btn-ghost h-9">{t("bulk.select")}</button>
          )}
          {turnedDown.length > 0 && (
            <button type="button" aria-pressed={showRejected} onClick={() => { setPicked(null); set("rejected", showRejected ? "" : "1"); }} className="btn btn-ghost h-9">
              {t("stage.rejected")} {turnedDown.length}
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {pool.length === 0 ? (
          <Empty title={t(turnedDown.length ? "cand.emptyOpen" : "cand.emptyJob")} hint={t("cand.emptyJobHint")} />
        ) : visible.length === 0 ? (
          <Empty title={t("cand.empty")} hint={t("cand.emptyHint")}>
            <button type="button" onClick={() => setParams(job ? { job: job.id } : {})} className="btn btn-solid">
              {t("common.clearFilters")}
            </button>
          </Empty>
        ) : (
          <div className={`grid gap-5 md:grid-cols-2 ${visible.length > 4 ? "2xl:grid-cols-3" : ""}`}>
            {visible.map(({ app, job: appJob }, i) => (
              <ApplicationCard
                key={app.id}
                app={app}
                job={appJob}
                index={i}
                saved={db.savedCandidates.includes(app.candidateId)}
                comparing={compareIds.includes(app.id)}
                onToggleCompare={() =>
                  setCompareIds((prev) => (prev.includes(app.id) ? prev.filter((x) => x !== app.id) : [...prev, app.id].slice(-2)))
                }
                onInvite={() => setInviteId(app.id)}
                selected={chosen.some((a) => a.id === app.id)}
                onSelect={picked ? () => togglePick(app.id) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Alttaki çubuk son kartın üstünü örtmesin. */}
      {picked && <div aria-hidden className="h-44 sm:h-28" />}
      {picked && (
        <div role="region" aria-label={t("bulk.select")} className="glass glass-deep rise fixed inset-x-3 bottom-24 z-40 mx-auto flex w-fit max-w-[calc(100vw-24px)] flex-wrap items-center justify-center gap-2 rounded-[26px] p-3 lg:bottom-6">
          <span role="status" className="px-3 text-sm text-fg tabular-nums">{t("bulk.count", { n: chosen.length })}</span>
          <button type="button" onClick={() => setPicked(chosen.length === visible.length ? [] : visible.map((x) => x.app.id))} className="btn btn-ghost">{t(chosen.length === visible.length ? "common.clear" : "bulk.all")}</button>
          <button
            type="button"
            disabled={fresh.length === 0 || moving}
            onClick={async () => {
              setMoving(true);
              if (await actions.moveMany(fresh.map((a) => a.id), "reviewing")) setPicked(null);
              setMoving(false);
            }}
            className="btn btn-ghost"
          >
            {t("bulk.review", { n: fresh.length })}
          </button>
          <button type="button" disabled={chosen.length === 0} onClick={() => setRejecting(true)} className="btn btn-solid">{t("bulk.reject")}</button>
          <button type="button" onClick={() => setPicked(null)} className="btn btn-ghost max-sm:hidden">{t("common.cancel")}</button>
        </div>
      )}
      {rejecting && chosen.length > 0 && <RejectDialog apps={chosen} onClose={() => setRejecting(false)} onDone={() => setPicked(null)} />}
      {compareOpen && <CompareDialog pair={pair} onClose={() => setCompareOpen(false)} />}
      {invited && <InviteDialog app={invited} onClose={() => setInviteId(null)} />}
    </>
  );
}
