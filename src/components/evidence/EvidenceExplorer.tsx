import { ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Candidate, Claim } from "../../types";
import { allClaims, countStatuses } from "../../lib/match";
import { useT } from "../../lib/prefs";
import CodeView from "./CodeView";
import { EvidenceBar, EvidenceLegend, StatusMark } from "./Status";

/** CV'deki iddia solda, onu gösteren dosya ve satırlar sağda. */
export default function EvidenceExplorer({ candidate, claimId, action }: { candidate: Candidate; claimId?: string; action?: (claim: Claim) => ReactNode }) {
  const { t } = useT();
  const [picked, setPicked] = useState(claimId ?? allClaims(candidate)[0]?.id);
  const claims = allClaims(candidate);
  const current = claims.find((c) => c.id === picked) ?? claims[0];
  const firstExtra = candidate.extra?.[0]?.id;
  const counts = countStatuses(candidate);

  return (
    <div className="glass overflow-hidden rounded-[30px]">
      <div className="space-y-5 p-6 sm:p-7">
        <EvidenceBar counts={counts} />
        <EvidenceLegend counts={counts} />
      </div>
      <hr className="hairline" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,5fr)_8fr]">
        <ul aria-label={t(candidate.live?.cv === false ? "ev.inCode" : "ev.claims")} className="p-3">
          {claims.map((c) => {
            const active = c.id === current?.id;
            return (
              <li key={c.id}>
                {c.id === firstExtra && <p className="px-4 pb-2 pt-6 text-[13px] text-muted">{t("ev.extra")}</p>}
                <button
                  type="button"
                  aria-expanded={active}
                  onClick={() => setPicked(c.id)}
                  className={`flex w-full cursor-pointer items-start gap-3.5 rounded-[20px] px-4 py-3.5 text-left transition ${
                    active ? "bg-tint/[0.1]" : "hover:bg-tint/[0.05]"
                  }`}
                >
                  <StatusMark status={c.status} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm leading-5 ${active ? "font-medium text-fg" : "text-soft"}`}>{c.text}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">{t(`ev.${c.status}`)}</span>
                  </span>
                  <ChevronRight
                    className={`mt-0.5 h-4 w-4 shrink-0 transition ${active ? "rotate-90 text-fg lg:rotate-0" : "text-faint"}`}
                  />
                </button>
                {active && (
                  <div className="px-1 pb-4 pt-2 lg:hidden">
                    <Proof claim={c} authors={candidate.authors} />
                    {action && <div className="mt-4">{action(c)}</div>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="hidden min-w-0 border-l border-tint/10 p-6 lg:block" aria-live="polite">
          {current && <Proof key={current.id} claim={current} authors={candidate.authors} />}
          {current && action && <div key={`${current.id}-islem`} className="mt-4">{action(current)}</div>}
        </div>
      </div>
    </div>
  );
}

function Proof({ claim, authors }: { claim: Claim; authors: Candidate["authors"] }) {
  const { t } = useT();
  return (
    <div className="fade space-y-4">
      <p className="text-sm leading-relaxed text-soft">
        {t(`ev.${claim.status}.why`)}
        {(claim.status === "partial" || claim.status === "missing") && ` ${t("ev.askInInterview")}`}
      </p>
      {claim.skillStatus && Object.keys(claim.skillStatus).length > 1 && (
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-soft">
          {Object.entries(claim.skillStatus).map(([skill, s]) => (
            <li key={skill} className="flex items-center gap-2"><StatusMark status={s} label={t(`ev.${s}`)} />{skill}</li>
          ))}
        </ul>
      )}
      {claim.snippets.map((s) => (
        <CodeView key={s.repo + s.path} snippet={s} status={claim.status} authors={authors?.[s.repo]} />
      ))}
      {claim.snippets.length === 0 && (
        <div className="grid min-h-44 place-items-center rounded-[20px] border border-dashed border-tint/20 text-sm text-muted">
          {t("ev.noFile")}
        </div>
      )}
    </div>
  );
}
