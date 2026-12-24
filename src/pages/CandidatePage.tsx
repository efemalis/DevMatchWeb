import { ArrowLeft, FileDown, MessageCircle } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { DisputeList } from "../components/evidence/Disputes";
import EvidenceExplorer from "../components/evidence/EvidenceExplorer";
import SkillTimeline from "../components/evidence/SkillTimeline";
import AssessmentPanel from "../components/match/AssessmentPanel";
import CandidateSummary from "../components/match/CandidateSummary";
import CvView from "../components/match/CvView";
import MatchBreakdown from "../components/match/MatchBreakdown";
import NotesPanel from "../components/match/NotesPanel";
import QuestionList from "../components/match/QuestionList";
import ScoreWell from "../components/match/ScoreWell";
import { useStatusText } from "../components/process/ApplicationStatus";
import { OwnerBadge } from "../components/evidence/GitHubOwner";
import RejectDialog from "../components/process/RejectDialog";
import InviteDialog from "../components/process/InviteDialog";
import { LikeButton, SlidingTabs } from "../components/TransitionsUI";
import PageHead, { Empty } from "../components/ui/PageHead";
import { fmtDaysAgo } from "../lib/dates";
import { isScanned, matchJob } from "../lib/match";
import { useT } from "../lib/prefs";
import { actions, canInvite, findCandidate, isCompanyJob, useDb } from "../lib/store";
import { hasTimeline } from "../lib/timeline";

const TABS = ["evidence", "match", "questions", "assessment", "notes", "cv"] as const;
type Tab = (typeof TABS)[number];

