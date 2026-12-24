import { useSyncExternalStore } from "react";
import type { Role } from "../types";

/**
 * Oturum sekmeye özeldir: bir sekmede şirket, diğerinde geliştirici açılabilir.
 * API bağlanınca rol buradan değil JWT'den okunacak.
 */
const KEY = "devmatch.role";
const listeners = new Set<() => void>();

function read(): Role | null {
  try {
    const v = sessionStorage.getItem(KEY);
    return v === "company" || v === "candidate" ? v : null;
  } catch {
    return null;
  }
}

let role = read();

export function setRole(next: Role | null) {
  role = next;
  try {
    if (next) sessionStorage.setItem(KEY, next);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* Depolama kapalıysa oturum yalnızca bellekte kalır. */
  }
  listeners.forEach((l) => l());
}

export const useRole = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => role
  );

export const homeOf = (r: Role) => (r === "company" ? "/adaylar" : "/ilanlar");
