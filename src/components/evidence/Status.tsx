import { Check, EyeOff, Minus, Contrast } from "lucide-react";
import type { EvidenceStatus } from "../../types";
import { STATUSES } from "../../lib/match";
import { useT } from "../../lib/prefs";

const ICONS = { verified: Check, partial: Contrast, missing: Minus, unverifiable: EyeOff } as const;
export const markVar = (status: EvidenceStatus) => `var(--st-${status})`;

/** Renk tek başına anlam taşımaz; her durumun ayrı simgesi var. */
export function StatusMark({ status, label }: { status: EvidenceStatus; label?: string }) {
  const Icon = ICONS[status];
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
      className="mark grid h-5 w-5 shrink-0 place-items-center rounded-full"
      style={{ background: `color-mix(in srgb, ${markVar(status)} 24%, transparent)`, color: `color-mix(in srgb, ${markVar(status)} 62%, var(--fg))` }}
    >
      <Icon className="h-3 w-3" strokeWidth={2.8} />
    </span>
  );
}

type Counts = Record<EvidenceStatus, number>;

export function EvidenceBar({ counts }: { counts: Counts }) {
  const { t } = useT();
  const text = STATUSES.map((s) => `${t(`ev.${s}`)}: ${counts[s]}`).join(", ");
  return (
    <div className="evidence-bar" role="img" aria-label={text} title={text}>
      {STATUSES.filter((s) => counts[s] > 0).map((s) => (
        <i key={s} style={{ flex: counts[s], background: markVar(s) }} />
      ))}
    </div>
  );
}

export function EvidenceLegend({ counts }: { counts: Counts }) {
  const { t } = useT();
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-soft">
      {STATUSES.map((s) => (
        <li key={s} className="flex items-center gap-2">
          <StatusMark status={s} />
          {t(`ev.${s}`)}
          <span className="font-medium text-fg tabular-nums">{counts[s]}</span>
        </li>
      ))}
    </ul>
  );
}
