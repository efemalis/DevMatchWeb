import { useState } from "react";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import { fill, readyTemplates, unfill, type Blanks } from "../../lib/templates";
import type { MessageTemplate } from "../../types";

/** `blanks` verilmezse metin birden çok adaya gider ve boşluklar gönderirken dolar. */
export default function TemplatePicker({ kind, text, max, blanks, onText }: { kind: MessageTemplate["kind"]; text: string; max: number; blanks?: Blanks; onText: (text: string) => void }) {
  const { t, lang } = useT();
  const { templates = [] } = useDb();
  const [id, setId] = useState("");
  const [name, setName] = useState<string | null>(null);
  const own = templates.filter((x) => x.kind === kind);
  const ready = readyTemplates(kind, lang);
  const pick = (next: string) => {
    setId(next);
    const found = [...own, ...ready].find((x) => x.id === next);
    if (found) onText((blanks ? fill(found.text, blanks) : found.text).slice(0, max));
  };
  const save = () => {
    const title = name?.trim();
    if (!title || !text.trim()) return;
    const added: MessageTemplate = { id: Date.now().toString(36), kind, name: title, text: blanks ? unfill(text.trim(), blanks, lang) : text.trim() };
    actions.setTemplates([...templates, added]);
    setId(added.id);
    setName(null);
  };

  return (
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <select value={id} onChange={(e) => pick(e.target.value)} aria-label={t("tpl.pick")} className="select !h-10 min-w-0 flex-1 !px-4 !text-sm">
          <option value="">{t("tpl.pick")}</option>
          {own.length > 0 && <optgroup label={t("tpl.own")}>{own.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>}
          <optgroup label={t("tpl.ready")}>{ready.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
        </select>
        {own.some((x) => x.id === id) && (
          <button type="button" onClick={() => { actions.setTemplates(templates.filter((x) => x.id !== id)); setId(""); }} className="btn btn-ghost">{t("tpl.remove")}</button>
        )}
        {name === null && text.trim() !== "" && own.length < 15 && <button type="button" onClick={() => setName("")} className="btn btn-ghost">{t("tpl.save")}</button>}
      </div>
      {name !== null && (
        <div className="flex gap-2">
          <input
            autoFocus
            value={name}
            maxLength={60}
            aria-label={t("tpl.name")}
            placeholder={t("tpl.name")}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Şablon adını onaylamak mesajı göndermesin.
              save();
            }}
            className="field !h-10 min-w-0 flex-1 !py-0"
          />
          <button type="button" disabled={!name.trim()} onClick={save} className="btn btn-solid">{t("common.save")}</button>
          <button type="button" onClick={() => setName(null)} className="btn btn-ghost">{t("common.cancel")}</button>
        </div>
      )}
    </div>
  );
}
