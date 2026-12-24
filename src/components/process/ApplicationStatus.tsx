import type { Application } from "../../types";
import { fmtSlot } from "../../lib/dates";
import { useT } from "../../lib/prefs";

/** Başvurunun şirket tarafından görünen kısa durumu. */
export function useStatusText() {
  const { t, lang } = useT();
  return (app: Application) => {
    if (app.stage === "rejected") return t("stage.rejected");
    if (app.stage === "offer") return t("inv.offered");
    if (app.interview?.status === "confirmed") return t("inv.confirmed", { slot: fmtSlot(app.interview.chosen!, lang) });
    if (app.interview?.status === "declined") return t("inv.declined");
    if (app.interview) return t("inv.waiting");
    return t(`stage.${app.stage}`);
  };
}
