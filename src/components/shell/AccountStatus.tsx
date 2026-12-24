import { X } from "lucide-react";
import { useT } from "../../lib/prefs";
import { actions, refresh, signOut, useSync } from "../../lib/store";
import Logo from "../ui/Logo";

/** Hesabın kayıtları gelene kadar gösterilir; sunucu kapalıysa ne yapılacağını söyler. */
export function Connecting() {
  const { t } = useT();
  const { offline } = useSync();
  if (!offline) return <Skeleton />;
  return (
    <main className="relative grid min-h-screen place-items-center px-4">
      <div aria-hidden="true" className="backdrop" />
      <div className="glass rise relative w-full max-w-md rounded-[32px] p-8 text-center">
        <div className="flex justify-center"><Logo /></div>
        <div role="alert">
          <h1 className="mt-8 text-xl font-semibold tracking-tight text-fg">{t("acc.offline")}</h1>
          <p className="mt-2 text-sm leading-relaxed text-soft">{t("acc.offlineHint")}</p>
          <div className="mt-7 flex justify-center gap-2">
            <button type="button" onClick={() => void refresh()} className="btn btn-solid">{t("scan.retry")}</button>
            <button type="button" onClick={signOut} className="btn btn-ghost">{t("nav.logout")}</button>
          </div>
        </div>
      </div>
    </main>
  );
}

const Bar = ({ className }: { className: string }) => <span className={`skeleton block ${className}`} />;

/** Kayıtlar gelirken sayfanın iskeleti; hızlı bağlantıda hiç görünmeden geçer. */
function Skeleton() {
  const { t } = useT();
  return (
    <main className="relative min-h-screen">
      <div aria-hidden="true" className="backdrop" />
      <h1 className="sr-only"><span role="status">{t("acc.loading")}</span></h1>
      <div aria-hidden="true" className="fade [animation-delay:180ms]">
        <div className="glass fixed bottom-5 left-5 top-5 hidden w-[264px] flex-col rounded-[28px] p-7 lg:flex">
          <Logo />
          <div className="mt-14 space-y-7">{["w-3/5", "w-2/5", "w-1/2", "w-1/3", "w-5/12"].map((w) => <Bar key={w} className={`h-3 ${w}`} />)}</div>
        </div>
        <div className="relative max-w-[1920px] px-4 pt-20 sm:px-6 lg:pl-[324px] lg:pr-10 lg:pt-14">
          <Bar className="h-9 w-56 max-w-[60%]" />
          <Bar className="mt-4 h-3 w-40" />
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="glass flex h-[330px] flex-col rounded-[30px] p-6">
                <Bar className="h-5 w-2/5" />
                <Bar className="mt-3 h-3 w-3/5" />
                <Bar className="mt-auto h-14 w-28" />
                <Bar className="mt-7 h-1.5 w-full" />
                <Bar className="mb-10 mt-5 h-3 w-1/2" />
              </div>
            ))}
          </div>
        </div>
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
