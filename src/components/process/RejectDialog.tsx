import { useState } from "react";
import { COMPANY } from "../../data/seed";
import { useT } from "../../lib/prefs";
import { actions, findCandidate, useDb } from "../../lib/store";
import { fill, readyTemplates, type Blanks } from "../../lib/templates";
import type { Application } from "../../types";
import GlassDialog from "../ui/GlassDialog";
import TemplatePicker from "./TemplatePicker";

/** Aday sonuçsuz bırakılmaz: karar, istenirse kısa bir mesajla birlikte gider. Birden çok adayda her birine kendi adı yazılır. */
export default function RejectDialog({ apps, onClose, onDone }: { apps: Application[]; onClose: () => void; onDone?: () => void }) {
  const { t, lang } = useT();
  const db = useDb();
  const blanksOf = (app: Application): Blanks => ({
    name: findCandidate(db, app.candidateId)?.name ?? "",
    job: db.jobs.find((j) => j.id === app.jobId)?.title ?? "",
    company: db.account?.name ?? COMPANY,
  });
  const one = apps.length === 1 ? blanksOf(apps[0]) : undefined;
  const [text, setText] = useState(() => {
    const first = readyTemplates("reject", lang)[0].text;
    return one ? fill(first, one) : first;
  });
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  return (
    <GlassDialog title={t("rej.title")} subtitle={one ? t("rej.subtitle", { name: one.name, job: one.job }) : t("rej.many", { n: apps.length })} onClose={onClose} width="max-w-xl">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setState("busy");
          const messages = Object.fromEntries(apps.map((a) => [a.id, fill(text.trim(), blanksOf(a))]));
          if (!(await actions.moveMany(apps.map((a) => a.id), "rejected", messages))) return setState("failed");
          onDone?.();
          onClose();
        }}
      >
        <TemplatePicker kind="reject" text={text} max={1000} blanks={one} onText={setText} />
        <label className="block">
          <span className="mb-2 block text-[13px] text-muted">{t("rej.message")}</span>
          <textarea rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="field block" />
        </label>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">{!one && `${t("tpl.blanks")} `}{t("rej.hint")}</p>
        {state === "failed" && <p role="alert" className="mt-3 text-[13px] text-(--danger)">{t("acc.failed")}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">{t("common.cancel")}</button>
          <button type="submit" disabled={state === "busy"} className="btn btn-solid">{one ? t("rej.title") : t("rej.sendMany", { n: apps.length })}</button>
        </div>
      </form>
    </GlassDialog>
  );
}
