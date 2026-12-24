import { useSyncExternalStore } from "react";
import { translate, type Lang, type MessageKey } from "./i18n";

export type Theme = "dark" | "light";
interface Prefs {
  lang: Lang;
  theme: Theme;
}

const KEY = "devmatch.prefs";
const listeners = new Set<() => void>();

function read(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>;
    return { lang: p.lang === "en" ? "en" : "tr", theme: p.theme === "light" ? "light" : "dark" };
  } catch {
    return { lang: "tr", theme: "dark" };
  }
}

function applyToPage(p: Prefs) {
  document.documentElement.lang = p.lang;
  document.documentElement.dataset.theme = p.theme;
}

let prefs = read();
applyToPage(prefs);

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  applyToPage(prefs);
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* Tercih yalnızca bu oturumda geçerli olur. */
  }
  listeners.forEach((l) => l());
}

window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  prefs = read();
  applyToPage(prefs);
  listeners.forEach((l) => l());
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const usePrefs = () => useSyncExternalStore(subscribe, () => prefs);

export function useT() {
  const { lang } = usePrefs();
  return {
    lang,
    t: (key: MessageKey, params?: Record<string, string | number>) => translate(lang, key, params),
  };
}
