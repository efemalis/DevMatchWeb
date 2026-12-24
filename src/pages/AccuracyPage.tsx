import { ExternalLink } from "lucide-react";
import Meter from "../components/ui/Meter";
import PlainPage from "../components/ui/PlainPage";
import { interval, reposOf, TECHNOLOGIES, totals } from "../lib/accuracy";
import { fmtPct } from "../lib/dates";
import { useT } from "../lib/prefs";

const B = totals("B");
const A = totals("A");
/** Tek ondalık: 80'de 67 tam olarak okunsun. */
const pct = (hit: number, total: number) => (hit / total) * 100;

export default function AccuracyPage() {
  const { t, lang } = useT();
  const num = (n: number) => fmtPct(n.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", { maximumFractionDigits: 1 }), lang);
  const figures = [
    { key: "right", hit: B.right, total: B.verified },
    { key: "found", hit: B.found, total: B.present },
  ] as const;

  return (
    <PlainPage title={t("dog.title")} lead={t("dog.lead")}>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {figures.map(({ key, hit, total }) => {
          const [low, high] = interval(hit, total);
          return (
            <section key={key} className="glass rounded-[30px] p-7 sm:p-8">
              <h2 className="text-sm text-soft">{t(`dog.${key}`)}</h2>
              <p className="mt-6 text-6xl font-light tracking-[-0.04em] text-fg tabular-nums">{num(pct(hit, total))}</p>
              <div className="mt-6"><Meter value={pct(hit, total)} /></div>
              <p className="mt-5 text-sm leading-relaxed text-soft">{t(`dog.${key}Hint`, { hit, total })}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("dog.range", { low: fmtPct(low, lang), high: fmtPct(high, lang) })}</p>
            </section>
          );
        })}
      </div>

      <section className="glass mt-5 rounded-[30px] p-7 sm:p-9">
        <h2 className="text-lg font-semibold text-fg">{t("dog.how")}</h2>
        <ol className="mt-5 max-w-2xl list-decimal space-y-3 pl-5 text-sm leading-relaxed text-soft marker:text-muted">
          <li>{t("dog.how1", { n: B.repos })}</li>
          <li>{t("dog.how2")}</li>
          <li>{t("dog.how3", { n: TECHNOLOGIES })}</li>
          <li>{t("dog.how4", { n: B.unsure })}</li>
        </ol>
        <hr className="hairline my-7" />
        <h2 className="text-lg font-semibold text-fg">{t("dog.limits")}</h2>
        <ul className="mt-5 max-w-2xl list-disc space-y-3 pl-5 text-sm leading-relaxed text-soft marker:text-muted">
          <li>{t("dog.limit1")}</li>
          <li>{t("dog.limit2")}</li>
          <li>{t("dog.limit3")}</li>
          <li>{t("dog.limit4", { n: B.partialWrong, total: B.partial })}</li>
        </ul>
      </section>

      <section className="glass mt-5 rounded-[30px] p-7 sm:p-9">
        <h2 className="text-lg font-semibold text-fg">{t("dog.repos")}</h2>
        <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted">{t("dog.reposHint")}</p>
        <ul className="mt-5">
          {reposOf("B").map((r, i) => {
            const wrong = [
              r.verified.wrong.length > 0 && t("dog.wrong", { list: r.verified.wrong.join(", ") }),
              r.missed.length > 0 && t("dog.missed", { list: r.missed.join(", ") }),
              r.partial.wrong.length > 0 && t("dog.partial", { list: r.partial.wrong.join(", ") }),
              r.fixed.length > 0 && t("dog.fixed", { list: r.fixed.join(", ") }),
            ].filter(Boolean);
            return (
              <li key={r.repo}>
                {i > 0 && <hr className="hairline" />}
                <div className="grid gap-x-8 gap-y-1.5 py-4 sm:grid-cols-[minmax(0,5fr)_7fr]">
                  <div className="min-w-0">
                    <a href={`https://github.com/${r.repo}/tree/${r.commit}`} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-fg hover:underline">
                      <span className="break-all">{r.repo}</span>
                      <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" />
                    </a>
                    <p className="mt-0.5 text-[13px] text-muted">{t("dog.count", { lang: r.lang, hit: r.present - r.missed.length, total: r.present })}</p>
                  </div>
                  <div className="space-y-1 text-[13px] leading-relaxed text-soft">
                    {wrong.length ? wrong.map((w) => <p key={String(w)}>{w}</p>) : <p className="text-muted">{t("dog.clean")}</p>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <hr className="hairline" />
        <p className="mt-6 max-w-2xl text-[13px] leading-relaxed text-muted">{t("dog.first", { n: A.repos, right: A.right, verified: A.verified, found: A.found, present: A.present })}</p>
      </section>
    </PlainPage>
  );
}
