import { useState, type ReactNode } from "react";
import { setPrefs, usePrefs, useT, type Theme } from "../../lib/prefs";
import type { Lang } from "../../lib/i18n";
import { actions, useDb } from "../../lib/store";
import { SlidingTabs } from "../TransitionsUI";
import GlassDialog from "../ui/GlassDialog";
import { getAccount } from "../../lib/session";

export function LangTabs() {
  const { lang } = usePrefs();
  return (
    <SlidingTabs<Lang>
      activeTab={lang}
      onChange={(v) => setPrefs({ lang: v })}
      tabs={[
        { id: "tr", label: "Türkçe" },
        { id: "en", label: "English" },
      ]}
    />
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-3 sm:grid-cols-[110px_1fr]">
      <span className="text-sm text-soft">{label}</span>
      {children}
    </div>
  );
}

export default function SettingsDialog({ onClose, onTour }: { onClose: () => void; onTour?: () => void }) {
  const { t } = useT();
  const { theme } = usePrefs();
  const { account, tour } = useDb();
  const [reset, setReset] = useState<"idle" | "sure" | "done">("idle");

  return (
    <GlassDialog title={t("nav.settings")} onClose={onClose} width="max-w-lg">
      <div className="space-y-5">
        <Row label={t("set.theme")}>
          <SlidingTabs<Theme>
            activeTab={theme}
            onChange={(v) => setPrefs({ theme: v })}
            tabs={[
              { id: "dark", label: t("set.dark") },
              { id: "light", label: t("set.light") },
            ]}
          />
        </Row>
        <Row label={t("set.language")}>
          <LangTabs />
        </Row>
        <hr className="hairline" />
        {onTour && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-[260px] text-[13px] leading-relaxed text-muted">{t("tour.hint")}</p>
            <button type="button" onClick={onTour} className="btn btn-ghost">{t("tour.start")}</button>
          </div>
        )}
        {account && <p className="text-[13px] leading-relaxed text-muted">{t("acc.stored", { name: account.name })}</p>}
        {!account && !(tour && getAccount()) && <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-[260px] text-[13px] leading-relaxed text-muted">{t("set.dataHint")}</p>
          <button
            type="button"
            disabled={reset === "done"}
            onBlur={() => reset === "sure" && setReset("idle")}
            onClick={() => {
              if (reset === "idle") return setReset("sure");
              actions.reset();
              setReset("done");
            }}
            className="btn btn-ghost"
          >
            {t(reset === "idle" ? "set.reset" : reset === "sure" ? "set.resetConfirm" : "set.resetDone")}
          </button>
        </div>}
      </div>
    </GlassDialog>
  );
}
