import { useState } from "react";
import { useT } from "../../lib/prefs";

export interface SlotOption {
  key: string;
  label: string;
  busy: boolean;
  past: boolean;
}

/** Adayın önerilen saatlerden birini seçtiği alan; başvurudaki ve mobilden gelen davetlerde ortaktır. */
export default function SlotPicker({ options, onPick, onNone }: { options: SlotOption[]; onPick: (key: string) => Promise<boolean>; onNone: () => void }) {
  const { t } = useT();
  const [picked, setPicked] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // Seçilen saat bu arada dolmuş olabilir.
  const valid = options.some((o) => o.key === picked && !o.busy && !o.past);

  const confirm = async () => {
    if (picked === null || !valid) return;
    setSaving(true);
    setFailed(false);
    const ok = await onPick(picked);
    setSaving(false);
    if (ok) return;
    setFailed(true);
    setPicked(null);
  };

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map(({ key, label, busy, past }) => (
          <button
            key={key}
            type="button"
            disabled={busy || past}
            aria-pressed={picked === key}
            onClick={() => setPicked(key)}
            className={`btn tabular-nums ${picked === key ? "btn-solid" : "btn-ghost"}`}
          >
            {label}
            {(busy || past) && ` (${t(busy ? "inv.busy" : "app.expired")})`}
          </button>
        ))}
      </div>
      {failed && <p role="alert" className="mt-3 text-[13px] text-(--danger)">{t("app.taken")}</p>}
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" disabled={!valid || saving} onClick={confirm} className="btn btn-solid">{t("app.confirm")}</button>
        <button type="button" onClick={onNone} className="btn btn-ghost">{t("app.none")}</button>
      </div>
    </>
  );
}
