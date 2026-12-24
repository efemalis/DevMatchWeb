import { BookmarkPlus, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useT } from "../../lib/prefs";
import { MAX_SEARCHES, searchLabel, searchOf } from "../../lib/savedSearch";
import { actions, useDb } from "../../lib/store";

export default function SavedSearches() {
  const { t, lang } = useT();
  const { searches = [] } = useDb();
  const [params, setParams] = useSearchParams();
  const now = searchOf(params);
  const canSave = now !== "" && searches.length < MAX_SEARCHES && !searches.some((s) => s.query === now);
  if (!canSave && searches.length === 0) return null;
  return (
    <div role="group" aria-label={t("srch.title")} className="mt-4 flex flex-wrap items-center gap-2">
      {searches.length > 0 && <span className="mr-1 text-[13px] text-muted">{t("srch.title")}</span>}
      {searches.map((s) => {
        const label = searchLabel(s.query, lang);
        const on = s.query === now;
        return (
          <span key={s.id} className="flex items-center">
            <button type="button" aria-pressed={on} onClick={() => setParams(on ? {} : new URLSearchParams(s.query))} className="btn btn-ghost h-9">{label}</button>
            <button type="button" aria-label={t("srch.remove", { name: label })} onClick={() => actions.setSearches(searches.filter((x) => x.id !== s.id))} className="grid h-9 w-8 cursor-pointer place-items-center rounded-full text-muted transition hover:text-fg">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        );
      })}
      {canSave && (
        <button type="button" onClick={() => actions.setSearches([...searches, { id: Date.now().toString(36), query: now }])} className="btn btn-ghost h-9">
          <BookmarkPlus className="h-4 w-4" />
          {t("srch.save")}
        </button>
      )}
    </div>
  );
}
