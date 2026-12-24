import { Plus, Scale, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ApplicationCard from "../components/match/ApplicationCard";
import CompareDialog from "../components/match/CompareDialog";
import WeightsPanel from "../components/match/WeightsPanel";
import InviteDialog from "../components/process/InviteDialog";
import { MobileJobSelect, useJobFilter } from "../components/shell/Navigation";
import { useShellOutlet } from "../components/shell/Shell";
import PageHead, { Empty, SearchField, TagRow } from "../components/ui/PageHead";
import { scoreOf, skillsWith } from "../lib/match";
import { useT } from "../lib/prefs";
import { findCandidate, useDb } from "../lib/store";
import { useQueryFilters } from "../lib/useQueryFilters";

const TAGS = ["C#", ".NET", "TypeScript", "React", "Flutter", "SQL", "Docker"];

export default function CandidatesPage() {
  const { t } = useT();
  const db = useDb();
  const { openJobForm } = useShellOutlet();
  const { job, companyJobs } = useJobFilter();
  const [, setParams] = useSearchParams();
  const { q, tag, high, saved, set } = useQueryFilters();
  const [weightsOpen, setWeightsOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [inviteId, setInviteId] = useState<string | null>(null);

  const pool = db.applications.flatMap((app) => {
    const appJob = companyJobs.find((j) => j.id === app.jobId);
    const candidate = findCandidate(db, app.candidateId);
    if (!appJob || !candidate || (job && appJob.id !== job.id)) return [];
    return [{ app, job: appJob, candidate, score: scoreOf(candidate, appJob) }];
  });
  const needle = q.trim().toLocaleLowerCase("tr");
  const proven = (c: (typeof pool)[number]["candidate"]) => skillsWith(c, "verified", "partial");
  const visible = pool
    .filter(
      ({ app, candidate, score }) =>
        (!high || (score ?? 0) >= 70) &&
        (!saved || db.savedCandidates.includes(app.candidateId)) &&
        (!tag || proven(candidate).includes(tag)) &&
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

  return (
    <>
      <PageHead title={t("cand.title")} subtitle={`${job?.title ?? t("nav.allJobs")} · ${t("cand.count", { n: visible.length })}`}>
        <SearchField value={q} onChange={(v) => set("q", v)} label={t("cand.search")} />
        <button type="button" onClick={openJobForm} className="btn btn-solid h-11">
          <Plus className="h-4 w-4" />
          {t("nav.newJob")}
        </button>
      </PageHead>
      <MobileJobSelect />

      <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 lg:mt-9">
        <TagRow tags={[all, ...TAGS]} active={tag || all} onPick={(v) => set("tag", v === all ? "" : v)} label={t("ov.skill")} />
        <div className="flex flex-wrap gap-2">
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
          {job && (
            <button type="button" aria-pressed={weightsOpen} onClick={() => setWeightsOpen(!weightsOpen)} className="btn btn-ghost h-9">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t("cand.weights")}
            </button>
          )}
        </div>
      </div>
      {job && weightsOpen && <WeightsPanel job={job} />}

      <div className="mt-6">
        {pool.length === 0 ? (
          <Empty title={t("cand.emptyJob")} hint={t("cand.emptyJobHint")} />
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
              />
            ))}
          </div>
        )}
      </div>

      {compareOpen && <CompareDialog pair={pair} onClose={() => setCompareOpen(false)} />}
      {invited && <InviteDialog app={invited} onClose={() => setInviteId(null)} />}
    </>
  );
}
