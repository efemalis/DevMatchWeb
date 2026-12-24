import { ExternalLink } from "lucide-react";
import { useState, type FormEvent } from "react";
import { fmtAgo } from "../../lib/dates";
import { allClaims, statusOf } from "../../lib/match";
import { useT } from "../../lib/prefs";
import { findSkill, SKILLS } from "../../lib/skills";
import { actions } from "../../lib/store";
import type { Candidate, Claim } from "../../types";
import ConfirmButton from "../ui/ConfirmButton";
import GlassDialog from "../ui/GlassDialog";
import { StatusMark } from "./Status";

const MARK = { verified: "verified", partial: "partial", none: "missing", removed: "unverifiable" } as const;

function DisputeDialog({ skills, onClose }: { skills: string[]; onClose: () => void }) {
  const { t, lang } = useT();
  const [skill, setSkill] = useState(skills[0]);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState({ busy: false, error: "" });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ busy: true, error: "" });
    const problem = await actions.dispute({ skill, url: url.trim(), note: note.trim(), remove: false });
    if (problem === null) return onClose();
    // Sunucunun açıklaması yalnızca Türkçedir.
    setState({ busy: false, error: (lang === "tr" && problem) || t("itz.failed") });
  };
  return (
    <GlassDialog title={t("itz.open")} subtitle={t("itz.subtitle")} onClose={onClose} width="max-w-xl">
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="mb-2 block text-[13px] text-muted">{t("itz.skill")}</span>
          <select value={skill} onChange={(e) => setSkill(e.target.value)} className="select w-full">
            {skills.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-2 block text-[13px] text-muted">{t("itz.url")}</span>
          <input type="url" required maxLength={1000} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/…/blob/main/…" className="field block" />
        </label>
        <label className="block">
          <span className="mb-2 block text-[13px] text-muted">{t("itz.note")}</span>
          <textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="field block" />
        </label>
        <p className="text-[13px] leading-relaxed text-muted">{t("itz.hint")}</p>
        {state.error && <p role="alert" className="text-[13px] text-(--danger)">{state.error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">{t("common.cancel")}</button>
          <button type="submit" disabled={state.busy || !url.trim()} className="btn btn-solid">{t(state.busy ? "itz.checking" : "itz.send")}</button>
        </div>
      </form>
    </GlassDialog>
  );
}

/** Seçili iddianın altında: eksik sonuç için dosya gösterme, koddan yanlış çıkarılanı kaldırma. */
export function DisputeAction({ claim }: { claim: Claim }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const weak = claim.skills.filter((s) => statusOf(claim, s) !== "verified" && findSkill(s));
  const fromCode = claim.id.startsWith("code-");
  if (!weak.length && !fromCode) return null;
  const remove = async () => {
    const problem = await actions.dispute({ skill: claim.skills[0], url: "", note: "", remove: true });
    setError(problem === null ? "" : (lang === "tr" && problem) || t("itz.failed"));
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {weak.length > 0 && <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost">{t("itz.open")}</button>}
      {fromCode && <ConfirmButton onConfirm={remove}>{t("itz.remove")}</ConfirmButton>}
      {error && <p role="alert" className="text-[13px] text-(--danger)">{error}</p>}
      {open && <DisputeDialog skills={weak} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** İtirazların sonucu gizlenmez: şirket ve rapor okuyan da dosyanın geliştiriciden geldiğini görür. */
export function DisputeList({ candidate, own = false }: { candidate: Candidate; own?: boolean }) {
  const { t, lang } = useT();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const list = candidate.disputes ?? [];
  if (!own && !list.length) return null;
  const known = new Set(allClaims(candidate).flatMap((c) => c.skills));
  const withdraw = async (skill: string) => {
    const problem = await actions.withdrawDispute(skill);
    setError(problem === null ? "" : (lang === "tr" && problem) || t("itz.failed"));
  };
  return (
    <section className="glass keep mt-5 rounded-[30px] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold text-fg">{t(own ? "itz.mine" : "itz.theirs")}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">{t(own ? "itz.mineHint" : "itz.theirsHint")}</p>
        </div>
        {own && <button type="button" onClick={() => setAdding(true)} className="btn btn-ghost">{t("itz.add")}</button>}
      </div>
      {error && <p role="alert" className="mt-3 text-[13px] text-(--danger)">{error}</p>}
      {list.length > 0 && (
        <ul className="mt-5">
          {list.map((d, i) => (
            <li key={d.skill}>
              {i > 0 && <hr className="hairline" />}
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-4">
                <div className="flex min-w-0 flex-1 basis-64 gap-3.5">
                  <StatusMark status={MARK[d.result]} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-5 text-fg">{d.skill}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-soft">{t(`itz.r.${d.result}`)} <span className="text-muted">· {fmtAgo(d.at, lang)}</span></p>
                    {d.note && <p className="mt-2 break-words text-sm leading-relaxed text-soft">“{d.note}”</p>}
                    {d.url && (
                      <a href={d.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[13px] text-muted transition hover:text-fg">
                        <span className="break-all">{decodeURI(d.url).replace(/^https:\/\/github\.com\/[^/]+\/([^/]+)\/blob\/[^/]+\//, "$1/")}</span>
                        <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
                {own && (
                  <button type="button" onClick={() => void withdraw(d.skill)} className="btn btn-ghost">
                    {t(d.result === "removed" ? "itz.restore" : "itz.withdraw")}
                    <span className="sr-only">: {d.skill}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {adding && <DisputeDialog skills={SKILLS.map((s) => s.name).filter((s) => !known.has(s))} onClose={() => setAdding(false)} />}
    </section>
  );
}
