import { Plus } from "lucide-react";
import { useT } from "../../lib/prefs";
import { useShellOutlet } from "../shell/Shell";
import { Empty } from "../ui/PageHead";

/** Hiç ilanı olmayan şirketin sayfalarında, filtre veya boş sütun yerine ilk adım gösterilir. */
export default function FirstJob() {
  const { t } = useT();
  const { openJobForm } = useShellOutlet();
  return (
    <div className="mt-8">
      <Empty title={t("job.startTitle")} hint={t("job.startHint")}>
        <button type="button" onClick={() => openJobForm()} className="btn btn-solid">
          <Plus className="h-4 w-4" />
          {t("nav.newJob")}
        </button>
      </Empty>
    </div>
  );
}
