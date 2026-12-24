import { ArrowLeft } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { DisputeList } from "../components/evidence/Disputes";
import EvidenceExplorer from "../components/evidence/EvidenceExplorer";
import { OwnerBadge } from "../components/evidence/GitHubOwner";
import SkillTimeline from "../components/evidence/SkillTimeline";
import CandidateSummary from "../components/match/CandidateSummary";
import MatchBreakdown from "../components/match/MatchBreakdown";
import ScoreWell from "../components/match/ScoreWell";
import TalentInvite from "../components/match/TalentInvite";
import { LikeButton } from "../components/TransitionsUI";
import PageHead, { Empty } from "../components/ui/PageHead";
import { fmtDaysAgo } from "../lib/dates";
import { matchJob } from "../lib/match";
import { useT } from "../lib/prefs";
import { actions, isCompanyJob, useDb } from "../lib/store";
import { useTalentReport } from "../lib/talent";
import { hasTimeline } from "../lib/timeline";

/** Aranmaya izin vermiş, bu şirkete başvurmamış geliştiricinin kanıtları. */
export default function TalentProfilePage() {
  const { id = "" } = useParams();
  const { t, lang } = useT();
  const db = useDb();
  const { data: candidate, status, retry } = useTalentReport(id);
  const [params, setParams] = useSearchParams();
  const [claimId, setClaimId] = useState<string>();
  const evidence = useRef<HTMLDivElement>(null);
  const openClaim = (claim: string) => {
    setClaimId(claim);
    evidence.current?.scrollIntoView({ block: "start" });
  };
  const jobs = db.jobs.filter((j) => isCompanyJob(j) && !j.closed);
  const job = jobs.find((j) => j.id === params.get("job")) ?? jobs[0];

  if (status === "loading") return <p role="status" className="text-sm text-muted">{t("tal.loading")}</p>;
  if (!candidate) {
    return (
      <Empty title={t(status === "offline" ? "tal.offline" : "tal.gone")}>
        {status === "offline" ? <button type="button" onClick={retry} className="btn btn-solid">{t("scan.retry")}</button> : <Link to="/yetenek" className="btn btn-solid">{t("nav.talent")}</Link>}
      </Empty>
    );
  }

  return (
    <>
      <Link to={job ? `/yetenek?job=${job.id}` : "/yetenek"} className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="h-4 w-4" />
        {t("nav.talent")}
      </Link>
      <PageHead title={candidate.name} subtitle={[candidate.title, candidate.location, t("cand.lastCommit", { when: fmtDaysAgo(candidate.lastCommitDays, lang) })].filter(Boolean).join(" · ")}>
        <LikeButton liked={db.savedCandidates.includes(candidate.id)} onToggle={() => actions.toggleSavedCandidate(candidate.id)} />
      </PageHead>
      <OwnerBadge candidate={candidate} className="mt-3" />

      <div className={`mt-8 grid grid-cols-1 gap-5 ${job ? "md:grid-cols-[300px_1fr]" : ""}`}>
        {job && <ScoreWell label={t("cand.match")} score={matchJob(candidate, job).score} />}
        <div className="glass flex flex-col rounded-[30px] p-6 sm:p-8">
          {job && (
            <label className="block">
              <span className="mb-2 block text-[13px] text-muted">{t("tal.job")}</span>
              <select value={job.id} onChange={(e) => setParams({ job: e.target.value }, { replace: true })} className="select !h-11 max-w-full !px-4 !text-base">
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </label>
          )}
          {candidate.bio && <p className="mt-5 max-w-2xl text-sm leading-relaxed text-soft">{candidate.bio}</p>}
          <div className="mt-auto flex pt-7"><TalentInvite candidate={candidate} job={job} solid /></div>
        </div>
      </div>

      {job && <CandidateSummary candidate={candidate} job={job} />}
      <div ref={evidence} className="mt-5 scroll-mt-6"><EvidenceExplorer key={claimId} candidate={candidate} claimId={claimId} /><DisputeList candidate={candidate} /></div>
      {hasTimeline(candidate) && <section className="glass mt-5 rounded-[30px] p-6 sm:p-8"><SkillTimeline candidate={candidate} /></section>}
      {job && <div className="mt-5"><MatchBreakdown candidate={candidate} job={job} onClaim={openClaim} /></div>}
    </>
  );
}
