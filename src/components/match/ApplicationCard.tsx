import { Scale } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { fmtAgo } from "../../lib/dates";
import { countStatuses, scoreOf, topSkills } from "../../lib/match";
import { pointerLight } from "../../lib/pointerLight";
import { useT } from "../../lib/prefs";
import { actions, canInvite, findCandidate, useDb } from "../../lib/store";
import type { Application, Job } from "../../types";
import { OwnerBadge } from "../evidence/GitHubOwner";
import { EvidenceBar } from "../evidence/Status";
import { useStatusText } from "../process/ApplicationStatus";
import { LikeButton } from "../TransitionsUI";

export default function ApplicationCard({
  app,
  job,
  saved,
  comparing,
  index,
  onToggleCompare,
  onInvite,
  selected,
  onSelect,
}: {
  app: Application;
  job: Job;
  saved: boolean;
  comparing: boolean;
  index: number;
  onToggleCompare: () => void;
  onInvite: () => void;
  /** Toplu seçim açıkken kart adayı açmaz, seçer. */
  selected: boolean;
  onSelect?: () => void;
}) {
  const { t, lang } = useT();
  const statusOf = useStatusText();
  const navigate = useNavigate();
  const candidate = findCandidate(useDb(), app.candidateId)!;
  const score = scoreOf(candidate, job);
  const to = `/adaylar/${candidate.id}?job=${job.id}`;

  return (
    <article
      {...pointerLight}
      onClick={onSelect ?? (() => navigate(to))}
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className={`match-card glass rise flex min-h-[330px] cursor-pointer flex-col overflow-hidden rounded-[30px] p-6 ${selected ? "outline-2 outline-fg" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] font-semibold leading-tight tracking-tight text-fg">
            <Link to={to} onClick={(e) => e.stopPropagation()}>{candidate.name}</Link>
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {[candidate.title, candidate.location].filter(Boolean).join(" · ")}
          </p>
          <OwnerBadge candidate={candidate} className="mt-2" />
        </div>
        {onSelect ? (
          <input type="checkbox" checked={selected} onChange={onSelect} onClick={(e) => e.stopPropagation()} aria-label={t("bulk.pick", { name: candidate.name })} className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-(--solid)" />
        ) : (
          <LikeButton liked={saved} onToggle={() => actions.toggleSavedCandidate(candidate.id)} />
        )}
      </div>

      <div className="mt-auto pt-8">
        <div className="flex items-end justify-between gap-3">
          {score === null ? (
            <p className="text-[34px] font-light leading-none tracking-[-0.03em] text-soft">{t("cand.unscanned")}</p>
          ) : (
            <p className="text-[64px] font-light leading-[0.8] tracking-[-0.04em] text-fg tabular-nums">
              {score}
              <span className="ml-1 align-top text-lg font-normal leading-none tracking-normal text-muted">%</span>
            </p>
          )}
          <p className="max-w-[170px] text-right text-xs leading-relaxed text-muted">
            {job.title}
            <br />
            {fmtAgo(app.createdAt, lang)}
          </p>
        </div>
        <div className="mt-7">
          {score === null ? <div className="h-1.5 rounded-[3px] border border-dashed border-tint/25" /> : <EvidenceBar counts={countStatuses(candidate)} />}
        </div>
      </div>

      <p className="mt-5 truncate text-[13px] text-soft">{topSkills(candidate, 4).join("  ·  ")}</p>
      <div className="mt-4 flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
        <span className="min-w-0 text-[13px] leading-snug text-muted">{statusOf(app)}</span>
        <div className="flex shrink-0 items-center gap-2">
          {score !== null && <button
            type="button"
            onClick={onToggleCompare}
            aria-pressed={comparing}
            title={t(comparing ? "cand.removeCompare" : "cand.addCompare")}
            aria-label={`${candidate.name}: ${t(comparing ? "cand.removeCompare" : "cand.addCompare")}`}
            className="btn btn-ghost btn-icon"
          >
            <Scale className="h-4 w-4" />
          </button>}
          {canInvite(app) && (
            <button type="button" onClick={onInvite} className="btn btn-ghost h-9 px-4">
              {t(app.interview ? "inv.again" : "inv.title")}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
