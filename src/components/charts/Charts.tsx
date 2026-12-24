import { useState, type ReactNode } from "react";
import { useT } from "../../lib/prefs";

export interface Datum {
  label: string;
  /** Eksende gösterilecek kısa ad; boşsa eksende yazmaz. */
  tick?: string;
  value: number;
}

/** Her grafiğin altında aynı verinin tablosu bulunur. */
export function ChartCard({ title, hint, head, rows, children }: { title: string; hint: string; head: [string, string]; rows: Datum[]; children: ReactNode }) {
  const { t } = useT();
  return (
    <section className="glass flex flex-col rounded-[30px] p-6 sm:p-7">
      <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
      <p className="mt-0.5 text-[13px] text-muted">{hint}</p>
      <div className="flex flex-1 flex-col justify-end pt-7">{children}</div>
      <details className="mt-5 text-[13px] text-muted">
        <summary className="cursor-pointer transition hover:text-fg">{t("common.tableView")}</summary>
        <table className="mt-3 w-full text-left">
          <thead>
            <tr><th className="pb-1.5 font-medium">{head[0]}</th><th className="pb-1.5 text-right font-medium">{head[1]}</th></tr>
          </thead>
          <tbody className="text-soft">
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-tint/10"><td className="py-1.5">{r.label}</td><td className="text-right tabular-nums">{r.value}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function niceMax(max: number) {
  return [2, 4, 6, 8, 10, 20, 40, 60, 100].find((n) => n >= max) ?? max;
}

export function ColumnChart({ data, unit }: { data: Datum[]; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  return (
    <div className="grid grid-cols-[20px_1fr] gap-x-3" aria-hidden="true">
      <div className="relative h-44 text-right text-xs text-faint tabular-nums">
        {[max, max / 2, 0].map((v) => (
          <span key={v} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(v / max) * 100}%` }}>{v}</span>
        ))}
      </div>
      <div className="relative h-44">
        {[1, 0.5, 0].map((f) => (
          <span key={f} className={`absolute inset-x-0 h-px ${f ? "bg-tint/[0.08]" : "bg-tint/25"}`} style={{ bottom: `${f * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex">
          {data.map((d, i) => (
            <div key={d.label} className="relative flex flex-1 items-end justify-center" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              <span
                className="w-full max-w-6 rounded-t-[4px] bg-fg transition-opacity"
                style={{ height: `${(d.value / max) * 100}%`, margin: "0 12%", opacity: hover === null ? 0.78 : hover === i ? 1 : 0.32 }}
              />
              {hover === i && (
                <span
                  className={`pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-(--solid) px-3 py-1.5 text-xs font-medium text-(--on-solid) ${i < 2 ? "left-0" : i > data.length - 3 ? "right-0" : ""}`}
                  style={{ bottom: `calc(${(d.value / max) * 100}% + 8px)` }}
                >
                  {d.label}: {d.value} {unit}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <span />
      <div className="mt-2 flex text-center text-xs text-muted">
        {data.map((d) => (
          <span key={d.label} className="relative h-4 flex-1">
            <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.tick}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Değer her çubuğun ucunda yazdığı için eksen ve ipucu gerekmez. */
export function BarList({ data }: { data: Datum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="my-auto space-y-4" aria-hidden="true">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[96px_1fr] items-center gap-3 text-[13px]">
          <span className="truncate text-soft">{d.label}</span>
          <span className="flex items-center gap-2.5">
            <span className="h-3 rounded-r-[4px] bg-fg/80" style={{ width: `calc((100% - 28px) * ${d.value / max})` }} />
            <span className="text-fg tabular-nums">{d.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
