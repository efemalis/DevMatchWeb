import { BarList, ChartCard, ColumnChart, type Datum } from "../components/charts/Charts";
import { EvidenceBar, EvidenceLegend } from "../components/evidence/Status";
import FirstJob from "../components/match/FirstJob";
import { MobileJobSelect, useJobFilter } from "../components/shell/Navigation";
import PageHead, { Empty } from "../components/ui/PageHead";
import { addDays, DAY, fmtDay, fmtPct, startOfDay } from "../lib/dates";
import { countStatuses, isScanned, matchJob, STATUSES } from "../lib/match";
import { useT } from "../lib/prefs";
import { findCandidate, useDb } from "../lib/store";

const RANGES = [[0, 24], [25, 49], [50, 74], [75, 100]] as const;

export default function OverviewPage() {
  const { t, lang } = useT();
  const db = useDb();
  const { job, companyJobs } = useJobFilter();

  const rows = db.applications.flatMap((app) => {
    const appJob = companyJobs.find((j) => j.id === app.jobId);
    const candidate = findCandidate(db, app.candidateId);
    if (!appJob || !candidate || (job && appJob.id !== job.id)) return [];
    return [{ app, candidate, match: matchJob(candidate, appJob) }];
  });

  const head = <PageHead title={t("ov.title")} subtitle={job?.title ?? t("nav.allJobs")} />;
  if (companyJobs.length === 0) return <>{head}<FirstJob /></>;
  if (rows.length === 0) {
    return (
      <>
        {head}
        <MobileJobSelect />
        <div className="mt-8"><Empty title={t("ov.empty")} hint={t("cand.emptyJobHint")} /></div>
      </>
    );
  }

  const today = startOfDay(Date.now());
  const byDay: Datum[] = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(today, i - 13);
    return {
      label: fmtDay(day, lang),
      tick: (13 - i) % 4 === 0 ? new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "short" }).format(day) : undefined,
      value: rows.filter((r) => startOfDay(r.app.createdAt) === day).length,
    };
  });

  // Taranmamış adayın puanı yoktur; ortalamayı ve dağılımı düşürmez.
  const scored = rows.filter((r) => isScanned(r.candidate));
  const missing = new Map<string, number>();
  for (const { match } of scored) for (const c of match.criteria) if (c.status === "missing") missing.set(c.skill, (missing.get(c.skill) ?? 0) + 1);
  const missingData = [...missing].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);

  const dist: Datum[] = RANGES.map(([lo, hi]) => ({
    label: fmtPct(`${lo}-${hi}`, lang),
    tick: fmtPct(`${lo}-${hi}`, lang),
    value: scored.filter((r) => r.match.score >= lo && r.match.score <= hi).length,
  }));

  // İki ilana başvuran adayın iddiaları bir kez sayılır.
  const people = [...new Map(scored.map((r) => [r.candidate.id, r.candidate])).values()];
  const counts = { verified: 0, partial: 0, missing: 0, unverifiable: 0 };
  for (const p of people) for (const s of STATUSES) counts[s] += countStatuses(p)[s];

  const tiles = [
    { label: t("ov.applications"), value: rows.length, hint: t("ov.lastWeek", { n: rows.filter((r) => Date.now() - r.app.createdAt < 7 * DAY).length }) },
    { label: t("ov.avg"), value: scored.length ? fmtPct(Math.round(scored.reduce((s, r) => s + r.match.score, 0) / scored.length), lang) : "–", hint: t("ov.avgHint", { n: scored.filter((r) => r.match.score >= 70).length }) },
    { label: t("ov.interviews"), value: rows.filter((r) => r.app.interview?.status === "confirmed").length, hint: t("ov.interviewsHint", { n: rows.filter((r) => r.app.interview?.status === "proposed").length }) },
  ];

  return (
    <>
      {head}
      <MobileJobSelect />
      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="glass rounded-[30px] p-6 sm:p-7">
            <p className="text-sm text-soft">{tile.label}</p>
            <p className="mt-6 text-6xl font-light leading-none tracking-[-0.04em] text-fg">{tile.value}</p>
            <p className="mt-4 text-[13px] text-muted">{tile.hint}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <ChartCard title={t("ov.byDay")} hint={t("ov.byDayHint")} head={[t("ov.day"), t("ov.applications")]} rows={byDay}>
          <ColumnChart data={byDay} unit={t("ov.applications").toLocaleLowerCase(lang)} />
        </ChartCard>
        <ChartCard title={t("ov.missing")} hint={t("ov.missingHint")} head={[t("ov.skill"), t("ov.applications")]} rows={missingData}>
          {missingData.length ? <BarList data={missingData} /> : <p className="my-auto text-sm text-muted">{t("ov.missingNone")}</p>}
        </ChartCard>
        <ChartCard title={t("ov.dist")} hint={t("ov.distHint")} head={[t("ov.range"), t("ov.applications")]} rows={dist}>
          <ColumnChart data={dist} unit={t("ov.applications").toLocaleLowerCase(lang)} />
        </ChartCard>
        <ChartCard
          title={t("ov.evidence")}
          hint={t("ov.evidenceHint", { n: people.length })}
          head={[t("ov.status"), t("ev.claims")]}
          rows={STATUSES.map((s) => ({ label: t(`ev.${s}`), value: counts[s] }))}
        >
          <div className="my-auto space-y-6 [&_.evidence-bar]:h-3">
            <EvidenceBar counts={counts} />
            <EvidenceLegend counts={counts} />
          </div>
        </ChartCard>
      </div>
    </>
  );
}
