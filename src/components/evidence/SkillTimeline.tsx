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
  const marks = ticks(start, now);

  return (
    <>
      {head}
      <ul className="mt-7 space-y-6">
        {groupRows(rows, (r) => fmtSpan(r.from, r.to, lang)).map(({ key, from, to, skills, repos }) => (
          <li key={key} className="keep">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="min-w-0 text-sm font-medium leading-relaxed text-fg">{skills.join("  ·  ")}</p>
              <p className="text-[13px] text-soft tabular-nums">{key}</p>
            </div>
            <div aria-hidden="true" className="relative mt-2.5 h-2 rounded-[4px] bg-tint/[0.08]">
              <span className="timeline-bar absolute inset-y-0 rounded-[4px]" style={{ left: `min(${at(from)}%, 100% - 6px)`, width: `max(6px, ${at(to) - at(from)}%)` }} />
            </div>
            <p className="mt-2 text-[13px] text-muted">{repos.join(", ")}</p>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="relative mt-4 h-6 border-t border-tint/15 text-xs text-muted">
        {marks.filter((m) => at(m) < 92).map((m) => (
          <span key={m} className="absolute top-0 whitespace-nowrap border-l border-tint/25 pl-1.5 pt-1.5 leading-none" style={{ left: `${at(m)}%` }}>{fmtTick(m, lang)}</span>
        ))}
      </div>
    </>
  );
}
