import { Link } from "react-router-dom";
import { suggestions } from "../../lib/growth";
import { useT } from "../../lib/prefs";
import type { Candidate, Job } from "../../types";
import { Section } from "../ui/PageHead";

export default function GrowthPanel({ candidate, job }: { candidate: Candidate; job: Job }) {
  const { t } = useT();
  const list = suggestions(candidate, job);
  return (
    <div id="gelisim" className="glass mt-5 scroll-mt-6 rounded-[30px] p-6 sm:p-8">
      <Section title={t("gr.title")}><p className="-mt-2 max-w-xl text-[13px] leading-relaxed text-muted">{t("gr.hint")}</p></Section>
      {list.length === 0 && <p className="mt-5 text-sm text-soft">{t("gr.none")}</p>}
      <ul className="mt-4">
        {list.map((s) => (
          <li key={s.kind === "skill" ? s.skill : s.signal}>
            <hr className="hairline" />
            <div className="flex items-start gap-6 py-5">
              <p className="w-14 shrink-0 text-3xl font-light leading-none tracking-tight text-fg tabular-nums">
                <span className="sr-only">{t("gr.gain", { n: s.gain })}</span>
                <span aria-hidden="true">+{s.gain}</span>
              </p>
              <div className="min-w-0 text-sm leading-relaxed text-soft">
                <h3 className="font-medium text-fg">{s.kind === "skill" ? s.skill : t(`gr.${s.signal}`)}</h3>
                <p className="mt-0.5">
                  {s.kind === "arch" ? t(`gr.${s.signal}.d`) : t(s.partial ? "gr.partial" : "gr.missing", { skill: s.skill })}
                  {s.kind === "skill" && s.proof && <> {t("gr.proof")} <code className="break-words font-mono text-[13px] text-fg">{s.proof}</code></>}
                </p>
                {s.kind === "skill" && s.claimId && (
                  <Link to={`/kanitlarim?iddia=${s.claimId}`} className="mt-1 inline-block text-[13px] text-muted underline decoration-tint/30 underline-offset-4 hover:text-fg">{t("gr.see")}</Link>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
