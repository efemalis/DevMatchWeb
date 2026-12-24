import { useState } from "react";
import { fmtSpan, fmtTick } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { groupRows, ticks, timelineOf } from "../../lib/timeline";
import type { Candidate } from "../../types";

/** Aynı aralıkta görülen teknolojiler tek satırda toplanır. Renk anlam taşımaz; aralık her satırda yazar. */
export default function SkillTimeline({ candidate }: { candidate: Candidate }) {
  const { t, lang } = useT();
  const [now] = useState(() => Date.now());
  const rows = timelineOf(candidate, now);
  const head = (
    <>
      <h2 className="text-lg font-semibold text-fg">{t("tl.title")}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
        {t(rows.length ? "tl.hint" : candidate.live && !candidate.timeline ? "tl.rescan" : "tl.empty")}
      </p>
    </>
  );
  if (rows.length === 0) return head;

  const start = Math.min(...rows.map((r) => r.from));
  const span = Math.max(now - start, 1);
  const at = (ms: number) => ((ms - start) / span) * 100;
  const marks = ticks(start, now).filter((m) => at(m) < 94);

  return (
    <>
      {head}
      <div className="relative mt-8">
        {/* Yıl ve ay çizgileri satırların arkasından geçer; geniş ekranda çubukların sütununa oturur. */}
        <div aria-hidden="true" className="absolute inset-y-0 left-0 right-0 text-xs text-muted sm:left-[calc(34%+24px)]">
          {marks.map((m) => (
            <span key={m} className="absolute inset-y-0 border-l border-tint/10" style={{ left: `${at(m)}%` }}>
              <span className="absolute bottom-0 whitespace-nowrap pl-2 leading-none">{fmtTick(m, lang)}</span>
            </span>
          ))}
        </div>
        <ul className="relative space-y-7 pb-10 sm:space-y-6">
          {groupRows(rows, (r) => fmtSpan(r.from, r.to, lang)).map(({ key, from, to, skills, repos }) => (
            <li key={key} className="keep grid items-center gap-x-6 gap-y-3 sm:grid-cols-[34%_1fr]">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-relaxed text-fg">{skills.join("  ·  ")}</p>
                <p className="break-words text-[13px] leading-relaxed text-muted">{repos.join(", ")}</p>
              </div>
              <div>
                <p className="mb-2 text-[13px] text-soft tabular-nums">{key}</p>
                <div aria-hidden="true" className="relative h-1.5">
                  <span className="timeline-bar absolute inset-y-0" style={{ left: `min(${at(from)}%, 100% - 8px)`, width: `max(8px, ${at(to) - at(from)}%)` }} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
