import { X } from "lucide-react";
import { useState } from "react";
import type { Application } from "../../types";
import { workdayAt } from "../../data/seed";
import { fmtDay, fmtSlot, fmtTime, startOfDay } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, busySlots, findCandidate, useDb } from "../../lib/store";
import { COMPANY } from "../../data/seed";
import GlassDialog from "../ui/GlassDialog";
import TemplatePicker from "./TemplatePicker";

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

/** Başvuran adaya davet. */
export default function InviteDialog({ app, onClose }: { app: Application; onClose: () => void }) {
  const db = useDb();
  return (
    <SlotDialog
      name={findCandidate(db, app.candidateId)?.name ?? ""}
      appId={app.id}
      note={app.interview?.note ?? ""}
      job={db.jobs.find((j) => j.id === app.jobId)?.title}
      again={app.interview?.status === "declined"}
      onSend={(slots, note) => actions.invite(app.id, slots, note)}
      onClose={onClose}
    />
  );
}

/** `note` verilmezse not alanı gösterilmez: başvurusuz davette notu saklayacak bir başvuru yoktur. */
export function SlotDialog({ name, appId, job = "", note: initialNote, again = false, onSend, onClose }: {
  name: string;
  appId?: string;
  job?: string;
  note?: string;
  again?: boolean;
  onSend: (slots: number[], note: string) => void;
  onClose: () => void;
}) {
  const { t, lang } = useT();
  const db = useDb();
  const [days] = useState(() => nextWorkdays(5));
  const [slots, setSlots] = useState<number[]>([]);
  const [note, setNote] = useState(initialNote ?? "");
  const [custom, setCustom] = useState("");
  const [customBad, setCustomBad] = useState(false);
  const busy = busySlots(db, appId);

  const pick = (slot: number) =>
    setSlots((prev) => (prev.includes(slot) ? prev.filter((s) => s !== slot) : prev.length < MAX_SLOTS ? [...prev, slot] : prev));

  const grid = new Set(days.flatMap((day) => HOURS.map(([h, m]) => new Date(day).setHours(h, m, 0, 0))));
  const extra = slots.filter((s) => !grid.has(s)).sort((a, b) => a - b);
  const addCustom = () => {
    const slot = new Date(custom).getTime();
    const bad = !(slot > Date.now()) || busy.has(slot);
    setCustomBad(bad);
    if (bad) return;
    if (!slots.includes(slot)) pick(slot);
    setCustom("");
  };

  return (
    <GlassDialog
      title={t(again ? "inv.again" : "inv.title")}
      subtitle={t("inv.subtitle", { name })}
      onClose={onClose}
      width="max-w-xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (slots.length === 0) return;
          onSend(slots, note.trim());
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
        <div className="mt-5 grid items-center gap-x-4 gap-y-2 sm:grid-cols-[110px_1fr]">
          <label htmlFor="baska-saat" className="text-sm text-soft">{t("inv.custom")}</label>
          <div className="flex gap-2">
            <input
              id="baska-saat"
              type="datetime-local"
              value={custom}
              aria-invalid={customBad}
              aria-describedby={customBad ? "baska-saat-hata" : undefined}
              onChange={(e) => {
                setCustom(e.target.value);
                setCustomBad(false);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault(); // Yarım kalan saat daveti göndermesin.
                if (custom && slots.length < MAX_SLOTS) addCustom();
              }}
              className="field !h-10 min-w-0 !rounded-full !py-0"
            />
            <button type="button" disabled={!custom || slots.length >= MAX_SLOTS} onClick={addCustom} className="btn btn-ghost">{t("inv.add")}</button>
          </div>
          {customBad && <p id="baska-saat-hata" role="alert" className="text-[13px] text-(--danger) sm:col-start-2">{t("inv.customBad")}</p>}
          {extra.length > 0 && (
            <div className="flex flex-wrap gap-2 sm:col-start-2">
              {extra.map((slot) => (
                <button key={slot} type="button" onClick={() => pick(slot)} aria-label={t("inv.remove", { slot: fmtSlot(slot, lang) })} className="btn btn-solid tabular-nums">
                  {fmtSlot(slot, lang)}
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>
        {initialNote !== undefined && (
          <div className="mt-6">
          <TemplatePicker kind="invite" text={note} max={300} blanks={{ name, job, company: db.account?.name ?? COMPANY }} onText={setNote} />
          <label className="block">
            <span className="mb-2 block text-[13px] text-muted">{t("inv.note")}</span>
            <textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("inv.notePh")} className="field block" />
          </label>
          </div>
        )}
        <div className="mt-6 flex items-center justify-between gap-4">
          <span className="text-[13px] text-muted" aria-live="polite">{t("inv.selected", { n: slots.length })}</span>
          <button type="submit" disabled={slots.length === 0} className="btn btn-solid">{t("inv.send")}</button>
        </div>
      </form>
    </GlassDialog>
  );
}

