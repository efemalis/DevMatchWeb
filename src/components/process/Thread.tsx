import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ME } from "../../data/candidates";
import { fmtSlot } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, isCompanyJob, useDb } from "../../lib/store";
import type { Application, Role } from "../../types";

/** Tek başvurunun yazışması; iki rol de aynı bileşeni kullanır. */
export default function Thread({ app, role }: { app: Application; role: Role }) {
  const { t, lang } = useT();
  const db = useDb();
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const messages = db.messages.filter((m) => m.appId === app.id);
  // Örnek adayların ve diğer şirketlerin demo hesabı yok; gerçek hesapta karşı taraf her zaman yazabilir.
  const silent = !db.account && (role === "company" ? app.candidateId !== ME : !isCompanyJob(db.jobs.find((j) => j.id === app.jobId)));

  useEffect(() => {
    actions.readThread(app.id, role);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [app.id, role, messages.length]);

  const send = () => {
    if (!text.trim()) return;
    actions.sendMessage(app.id, role, text);
    setText("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={listRef} role="log" aria-label={t("msg.title")} tabIndex={0} className="scroll-thin flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto rounded-2xl p-1">
        {messages.length === 0 && <p className="m-auto max-w-xs py-10 text-center text-sm leading-relaxed text-muted">{t("msg.first")}</p>}
        {messages.map((m) => {
          const mine = m.from === role;
          return (
            <div key={m.id} className={`fade max-w-[82%] ${mine ? "self-end" : "self-start"}`}>
              <p className={`whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-sm leading-relaxed ${mine ? "rounded-br-md bg-(--solid) text-(--on-solid)" : "rounded-bl-md bg-tint/[0.1] text-fg"}`}>
                <span className="sr-only">{t(mine ? "msg.you" : "msg.them")}: </span>
                {m.text}
              </p>
              <p className={`mt-1 px-1 text-xs text-muted ${mine ? "text-right" : ""}`}>{fmtSlot(m.at, lang)}</p>
            </div>
          );
        })}
      </div>
      {silent && <p className="mt-3 text-[13px] text-muted">{t("msg.silent")}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-3 flex items-end gap-2"
      >
        <textarea
          rows={1}
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            send();
          }}
          aria-label={t("msg.ph")}
          placeholder={t("msg.ph")}
          className="field block max-h-40 resize-none [field-sizing:content] placeholder:text-muted"
        />
        <button type="submit" disabled={!text.trim()} aria-label={t("msg.send")} className="btn btn-solid btn-icon !h-[46px] !w-[46px]"><ArrowUp className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
