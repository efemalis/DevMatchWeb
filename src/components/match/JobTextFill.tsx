import { ClipboardPaste } from "lucide-react";
import { useState } from "react";
import { parseStack, type JobForm } from "../../lib/jobForm";
import { readJobText, type JobText } from "../../lib/jobText";
import { useT } from "../../lib/prefs";

/** Hazır ilan metninden formu doldurur; bulunan her teknoloji tek tek açılıp kapatılabilir. */
export default function JobTextFill({ stackInput, onFill }: { stackInput: string; onFill: (patch: Partial<JobForm>) => void }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [found, setFound] = useState<JobText | null>(null);
  const chosen = parseStack(stackInput);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost">
        <ClipboardPaste className="h-4 w-4" />
        {t("jt.open")}
      </button>
    );
  }

  const read = () => {
    const result = readJobText(text);
    setFound(result);
    onFill(result.form);
  };
  const toggle = (skill: string) =>
    onFill({ jobStackInput: (chosen.includes(skill) ? chosen.filter((s) => s !== skill) : [...chosen, skill]).join(", ") });
  const chips = (label: string, skills: string[]) =>
    skills.length > 0 && (
      <div role="group" aria-label={label}>
        <p className="mb-2 text-[13px] text-muted">{label}</p>
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <button key={s} type="button" aria-pressed={chosen.includes(s)} onClick={() => toggle(s)} className="btn btn-ghost h-9 px-3.5">
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  const any = found !== null && found.stack.length + found.nice.length > 0;

  return (
    <div className="fade rounded-[22px] bg-tint/[0.04] p-5">
      <label className="block">
        <span className="mb-2 block text-[13px] text-muted">{t("jt.label")}</span>
        <textarea
          autoFocus
          rows={6}
          maxLength={12000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("jt.ph")}
          className="field block resize-none placeholder:text-muted"
        />
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="button" onClick={read} disabled={!text.trim()} className="btn btn-solid">{t("jt.read")}</button>
        <p role="status" className="min-w-0 flex-1 basis-60 text-[13px] leading-relaxed text-soft">
          {found && t(any ? "jt.done" : "jt.none")}
        </p>
      </div>
      {any && (
        <div className="mt-5 space-y-4">
          {chips(t("jt.must"), found.stack)}
          {chips(t("jt.nice"), found.nice)}
        </div>
      )}
    </div>
  );
}
