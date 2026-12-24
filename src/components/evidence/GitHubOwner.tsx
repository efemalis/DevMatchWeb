import { BadgeCheck, Copy, ExternalLink, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useT } from "../../lib/prefs";
import { actions } from "../../lib/store";
import type { Candidate } from "../../types";

/** Yalnızca gerçek taramada görünür; örnek profillerin GitHub hesabı yoktur. */
export function OwnerBadge({ candidate, className = "" }: { candidate: Candidate; className?: string }) {
  const { t } = useT();
  if (!candidate.live || candidate.verified === undefined) return null;
  const Icon = candidate.verified ? BadgeCheck : ShieldAlert;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] text-soft ${className}`}>
      <Icon aria-hidden="true" className={`h-4 w-4 shrink-0 ${candidate.verified ? "text-(--tone-strong)" : "text-(--tone-mid)"}`} />
      {t(candidate.verified ? "own.yes" : "own.no")}
    </span>
  );
}

/** Kod yalnızca hesabın sahibinin açabileceği bir gist'te aranır; GitHub şifresi veya izni istenmez. */
export function VerifyOwner({ user, code }: { user: string; code: string }) {
  const { t, lang } = useT();
  const { hash } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<"own.copy" | "rep.copied" | "rep.copyFail">("own.copy");
  const [state, setState] = useState<{ busy: boolean; error: string }>({ busy: false, error: "" });

  useEffect(() => {
    if (hash === "#dogrula") ref.current?.scrollIntoView({ block: "start" });
  }, [hash]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("rep.copied");
    } catch {
      setCopied("rep.copyFail");
    }
    window.setTimeout(() => setCopied("own.copy"), 2000);
  };
  const verify = async () => {
    setState({ busy: true, error: "" });
    const problem = await actions.verifyGitHub();
    // Başarılıysa bu bölüm kalkar. Sunucunun açıklaması yalnızca Türkçedir.
    setState({ busy: false, error: problem === null ? "" : (lang === "tr" && problem) || t("own.failed") });
  };

  const step = "flex gap-4 text-sm leading-relaxed text-soft before:w-4 before:shrink-0 before:text-fg before:content-[counter(adim)] [counter-increment:adim]";
  return (
    <section ref={ref} id="dogrula" className="glass mt-8 scroll-mt-6 rounded-[30px] p-6 sm:p-8">
      <h2 className="text-lg font-semibold text-fg">{t("own.title", { user })}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t("own.why")}</p>
      <ol className="mt-6 space-y-5 [counter-reset:adim]">
        <li className={step}>
          <div className="min-w-0">
            <p>{t("own.step1")}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <code className="rounded-xl bg-tint/[0.06] px-4 py-2 font-mono text-sm text-fg">{code}</code>
              <button type="button" onClick={copy} aria-live="polite" className="btn btn-ghost">
                <Copy aria-hidden="true" className="h-4 w-4" />
                {t(copied)}
              </button>
            </div>
          </div>
        </li>
        <li className={step}>
          <div className="min-w-0">
            <p>{t("own.step2")}</p>
            <a href="https://gist.github.com/" target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-2.5">
              {t("own.open")}
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </li>
        <li className={step}>
          <div className="min-w-0">
            <p>{t("own.step3")}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" onClick={verify} disabled={state.busy} className="btn btn-solid">{t(state.busy ? "own.checking" : "own.verify")}</button>
              {state.error && <p role="alert" className="max-w-md text-[13px] text-(--danger)">{state.error}</p>}
            </div>
          </div>
        </li>
      </ol>
    </section>
  );
}
