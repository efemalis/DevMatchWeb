import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../lib/prefs";
import { getAccount, homeOf, setRole } from "../../lib/session";
import { actions, getDb } from "../../lib/store";
import { TOUR_STEPS } from "../../lib/tour";

/** Sunumu başlatır veya adım değiştirir: veri, rol ve sayfa birlikte ayarlanır. */
export function useTour() {
  const navigate = useNavigate();
  const show = (step: number) => {
    setRole(TOUR_STEPS[step].role);
    navigate(TOUR_STEPS[step].path);
  };
  return {
    start: () => {
      actions.startTour();
      show(getDb().tour?.step ?? 0);
    },
    go: (step: number) => {
      if (!TOUR_STEPS[step]) return;
      actions.goTour(step);
      show(step);
    },
    end: () => {
      // Sunumdan çıkınca hesap kendi rolüne döner.
      const role = getAccount()?.role ?? TOUR_STEPS[getDb().tour?.step ?? 0].role;
      actions.endTour();
      setRole(role);
      navigate(homeOf(role));
    },
  };
}

export default function TourBar({ step }: { step: number }) {
  const { t } = useT();
  const { go, end } = useTour();
  const current = TOUR_STEPS[step];
  const last = step === TOUR_STEPS.length - 1;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.altKey || e.ctrlKey || e.metaKey || el.closest?.("input, textarea, select, [role=tablist], [role=dialog]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") go(step + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(step - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (!current.anchor) return;
    // Sayfa başa alındıktan ve giriş animasyonu oturduktan sonra kaydırılır.
    const timer = window.setTimeout(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(current.anchor!)?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [current]);

  return (
    <section aria-label={t("tour.label")} className="glass glass-deep rise no-print fixed inset-x-3 bottom-[92px] z-40 rounded-[26px] p-4 pl-5 sm:p-5 sm:pl-7 lg:bottom-5 lg:left-[324px] lg:right-10">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="min-w-0 flex-1 basis-72" aria-live="polite">
          <p className="text-[13px] text-muted">
            {t("tour.step", { n: step + 1, total: TOUR_STEPS.length })} · {t(current.role === "company" ? "au.company" : "au.dev")}
          </p>
          <p className="mt-0.5 text-[17px] font-semibold tracking-tight text-fg">{t(current.title)}</p>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-soft">{t(current.text)}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} aria-label={t("common.back")} className="btn btn-ghost btn-icon !h-10 !w-10"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => (last ? end() : go(step + 1))} className="btn btn-solid">
            {t(last ? "tour.finish" : "tour.next")}
            {!last && <ChevronRight className="h-4 w-4" />}
          </button>
          {!last && <button type="button" onClick={end} aria-label={t("tour.exit")} title={t("tour.exit")} className="btn btn-ghost btn-icon !h-10 !w-10"><X className="h-4 w-4" /></button>}
        </div>
      </div>
      <div aria-hidden="true" className="mt-4 flex gap-1">
        {TOUR_STEPS.map((s, i) => <i key={s.title} className={`h-[3px] flex-1 rounded-full ${i <= step ? "bg-fg" : "bg-tint/20"}`} />)}
      </div>
    </section>
  );
}
