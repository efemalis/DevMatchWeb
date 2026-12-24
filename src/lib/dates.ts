import type { Lang } from "./i18n";

const locale = (lang: Lang) => (lang === "tr" ? "tr-TR" : "en-GB");

export const DAY = 86_400_000;

export const fmtDay = (ms: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { weekday: "short", day: "numeric", month: "short" }).format(ms);
export const fmtTime = (ms: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { hour: "2-digit", minute: "2-digit" }).format(ms);
export const fmtSlot = (ms: number, lang: Lang) => `${fmtDay(ms, lang)}, ${fmtTime(ms, lang)}`;
/** Bugün ve dün adıyla, eski günler tarihiyle. */
export const fmtDayLabel = (ms: number, lang: Lang, now = Date.now()) => {
  const days = Math.round((startOfDay(ms) - startOfDay(now)) / DAY);
  if (days !== 0 && days !== -1) return fmtDay(ms, lang);
  const label = new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" }).format(days, "day");
  return label.charAt(0).toLocaleUpperCase(locale(lang)) + label.slice(1);
};
export const fmtMonth = (ms: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { month: "long", year: "numeric" }).format(ms);
/** Ay ve yıl; aralık tek aya sığarsa bir kez yazılır. */
export const fmtSpan = (from: number, to: number, lang: Lang) => {
  const f = new Intl.DateTimeFormat(locale(lang), { month: "short", year: "numeric" });
  const [a, b] = [f.format(from), f.format(to)];
  return a === b ? a : `${a} – ${b}`;
};
/** Yıl başında yıl, diğer aylarda ay adı. */
export const fmtTick = (ms: number, lang: Lang) =>
  new Date(ms).getMonth() === 0 ? String(new Date(ms).getFullYear()) : new Intl.DateTimeFormat(locale(lang), { month: "short" }).format(ms);
export const fmtWeekday = (ms: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { weekday: "short" }).format(ms);

export function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(ms: number, days: number) {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export const fmtDaysAgo = (days: number, lang: Lang) =>
  new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" }).format(days < 30 ? -days : -Math.round(days / 30), days < 30 ? "day" : "month");

/** Türkçede %95, İngilizcede 95%. */
export const fmtPct = (n: number | string, lang: Lang) => (lang === "tr" ? `%${n}` : `${n}%`);

/** "3 gün önce" gibi göreli zaman; bir günden kısaysa saat ve dakikaya iner. */
export function fmtAgo(ms: number, lang: Lang, now = Date.now()) {
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: "auto" });
  const min = Math.round((ms - now) / 60_000);
  if (min === 0) return rtf.format(0, "second");
  if (Math.abs(min) < 60) return rtf.format(min, "minute");
  if (Math.abs(min) < 1440) return rtf.format(Math.round(min / 60), "hour");
  const days = Math.round((startOfDay(ms) - startOfDay(now)) / DAY);
  return Math.abs(days) < 30 ? rtf.format(days, "day") : rtf.format(Math.round(days / 30), "month");
}
