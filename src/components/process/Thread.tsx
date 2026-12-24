import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ME } from "../../data/candidates";
import { fmtDayLabel, fmtTime, startOfDay } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, isCompanyJob, useDb } from "../../lib/store";
import type { Application, Role } from "../../types";

/** Aynı kişinin bu süre içinde yazdıkları tek saatle, bitişik gösterilir. */
const GROUP_MS = 5 * 60_000;

/** Tek başvurunun yazışması; iki rol de aynı bileşeni kullanır. */
export default function Thread({ app, role }: { app: Application; role: Role }) {
  const { t, lang } = useT();
  const db = useDb();
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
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
  const suggest = (line: string) => {
    setText(line);
    fieldRef.current?.focus();
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={listRef} role="log" aria-label={t("msg.title")} tabIndex={0} className="scroll-thin flex min-h-0 flex-1 flex-col overflow-y-auto rounded-2xl p-1">
        {messages.length === 0 && (
          <div className="m-auto w-full max-w-sm py-8 text-center">
            <p className="text-sm leading-relaxed text-muted">{t("msg.first")}</p>
            <ul className="mt-5 space-y-2">
              {([1, 2] as const).map((n) => {
                const line = t(`msg.${role}.${n}`);
                return (
                  <li key={n}>
                    <button type="button" onClick={() => suggest(line)} className="w-full cursor-pointer rounded-[18px] bg-tint/[0.06] px-4 py-3 text-left text-[13px] leading-relaxed text-soft transition hover:bg-tint/[0.12] hover:text-fg">{line}</button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.from === role;
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const newDay = !prev || startOfDay(prev.at) !== startOfDay(m.at);
          const joined = !newDay && prev.from === m.from && m.at - prev.at < GROUP_MS;
          const last = !next || next.from !== m.from || next.at - m.at >= GROUP_MS || startOfDay(next.at) !== startOfDay(m.at);
          return (
            <div key={m.id} className="flex flex-col">
              {newDay && (
                <p className="flex items-center gap-4 pb-4 pt-5 text-xs text-muted first:pt-2">
                  <span className="hairline flex-1" />
                  {fmtDayLabel(m.at, lang)}
                  <span className="hairline flex-1" />
                </p>
              )}
              <div className={`fade max-w-[82%] ${mine ? "self-end" : "self-start"} ${joined ? "mt-1" : newDay ? "" : "mt-4"}`}>
                <p className={`whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-sm leading-relaxed ${mine ? "bg-(--solid) text-(--on-solid)" : "bg-tint/[0.1] text-fg"} ${last ? (mine ? "rounded-br-md" : "rounded-bl-md") : ""}`}>
                  <span className="sr-only">{t(mine ? "msg.you" : "msg.them")}: </span>
                  {m.text}
                </p>
                {last && <p className={`mt-1.5 px-1 text-xs text-muted tabular-nums ${mine ? "text-right" : ""}`}>{fmtTime(m.at, lang)}</p>}
              </div>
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
        className="composer mt-3 flex items-end gap-2 rounded-[24px] p-1.5"
      >
        <textarea
          ref={fieldRef}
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
          className="block max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3.5 py-2 text-sm leading-relaxed text-fg outline-none [field-sizing:content] placeholder:text-muted"
        />
        <button type="submit" disabled={!text.trim()} aria-label={t("msg.send")} className="btn btn-solid btn-icon !h-[38px] !w-[38px]"><ArrowUp className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
