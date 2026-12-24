import { LockKeyhole, Trash2 } from "lucide-react";
import { useState } from "react";
import { fmtAgo } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";

export default function NotesPanel({ candidateId }: { candidateId: string }) {
  const { t, lang } = useT();
  const notes = useDb().notes.filter((n) => n.candidateId === candidateId);
  const [text, setText] = useState("");
  const add = () => {
    if (!text.trim()) return;
    actions.addNote(candidateId, text);
    setText("");
  };
  return (
    <div className="glass grid gap-x-12 gap-y-8 rounded-[30px] p-6 sm:p-8 lg:grid-cols-[minmax(280px,5fr)_7fr]">
      <div>
        <h2 className="text-lg font-semibold text-fg">{t("note.title")}</h2>
        <p className="mt-1.5 flex items-start gap-2 text-[13px] leading-5 text-muted">
          <LockKeyhole className="mt-[3px] h-3.5 w-3.5 shrink-0" />
          {t("note.hint")}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="composer mt-6 rounded-[22px] p-2"
        >
          <textarea
            rows={4}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
              e.preventDefault();
              add();
            }}
            aria-label={t("note.ph")}
            placeholder={t("note.ph")}
            className="block max-h-72 w-full resize-none bg-transparent px-3 py-2 text-sm leading-relaxed text-fg outline-none [field-sizing:content] placeholder:text-muted"
          />
          <div className="flex items-center justify-between gap-3 pl-3 pt-2">
            <span className="text-xs text-muted tabular-nums">{text.length > 800 && `${text.length}/1000`}</span>
            <button type="submit" disabled={!text.trim()} className="btn btn-solid h-9">{t("note.add")}</button>
          </div>
        </form>
      </div>

      {notes.length === 0 ? (
        <p className="grid min-h-44 place-items-center rounded-[22px] border border-dashed border-tint/20 px-6 text-center text-sm text-muted">{t("note.none")}</p>
      ) : (
        <ul className="relative space-y-7 self-start border-l border-tint/15 pl-6 lg:mt-1">
          {notes.map((n) => (
            <li key={n.id} className="fade relative">
              <span aria-hidden="true" className="absolute -left-6 top-1.5 h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-fg shadow-[0_0_0_4px_rgb(var(--tint)/0.14)]" />
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] leading-5 text-muted">{fmtAgo(n.at, lang)}</p>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-fg">{n.text}</p>
                </div>
                <button type="button" onClick={() => actions.removeNote(n.id)} aria-label={`${t("note.remove")}: ${n.text.slice(0, 40)}`} title={t("note.remove")} className="btn btn-ghost btn-icon">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
