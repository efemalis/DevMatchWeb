import type { CSSProperties, ReactNode } from "react";
import { toneVar } from "../../lib/match";
import { SpinningCounter } from "../TransitionsUI";

export default function ScoreWell({ label, score, children }: { label: string; score: number; children?: ReactNode }) {
  return (
    <div className="score-well flex flex-col p-7" style={{ "--tone": toneVar(score) } as CSSProperties}>
      <p className="relative text-sm text-soft">{label}</p>
      <div className="relative mt-auto flex items-start pt-10 text-[104px] font-light leading-none tracking-[-0.04em] text-fg">
        <SpinningCounter value={score.toString()} />
        <span className="ml-1 mt-4 text-2xl font-normal tracking-normal text-soft">%</span>
      </div>
      {children && <div className="relative mt-6 text-sm leading-relaxed text-soft">{children}</div>}
    </div>
  );
}
