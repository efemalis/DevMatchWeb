import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { OwnerBadge } from "../components/evidence/GitHubOwner";
import TalentInvite from "../components/match/TalentInvite";
import { LikeButton } from "../components/TransitionsUI";
import Meter from "../components/ui/Meter";
import PageHead, { Empty, SearchField } from "../components/ui/PageHead";
import { fmtDaysAgo } from "../lib/dates";
import { jobScore, skillsWith } from "../lib/match";
import { pointerLight } from "../lib/pointerLight";
import { useT } from "../lib/prefs";
import { actions, isCompanyJob, useDb } from "../lib/store";
import { useTalent } from "../lib/talent";
import type { Candidate, Job } from "../types";

const MAX_CHIPS = 14;

export default function TalentPage() {
  const { t } = useT();
  const db = useDb();
  const { data, status, retry } = useTalent();
  const [params, setParams] = useSearchParams();
  const set = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );

  const jobs = db.jobs.filter((j) => isCompanyJob(j) && !j.closed);
  const job = jobs.find((j) => j.id === params.get("job")) ?? jobs[0];
  const picked = (params.get("beceri") ?? "").split(",").filter(Boolean);
  const q = params.get("q") ?? "";
  const needle = q.trim().toLocaleLowerCase("tr");

  const everyone = (data ?? []).map((candidate) => ({ candidate, skills: skillsWith(candidate, "verified"), score: job ? jobScore(candidate, job) : null }));
  const visible = everyone
    .filter(
      ({ candidate, skills }) =>
        picked.every((s) => skills.includes(s)) &&
        (!needle || [candidate.name, candidate.title, candidate.location, ...skills].some((s) => s.toLocaleLowerCase("tr").includes(needle)))
    )
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  const count = new Map<string, number>();
  for (const s of everyone.flatMap((x) => x.skills)) count.set(s, (count.get(s) ?? 0) + 1);
  const common = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en")).slice(0, MAX_CHIPS).map(([s]) => s);
  const chips = [...new Set([...picked, ...common])];

  return (
    <>
      <PageHead title={t("nav.talent")} subtitle={status === "ready" ? `${t("tal.hint")} · ${t("tal.count", { n: visible.length })}` : t("tal.hint")}>
        {everyone.length > 0 && <SearchField value={q} onChange={(v) => set("q", v)} label={t("tal.search")} />}
      </PageHead>

      {everyone.length > 0 && (
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <fieldset className="min-w-0 flex-1 basis-80">
            <legend className="mb-3 text-[13px] text-muted">{t("tal.proven")}</legend>
            <div className="flex flex-wrap gap-2">
              {chips.map((s) => {
                const on = picked.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => set("beceri", (on ? picked.filter((x) => x !== s) : [...picked, s]).join(","))} className="btn btn-ghost h-9">
                    {s}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {jobs.length > 0 && (
            <label className="block w-full sm:w-72">
              <span className="mb-3 block text-[13px] text-muted">{t("tal.job")}</span>
              <select value={job?.id} onChange={(e) => set("job", e.target.value)} className="select !h-11 w-full !px-4 !text-sm">
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
              </select>
            </label>
          )}
        </div>
      )}

      <div className="mt-7">
        {!db.account ? (
          <Empty title={t("tal.emptyTitle")} hint={t("tal.sample")} />
        ) : status === "loading" ? (
          <p role="status" className="text-sm text-muted">{t("tal.loading")}</p>
        ) : status !== "ready" ? (
          <Empty title={t("tal.offline")}>
            <button type="button" onClick={retry} className="btn btn-solid">{t("scan.retry")}</button>
          </Empty>
        ) : everyone.length === 0 ? (
          <Empty title={t("tal.emptyTitle")} hint={t("tal.emptyHint")} />
        ) : visible.length === 0 ? (
          <Empty title={t("cand.empty")} hint={t("cand.emptyHint")}>
            <button type="button" onClick={() => setParams(job ? { job: job.id } : {})} className="btn btn-solid">{t("common.clearFilters")}</button>
          </Empty>
        ) : (
          <div className={`grid gap-5 md:grid-cols-2 ${visible.length > 4 ? "2xl:grid-cols-3" : ""}`}>
            {visible.map((x, i) => <TalentCard key={x.candidate.id} {...x} job={job} index={i} saved={db.savedCandidates.includes(x.candidate.id)} />)}
          </div>
        )}
      </div>
    </>
  );
}

function TalentCard({ candidate, skills, score, job, index, saved }: { candidate: Candidate; skills: string[]; score: number | null; job?: Job; index: number; saved: boolean }) {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const to = `/yetenek/${candidate.id}${job ? `?job=${job.id}` : ""}`;
  return (
    <article
      {...pointerLight}
      onClick={() => navigate(to)}
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
      className="match-card glass rise flex min-h-[300px] cursor-pointer flex-col overflow-hidden rounded-[30px] p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] font-semibold leading-tight tracking-tight text-fg">
            <Link to={to} onClick={(e) => e.stopPropagation()}>{candidate.name}</Link>
          </h2>
          <p className="mt-1 text-[13px] text-muted">{[candidate.title, candidate.location].filter(Boolean).join(" · ")}</p>
          <OwnerBadge candidate={candidate} className="mt-2" />
        </div>
        <LikeButton liked={saved} onToggle={() => actions.toggleSavedCandidate(candidate.id)} />
      </div>
      <div className="mt-auto pt-8">
        <div className="flex items-end justify-between gap-3">
          {score !== null && (
            <p className="text-[64px] font-light leading-[0.8] tracking-[-0.04em] text-fg tabular-nums">
              {score}
              <span className="ml-1 align-top text-lg font-normal leading-none tracking-normal text-muted">%</span>
            </p>
          )}
          <p className="ml-auto text-right text-xs text-muted">{t("cand.lastCommit", { when: fmtDaysAgo(candidate.lastCommitDays, lang) })}</p>
        </div>
        {score !== null && <div className="mt-6"><Meter value={score} /></div>}
      </div>
      <p className="mt-5 line-clamp-2 text-[13px] leading-relaxed text-soft">{skills.join("  ·  ")}</p>
      {/* Olaylar React ağacında penceredekilerden de buraya çıkar; kart açılmasın. */}
      <div className="mt-4 flex justify-end" onClick={(e) => e.stopPropagation()}><TalentInvite candidate={candidate} job={job} /></div>
    </article>
  );
}
