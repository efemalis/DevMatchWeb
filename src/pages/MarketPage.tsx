import { Link } from "react-router-dom";
import { StatusMark } from "../components/evidence/Status";
import { ChartCard } from "../components/charts/Charts";
import PageHead, { Empty } from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { useAllJobs } from "../lib/externalJobs";
import { marketOf } from "../lib/market";
import { useT } from "../lib/prefs";
import { findCandidate, useDb } from "../lib/store";

const SHOWN = 12;
const jobsWith = (skill: string) => `/ilanlar?tag=${encodeURIComponent(skill)}`;

export default function MarketPage() {
  const { t } = useT();
  const db = useDb();
  const { jobs, loading } = useAllJobs();
  const scanned = Boolean(db.scan?.done);
  const market = marketOf(jobs, findCandidate(db, ME)!);
  const top = market.demand.slice(0, SHOWN);
  const next = market.unlocks.slice(0, 4);
  const max = top[0]?.jobs ?? 1;

  return (
    <>
      <PageHead title={t("mk.title")} subtitle={t("mk.subtitle", { n: market.jobs, c: market.companies })} />
      {loading && <p role="status" className="mt-6 text-sm text-muted">{t("job.loading")}</p>}
      {!loading && top.length === 0 && <div className="mt-8"><Empty title={t("job.noneTitle")} hint={t("job.noneHint")} /></div>}
      {!loading && top.length > 0 && (
        <div className="mt-8 grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
          <ChartCard
            title={t("mk.demand")}
            hint={t(scanned ? "mk.demandHint" : "mk.demandPlain")}
            head={[t("mk.tech"), t("mk.jobs")]}
            rows={market.demand.map((d) => ({ label: d.skill, value: d.jobs }))}
          >
            <ul className="space-y-1">
              {top.map((d) => (
                <li key={d.skill}>
                  <Link to={jobsWith(d.skill)} className="-mx-3 flex items-center gap-3 rounded-2xl px-3 py-2 text-[13px] transition hover:bg-tint/[0.08]">
                    {scanned && <StatusMark status={d.status} label={t(`ev.${d.status}`)} />}
                    <span className="w-24 shrink-0 truncate text-sm text-fg sm:w-32">{d.skill}</span>
                    <span aria-hidden="true" className="min-w-0 flex-1">
                      <span className="block h-3 rounded-r-[4px] bg-fg/80" style={{ width: `${(d.jobs / max) * 100}%` }} />
                    </span>
                    <span className="w-14 shrink-0 text-right text-soft tabular-nums">{t("mk.jobCount", { n: d.jobs })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </ChartCard>

          {!scanned ? (
            <section className="glass rounded-[30px] p-6 sm:p-7">
              <h2 className="text-[15px] font-semibold text-fg">{t("mk.next")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-soft">{t("job.scanFirst")}</p>
              <Link to="/kanitlarim" className="btn btn-solid mt-6">{t("job.scanCta")}</Link>
            </section>
          ) : (
            <div className="space-y-5">
              <section className="glass rounded-[30px] p-6 sm:p-7">
                <h2 className="text-[15px] font-semibold text-fg">{t("mk.matching")}</h2>
                <p className="mt-0.5 text-[13px] text-muted">{t("mk.matchingHint")}</p>
                <div className="mt-8 flex items-end justify-between gap-4">
                  <p className="text-[64px] font-light leading-[0.8] tracking-[-0.04em] text-fg tabular-nums">{market.matching}</p>
                  {market.matching > 0 && <Link to="/ilanlar?high=1" className="btn btn-ghost">{t("mk.see")}</Link>}
                </div>
              </section>
              <section className="glass rounded-[30px] p-6 sm:p-7">
                <h2 className="text-[15px] font-semibold text-fg">{t("mk.next")}</h2>
                <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{t(next.length ? "mk.nextHint" : "mk.allDone")}</p>
                <ol className="mt-5">
                  {next.map((d) => (
                    <li key={d.skill} className="border-t border-tint/10 first:border-0">
                      <Link to={jobsWith(d.skill)} className="-mx-3 flex items-center gap-4 rounded-2xl px-3 py-3.5 transition hover:bg-tint/[0.08]">
                        <StatusMark status={d.status} label={t(`ev.${d.status}`)} />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-fg">{d.skill}</span>
                          <span className="block text-[13px] text-muted">
                            {t("mk.asked", { n: d.jobs })}
                            {d.opens > 0 && ` · ${t("mk.opens", { n: d.opens })}`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          )}
        </div>
      )}
    </>
  );
}
