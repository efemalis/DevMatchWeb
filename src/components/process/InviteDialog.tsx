import { useState } from "react";
import type { Application } from "../../types";
import { workdayAt } from "../../data/seed";
import { fmtDay, fmtTime, startOfDay } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, busySlots, findCandidate, useDb } from "../../lib/store";
import GlassDialog from "../ui/GlassDialog";

const HOURS: [number, number][] = [[10, 0], [11, 30], [14, 0], [15, 30]];
const MAX_SLOTS = 4;

function nextWorkdays(count: number) {
  const days: number[] = [];
  let day = Date.now();
  while (days.length < count) {
    day = workdayAt(day, 1, 12);
    days.push(startOfDay(day));
  }
  return days;
}

export default function InviteDialog({ app, onClose }: { app: Application; onClose: () => void }) {
  const { t, lang } = useT();
  const db = useDb();
  const [days] = useState(() => nextWorkdays(5));
  const [slots, setSlots] = useState<number[]>([]);
  const [note, setNote] = useState(app.interview?.note ?? "");
  const busy = busySlots(db, app.id);
  const again = app.interview?.status === "declined";

  const pick = (slot: number) =>
    setSlots((prev) => (prev.includes(slot) ? prev.filter((s) => s !== slot) : prev.length < MAX_SLOTS ? [...prev, slot] : prev));

  return (
    <GlassDialog
      title={t(again ? "inv.again" : "inv.title")}
      subtitle={t("inv.subtitle", { name: findCandidate(db, app.candidateId)?.name ?? "" })}
      onClose={onClose}
      width="max-w-xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (slots.length === 0) return;
          actions.invite(app.id, slots, note.trim());
          onClose();
        }}
      >
        <div className="space-y-3">
          {days.map((day) => (
            <div key={day} className="grid items-center gap-x-4 gap-y-2 sm:grid-cols-[110px_1fr]">
              <span className="text-sm text-soft">{fmtDay(day, lang)}</span>
              <div className="grid grid-cols-4 gap-2">
                {HOURS.map(([h, m]) => {
                  const slot = new Date(day).setHours(h, m, 0, 0);
                  const on = slots.includes(slot);
                  const full = !on && slots.length >= MAX_SLOTS;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={busy.has(slot) || full}
                      aria-pressed={on}
                      title={busy.has(slot) ? t("inv.busy") : undefined}
                      aria-label={`${fmtDay(slot, lang)} ${fmtTime(slot, lang)}${busy.has(slot) ? `, ${t("inv.busy")}` : ""}`}
                      onClick={() => pick(slot)}
                      className={`btn px-0 tabular-nums ${on ? "btn-solid" : "btn-ghost"} ${busy.has(slot) ? "line-through" : ""}`}
                    >
                      {fmtTime(slot, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <label className="mt-6 block">
          <span className="mb-2 block text-[13px] text-muted">{t("inv.note")}</span>
          <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("inv.notePh")} className="field block" />
        </label>
        <div className="mt-6 flex items-center justify-between gap-4">
          <span className="text-[13px] text-muted" aria-live="polite">{t("inv.selected", { n: slots.length })}</span>
          <button type="submit" disabled={slots.length === 0} className="btn btn-solid">{t("inv.send")}</button>
        </div>
      </form>
    </GlassDialog>
  );
}

