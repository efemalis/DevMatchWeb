import { Check } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { useT } from "../../lib/prefs";
import { SCAN_STAGES, scanProgress } from "../../lib/scan";
import { actions, useDb } from "../../lib/store";
import type { Scan } from "../../types";
import { MatrixLoader } from "../TransitionsUI";

export default function ScanProgress({ scan }: { scan: Scan }) {
  const { t } = useT();
  const { account } = useDb();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);
  const { stage, percent, log } = scanProgress(scan, now);
  const at = SCAN_STAGES.indexOf(stage);

  return (
    <section className="glass rise rounded-[32px] p-6 sm:p-9">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-fg">{t("scan.running", { user: scan.github })}</h2>
          <p className="mt-2 text-sm text-soft">{t("scan.runningHint")}</p>
        </div>
        <button type="button" onClick={actions.cancelScan} className="btn btn-ghost">{t("common.cancel")}</button>
      </div>

      <div className="mt-10 grid grid-cols-1 items-end gap-10 lg:grid-cols-[auto_1fr]">
        <p className="text-[112px] font-light leading-[0.8] tracking-[-0.05em] text-fg tabular-nums">
          {percent}
          <span className="ml-1 align-top text-2xl tracking-normal text-muted">%</span>
        </p>
        <div>
          <div className="meter" role="progressbar" aria-label={t("scan.progress")} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={{ "--tone": "var(--fg)" } as CSSProperties}>
            <i style={{ width: `${percent}%`, transitionDuration: "220ms", transitionTimingFunction: "linear" }} />
          </div>
          <ol className="mt-6 grid gap-3 sm:grid-cols-5">
            {SCAN_STAGES.map((s, i) => (
              <li key={s} aria-current={i === at ? "step" : undefined} className={`flex items-center gap-2.5 text-[13px] sm:items-start ${i === at ? "font-medium text-fg" : i < at ? "text-soft" : "text-faint"}`}>
                <span className="grid h-5 w-5 shrink-0 place-items-center">
                  {i < at ? <Check className="h-4 w-4" /> : i === at ? <MatrixLoader variant="orbit" /> : <span className="h-1.5 w-1.5 rounded-full bg-tint/30" />}
                </span>
                {t(`scan.${s}`)}
              </li>
            ))}
          </ol>
        </div>
      </div>

      <ul className="code scroll-thin mt-9 h-48 overflow-y-auto rounded-[20px] p-5 text-soft" aria-label={t("scan.reads")}>
        {log.map((line, i) => (
          <li key={line} className={`fade break-all ${i === log.length - 1 ? "text-fg" : ""}`}>{line}</li>
        ))}
      </ul>
      <p className="mt-5 text-[13px] text-muted">{t(account ? "acc.scanPrivacy" : scan.live ? "scan.privacy" : scan.replay ? "scan.replay" : "scan.demo")}</p>
    </section>
  );
}
