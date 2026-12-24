import { Trash2 } from "lucide-react";
import { useState } from "react";
import { fmtAgo } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import { Section } from "../ui/PageHead";

export default function NotesPanel({ candidateId }: { candidateId: string }) {
  const { t, lang } = useT();
  const notes = useDb().notes.filter((n) => n.candidateId === candidateId);
  const [text, setText] = useState("");
  return (
    <div className="glass rounded-[30px] p-6 sm:p-8">
      <Section title={t("note.title")}><p className="-mt-2 text-[13px] text-muted">{t("note.hint")}</p></Section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          actions.addNote(candidateId, text);
          setText("");
        }}
        className="mt-5"
      >
        <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("note.ph")} placeholder={t("note.ph")} className="field block placeholder:text-muted" />
        <div className="mt-3 flex justify-end">
          <button type="submit" disabled={!text.trim()} className="btn btn-solid">{t("note.add")}</button>
        </div>
      </form>
      <ul className="mt-2">
        {notes.map((n) => (
          <li key={n.id} className="fade">
            <hr className="hairline" />
            <div className="flex items-start gap-4 py-5">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-fg">{n.text}</p>
                <p className="mt-1.5 text-[13px] text-muted">{fmtAgo(n.at, lang)}</p>
              </div>
              <button type="button" onClick={() => actions.removeNote(n.id)} aria-label={`${t("note.remove")}: ${n.text.slice(0, 40)}`} title={t("note.remove")} className="btn btn-ghost btn-icon">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      {notes.length === 0 && <p className="mt-4 text-sm text-muted">{t("note.none")}</p>}
    </div>
  );
}
