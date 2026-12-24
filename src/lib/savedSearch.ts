import type { Lang } from "./i18n";
import { translate } from "./i18n";
import { fmtPct } from "./dates";
import { GOOD_MATCH } from "./match";

const KEYS = ["q", "tag", "remote", "high", "saved"] as const;
export const MAX_SEARCHES = 12;

/** Aynı süzgeçler hangi sırayla seçilirse seçilsin aynı metni verir. */
export function searchOf(params: URLSearchParams): string {
  const out = new URLSearchParams();
  for (const k of KEYS) {
    const v = params.get(k)?.trim();
    if (v) out.set(k, v);
  }
  return out.toString();
}

export function searchLabel(query: string, lang: Lang): string {
  const p = new URLSearchParams(query);
  return [
    p.get("q") && `“${p.get("q")}”`,
    p.get("tag"),
    p.has("remote") && translate(lang, "job.remote"),
    p.has("high") && translate(lang, "srch.high", { score: fmtPct(GOOD_MATCH, lang) }),
    p.has("saved") && translate(lang, "job.saved"),
  ].filter(Boolean).join(" · ");
}
