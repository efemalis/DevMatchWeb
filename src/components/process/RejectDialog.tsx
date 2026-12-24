import { useState } from "react";
import { useT } from "../../lib/prefs";
import { actions, findCandidate, useDb } from "../../lib/store";
import type { Application } from "../../types";
import GlassDialog from "../ui/GlassDialog";

/** Aday sonuçsuz bırakılmaz: karar, istenirse kısa bir mesajla birlikte gider. */
export default function RejectDialog({ app, onClose }: { app: Application; onClose: () => void }) {
  const { t } = useT();
  const db = useDb();
  const [text, setText] = useState<string>(t("rej.default"));
  const name = findCandidate(db, app.candidateId)?.name ?? "";
  const job = db.jobs.find((j) => j.id === app.jobId)?.title ?? "";

  return (
    <GlassDialog title={t("rej.title")} subtitle={t("rej.subtitle", { name, job })} onClose={onClose} width="max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          actions.moveStage(app.id, "rejected");
          actions.sendMessage(app.id, "company", text);
          onClose();
        }}
      >
        <label className="block">
          <span className="mb-2 block text-[13px] text-muted">{t("rej.message")}</span>
          <textarea rows={5} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="field block" />
        </label>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">{t("rej.hint")}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">{t("common.cancel")}</button>
          <button type="submit" className="btn btn-solid">{t("rej.title")}</button>
        </div>
      </form>
    </GlassDialog>
  );
}