export default function CandidatePage() {
  const { id } = useParams();
  const { t, lang } = useT();
  const db = useDb();
  const candidate = findCandidate(db, id);
  const statusOf = useStatusText();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((x) => x === params.get("sekme")) ?? "evidence";
  const setTab = (next: Tab) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        p.set("sekme", next);
        return p;
      },
      { replace: true }
    );
  const openClaim = (c: string) => {
    setClaimId(c);
    setTab("evidence");
  };
  const [claimId, setClaimId] = useState<string>();
  const [inviting, setInviting] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const apps = db.applications.filter((a) => a.candidateId === id && isCompanyJob(db.jobs.find((j) => j.id === a.jobId)));
  const app = apps.find((a) => a.jobId === params.get("job")) ?? apps[0];
  const job = db.jobs.find((j) => j.id === app?.jobId);

  // Yalnızca bu şirkete başvuran adayların ayrıntısı açılır.
  if (!candidate || !app || !job) {
    return (
      <Empty title={t("cand.notFound")}>
        <Link to="/adaylar" className="btn btn-solid">{t("nav.candidates")}</Link>
      </Empty>
    );
  }

  const scanned = isScanned(candidate);

  return (
    <>
      <Link to={params.has("job") ? `/adaylar?job=${job.id}` : "/adaylar"} className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="h-4 w-4" />
        {t("nav.candidates")}
      </Link>
      <PageHead title={candidate.name} subtitle={[candidate.title, candidate.location, scanned && t("cand.lastCommit", { when: fmtDaysAgo(candidate.lastCommitDays, lang) })].filter(Boolean).join(" · ")}>
        <LikeButton liked={db.savedCandidates.includes(candidate.id)} onToggle={() => actions.toggleSavedCandidate(candidate.id)} />
        {scanned && (
          <Link to={`/p/${candidate.id}`} className="btn btn-ghost">
            <FileDown className="h-4 w-4" />
            {t("rep.title")}
          </Link>
        )}
      </PageHead>

      <OwnerBadge candidate={candidate} className="mt-3" />
      {candidate.live && candidate.verified === false && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t("own.warn", { user: candidate.github })}</p>}

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-[300px_1fr]">
        {scanned ? (
          <ScoreWell label={t("cand.match")} score={matchJob(candidate, job).score} />
        ) : (
          <div className="glass flex min-h-44 flex-col rounded-[30px] p-7">
            <p className="text-sm text-soft">{t("cand.match")}</p>
            <p className="mt-auto pt-8 text-4xl font-light tracking-[-0.03em] text-soft">{t("cand.unscanned")}</p>
          </div>
        )}
        <div className="glass flex flex-col rounded-[30px] p-6 sm:p-8">
          <p className="text-[13px] text-muted">{t("cand.appliedTo")}</p>
          {apps.length > 1 ? (
            <select value={job.id} onChange={(e) => setParams({ job: e.target.value, sekme: tab })} aria-label={t("cand.appliedTo")} className="select mt-2 !h-11 self-start !px-4 !text-base">
              {apps.map((a) => (
                <option key={a.id} value={a.jobId}>{db.jobs.find((j) => j.id === a.jobId)?.title}</option>
              ))}
            </select>
          ) : (
            <p className="mt-1.5 text-xl font-medium tracking-tight text-fg">{job.title}</p>
          )}
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-soft">{candidate.bio}</p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-7">
            {canInvite(app) && (
              <button type="button" onClick={() => setInviting(true)} className="btn btn-solid">
                {t(app.interview ? "inv.again" : "inv.title")}
              </button>
            )}
            {app.interview?.status === "confirmed" && app.stage === "interview" && (
              <button type="button" onClick={() => actions.moveStage(app.id, "offer")} className="btn btn-solid">
                {t("inv.makeOffer")}
              </button>
            )}
            {app.stage === "applied" && (
              <button type="button" onClick={() => actions.moveStage(app.id, "reviewing")} className="btn btn-ghost">
                {t("inv.review")}
              </button>
            )}
            <Link to={`/mesajlar?app=${app.id}`} className="btn btn-ghost">
              <MessageCircle className="h-4 w-4" />
              {t("msg.write")}
            </Link>
            {app.stage === "rejected" ? (
              <button type="button" onClick={() => actions.moveStage(app.id, "reviewing")} className="btn btn-ghost">{t("rej.undo")}</button>
            ) : (
              <button type="button" onClick={() => setRejecting(true)} className="btn btn-ghost">{t("rej.title")}</button>
            )}
            <span className="text-sm text-muted">{statusOf(app)}</span>
          </div>
        </div>
      </div>

      {scanned && <CandidateSummary candidate={candidate} job={job} onAsk={() => { setTab("questions"); document.getElementById("sekmeler")?.scrollIntoView({ block: "start" }); }} />}

      <div id="sekmeler" className="mb-5 mt-8 max-w-3xl scroll-mt-6">
        <SlidingTabs<Tab>
          activeTab={tab}
          onChange={setTab}
          tabs={TABS.map((x) => ({ id: x, label: t(`tab.${x}`) }))}
        />
      </div>
      <div key={tab} className="fade">
        {!scanned && tab !== "notes" && tab !== "assessment" && (
          <Empty title={t("cand.unscannedTitle")} hint={t("cand.unscannedHint", { name: candidate.name })}>
            <Link to={`/mesajlar?app=${app.id}`} className="btn btn-solid">
              <MessageCircle className="h-4 w-4" />
              {t("msg.write")}
            </Link>
          </Empty>
        )}
        {scanned && tab === "evidence" && (
          <>
            <EvidenceExplorer candidate={candidate} claimId={claimId} />
            <DisputeList candidate={candidate} />
            {hasTimeline(candidate) && <section className="glass mt-5 rounded-[30px] p-6 sm:p-8"><SkillTimeline candidate={candidate} /></section>}
          </>
        )}
        {scanned && tab === "match" && (
          <MatchBreakdown
            candidate={candidate}
            job={job}
            onClaim={openClaim}
          />
        )}
        {scanned && tab === "questions" && <QuestionList candidate={candidate} job={job} onClaim={openClaim} />}
        {tab === "assessment" && <AssessmentPanel key={app.id} app={app} job={job} candidate={candidate} />}
        {tab === "notes" && <NotesPanel candidateId={candidate.id} />}
        {scanned && tab === "cv" && <CvView candidate={candidate} />}
      </div>
      {rejecting && <RejectDialog apps={[app]} onClose={() => setRejecting(false)} />}
      {inviting && <InviteDialog app={app} onClose={() => setInviting(false)} />}
    </>
  );
}
