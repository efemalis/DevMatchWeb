import type { CSSProperties } from "react";
import { toneVar } from "../../lib/match";

export default function Meter({ value }: { value: number }) {
  return (
    <div className="meter" style={{ "--tone": toneVar(value) } as CSSProperties}>
      <i style={{ width: `${value}%` }} />
    </div>
  );
}
