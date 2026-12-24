import PlainPage from "../components/ui/PlainPage";
import { PRIVACY } from "../data/privacy";
import { useT } from "../lib/prefs";

export default function PrivacyPage() {
  const { t, lang } = useT();
  const i = lang === "tr" ? 0 : 1;
  return (
    <PlainPage title={t("info.privacy")} lead={t("prv.lead")}>
      <div className="glass mt-10 rounded-[30px] p-7 sm:p-10">
        {PRIVACY.map((s, n) => (
          <section key={s.title[0]}>
            {n > 0 && <hr className="hairline my-8" />}
            <h2 className="text-lg font-semibold text-fg">{s.title[i]}</h2>
            {s.items.length === 1 ? (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-soft">{s.items[0][i]}</p>
            ) : (
              <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-5 text-sm leading-relaxed text-soft marker:text-muted">
                {s.items.map((x) => <li key={x[0]}>{x[i]}</li>)}
              </ul>
            )}
          </section>
        ))}
        <hr className="hairline my-8" />
        <p className="max-w-2xl text-[13px] leading-relaxed text-muted">{t("prv.notLegal")}</p>
      </div>
    </PlainPage>
  );
}
