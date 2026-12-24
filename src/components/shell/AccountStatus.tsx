import { X } from "lucide-react";
import { useT } from "../../lib/prefs";
import { actions, refresh, signOut, useSync } from "../../lib/store";
import { MatrixLoader } from "../TransitionsUI";
import Logo from "../ui/Logo";

/** Hesabın kayıtları gelene kadar gösterilir; sunucu kapalıysa ne yapılacağını söyler. */
export function Connecting() {
  const { t } = useT();
  const { offline } = useSync();
  return (
    <main className="relative grid min-h-screen place-items-center px-4">
      <div aria-hidden="true" className="backdrop" />
      <div className="glass rise relative w-full max-w-md rounded-[32px] p-8 text-center">
        <div className="flex justify-center"><Logo /></div>
        {offline ? (
          <div role="alert">
            <h1 className="mt-8 text-xl font-semibold tracking-tight text-fg">{t("acc.offline")}</h1>
            <p className="mt-2 text-sm leading-relaxed text-soft">{t("acc.offlineHint")}</p>
            <div className="mt-7 flex justify-center gap-2">
              <button type="button" onClick={() => void refresh()} className="btn btn-solid">{t("scan.retry")}</button>
              <button type="button" onClick={signOut} className="btn btn-ghost">{t("nav.logout")}</button>
            </div>
          </div>
        ) : (
          <div role="status" className="mt-8 flex items-center justify-center gap-3 text-sm text-soft">
            <MatrixLoader variant="orbit" />
            <h1>{t("acc.loading")}</h1>
          </div>
        )}
      </div>
    </main>
  );
}

/** Kaydedilemeyen değişikliği veya kopan bağlantıyı sayfanın üstünde bildirir. */
export function SyncNotice() {
  const { t, lang } = useT();
  const { offline, failed } = useSync();
  if (!offline && !failed) return null;
  return (
    <div role="alert" className="glass glass-deep rise no-print fixed inset-x-3 top-3 z-[80] mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-3 rounded-[22px] py-2.5 pl-5 pr-2.5 text-sm text-fg">
      {/* Sunucunun açıklaması yalnızca Türkçe yazılır. */}
      <p>{offline ? t("acc.lost") : [t("acc.failed"), lang === "tr" && failed?.message].filter(Boolean).join(" ")}</p>
      {!offline && (
        <button type="button" onClick={actions.dismissFailure} aria-label={t("common.close")} className="btn btn-ghost btn-icon !h-8 !w-8 shrink-0"><X className="h-3.5 w-3.5" /></button>
      )}
    </div>
  );
}
