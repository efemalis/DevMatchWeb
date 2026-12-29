import { Search } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export default function PageHead({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · DevMatch`;
  }, [title]);
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
      <div className="min-w-0">
        <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-title sm:text-[44px]">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-soft">{subtitle}</p>}
      </div>
      {children && <div className="flex w-full items-center gap-2 sm:w-auto">{children}</div>}
    </header>
  );
}

export function Empty({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="glass rise rounded-[30px] px-6 py-20 text-center">
      <h2 className="text-lg font-semibold text-title">{title}</h2>
      {hint && <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{hint}</p>}
      {children && <div className="mt-6 flex justify-center">{children}</div>}
    </div>
  );
}

export function SearchField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  // Adres güncellemesi gecikmeli gelir; yazılan metin bu yüzden burada tutulur.
  const [text, setText] = useState(value);
  const sent = useRef(value);
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [value]);

  return (
    <div className="glass flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full px-4 sm:w-72 sm:flex-none">
      <Search className="h-4 w-4 shrink-0 text-muted" />
      <input
        type="search"
        value={text}
        onChange={(e) => {
          sent.current = e.target.value;
          setText(e.target.value);
          onChange(e.target.value);
        }}
        placeholder={label}
        aria-label={label}
        className="w-full min-w-0 bg-transparent text-sm text-fg outline-none placeholder:text-muted"
      />
    </div>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-semibold text-title">{title}</h2>
        {aside && <span className="text-[13px] text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function TagRow({ tags, active, onPick, label }: { tags: string[]; active: string; onPick: (t: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1" role="group" aria-label={label}>
      {tags.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={active === t}
          onClick={() => onPick(t)}
          className={`cursor-pointer border-b py-1.5 text-sm transition ${
            active === t ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
