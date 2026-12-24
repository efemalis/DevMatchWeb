import { ArrowUpRight, Search } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "../../lib/prefs";
import { useDialogKeys } from "../../lib/useDialogKeys";

export interface Command {
  label: string;
  run: () => void;
}

export default function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogKeys(panelRef, onClose);
  const q = query.toLocaleLowerCase("tr");
  const matches = commands.filter((c) => c.label.toLocaleLowerCase("tr").includes(q));

  return createPortal(
    <div onClick={onClose} className="fade fixed inset-0 z-[60] flex items-start justify-center bg-(--scrim) p-4 pt-[14vh]">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("cmd.title")}
        onClick={(e) => e.stopPropagation()}
        className="glass glass-deep rise flex max-h-[62vh] w-full max-w-lg flex-col rounded-[28px] p-3"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            matches[0]?.run();
          }}
          className="flex items-center gap-3 px-3 py-2"
        >
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("cmd.search")}
            aria-label={t("cmd.search")}
            className="w-full bg-transparent py-1.5 text-[15px] text-fg outline-none placeholder:text-muted"
          />
          <kbd className="font-sans text-xs text-faint">Esc</kbd>
        </form>
        <hr className="hairline my-2 shrink-0" />
        <div className="scroll-thin min-h-0 overflow-y-auto">
          {matches.map((c, i) => (
            <button
              key={`${i}:${c.label}`}
              type="button"
              onClick={c.run}
              className="group flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-3 text-left text-sm text-soft transition hover:bg-tint/[0.08] hover:text-fg"
            >
              {c.label}
              <ArrowUpRight className="h-4 w-4 text-faint transition group-hover:text-fg" />
            </button>
          ))}
          {matches.length === 0 && <p className="px-4 py-3 text-sm text-muted">{t("cmd.none")}</p>}
        </div>
      </div>
    </div>,
    document.body
  );
}
