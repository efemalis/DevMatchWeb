import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { setPrefs, useT } from "../../lib/prefs";
import Logo from "./Logo";

/** Girişsiz de açılan bilgi sayfalarının ortak düzeni. */
export default function PlainPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const { t, lang } = useT();
  useEffect(() => {
    document.title = `${title} · DevMatch`;
  }, [title]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="min-h-screen">
      <div aria-hidden="true" className="backdrop" />
      <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="DevMatch"><Logo /></Link>
          <button type="button" onClick={() => setPrefs({ lang: lang === "tr" ? "en" : "tr" })} aria-label={`${lang === "tr" ? "EN" : "TR"}: ${t("cmd.lang")}`} className="btn btn-ghost btn-icon">
            {lang === "tr" ? "EN" : "TR"}
          </button>
        </header>
        <main className="mt-12">
          <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-title sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-soft">{lead}</p>
          {children}
        </main>
        <InfoLinks className="mt-12" />
      </div>
    </div>
  );
}

export function InfoLinks({ className = "" }: { className?: string }) {
  const { t } = useT();
  return (
    <nav aria-label={t("info.links")} className={`flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted ${className}`}>
      <Link to="/dogruluk" className="transition hover:text-fg">{t("info.accuracy")}</Link>
      <Link to="/gizlilik" className="transition hover:text-fg">{t("info.privacy")}</Link>
    </nav>
  );
}
