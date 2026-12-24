import { Check, Copy, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { BADGE_FILE, badgeMarkdown, badgeSvg, canBadge } from "../../lib/badge";
import { useT } from "../../lib/prefs";
import type { Candidate } from "../../types";

export default function BadgePanel({ candidate }: { candidate: Candidate }) {
  const { t, lang } = useT();
  const [state, setState] = useState<"bd.copy" | "rep.copied" | "rep.copyFail">("bd.copy");
  const ready = canBadge(candidate);
  const src = useMemo(() => (ready ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(badgeSvg(candidate, lang))}` : ""), [candidate, lang, ready]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(badgeMarkdown(lang));
      setState("rep.copied");
    } catch {
      setState("rep.copyFail");
    }
    window.setTimeout(() => setState("bd.copy"), 2000);
  };

  return (
    <section className="glass mt-5 rounded-[30px] p-6 sm:p-8">
      <h2 className="text-lg font-semibold text-fg">{t("bd.title")}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t(ready ? "bd.hint" : candidate.live ? "bd.empty" : "bd.sample")}</p>
      {ready && (
        <div className="mt-6 grid items-center gap-x-10 gap-y-6 xl:grid-cols-[440px_1fr]">
          <img src={src} alt={t("bd.alt")} width={440} height={112} className="h-auto w-full max-w-[440px]" />
          <div>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-soft marker:text-muted">
              <li>{t("bd.s1", { file: BADGE_FILE })}</li>
              <li>{t("bd.s2", { user: candidate.github })}</li>
              <li>{t("bd.s3")}</li>
            </ol>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={src} download={BADGE_FILE} className="btn btn-solid">
                <Download className="h-4 w-4" />
                {t("bd.download")}
              </a>
              <button type="button" onClick={copy} aria-live="polite" className="btn btn-ghost">
                {state === "rep.copied" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {t(state)}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
