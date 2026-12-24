import { BadgeCheck, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ApiError } from "../../lib/api";
import { startGitHub } from "../../lib/githubLogin";
import { useT } from "../../lib/prefs";
import type { Candidate } from "../../types";
import GitHubMark from "../ui/GitHubMark";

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

/** Sahiplik GitHub ile giriş yapılarak kanıtlanır. Bağlı hesaptan başka bir hesap taranmışsa doğrusunu taramayı önerir. */
export function ConnectGitHub({ user, linked, onScan }: { user?: string; linked?: string | null; onScan: () => void }) {
  const { t, lang } = useT();
  const { hash } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState({ busy: false, error: "" });

  useEffect(() => {
    if (hash === "#dogrula") ref.current?.scrollIntoView({ block: "start" });
  }, [hash]);

  const connect = async () => {
    setState({ busy: true, error: "" });
    try {
      await startGitHub("link");
    } catch (e) {
      // Sunucunun açıklaması yalnızca Türkçedir.
      setState({ busy: false, error: (lang === "tr" && e instanceof ApiError && e.message) || t("gh.failed") });
    }
  };

  return (
    <section ref={ref} id="dogrula" className="glass mt-8 flex scroll-mt-6 flex-wrap items-center justify-between gap-x-10 gap-y-5 rounded-[30px] p-6 sm:p-8">
      <div className="max-w-2xl">
        <h2 className="text-lg font-semibold text-fg">{linked ? t("own.otherTitle", { user: linked }) : user ? t("own.title", { user }) : t("own.startTitle")}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{linked ? t("own.otherWhy", { user: user ?? "", linked }) : t("own.why")}</p>
        {state.error && <p role="alert" className="mt-3 text-[13px] text-(--danger)">{state.error}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {linked && <button type="button" onClick={onScan} className="btn btn-solid h-11 px-6">{t("own.scanLinked", { user: linked })}</button>}
        <button type="button" onClick={connect} disabled={state.busy} className={`btn h-11 px-6 ${linked ? "btn-ghost" : "btn-solid"}`}>
          <GitHubMark />
          {t(state.busy ? "gh.opening" : linked ? "own.connectOther" : "own.connect")}
        </button>
      </div>
    </section>
  );
}
