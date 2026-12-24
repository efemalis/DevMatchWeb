import type { CSSProperties } from "react";
import type { Job, Weights } from "../../types";
import { DEFAULT_WEIGHTS } from "../../lib/match";
import { useT } from "../../lib/prefs";
import { actions } from "../../lib/store";

const FIELDS: { key: keyof Weights; min: number; max: number }[] = [
  { key: "lang", min: 10, max: 80 },
  { key: "arch", min: 10, max: 80 },
  { key: "act", min: 5, max: 60 },
];

export default function WeightsPanel({ job }: { job: Job }) {
  const { t } = useT();
  return (
    <div className="glass rise mt-5 grid items-end gap-x-10 gap-y-5 rounded-[28px] p-6 sm:p-7 md:grid-cols-[1fr_1fr_1fr_auto]">
      {FIELDS.map(({ key, min, max }) => (
        <label key={key} className="block">
          <span className="mb-2 flex items-baseline justify-between text-[13px] text-soft">
            {t(`w.${key}`)}
            <span className="text-xl font-light text-fg tabular-nums">{job.weights[key]}</span>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            value={job.weights[key]}
            onChange={(e) => actions.setWeights(job.id, { ...job.weights, [key]: Number(e.target.value) })}
            className="slider"
            style={{ "--fill": `${((job.weights[key] - min) / (max - min)) * 100}%` } as CSSProperties}
          />
        </label>
      ))}
      <button type="button" onClick={() => actions.setWeights(job.id, DEFAULT_WEIGHTS)} className="btn btn-ghost h-9">
        {t("w.reset")}
      </button>
    </div>
  );
}
