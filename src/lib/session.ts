import { useSyncExternalStore } from "react";
import type { Role } from "../types";
import type { Account } from "./api";

/**
 * Oturum sekmeye özeldir: bir sekmede şirket, diğerinde geliştirici açılabilir.
 * `account` yoksa örnek verilerle geziliyordur; rol o zaman girişteki seçimdir.
 */
const ROLE = "devmatch.role";
const ACCOUNT = "devmatch.account";
const listeners = new Set<() => void>();

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    /* Depolama kapalıysa oturum yalnızca bellekte kalır. */
  }
}

function readAccount(): Account | null {
  try {
    const a = JSON.parse(read(ACCOUNT) ?? "null") as Account | null;
    return a?.token && (a.role === "company" || a.role === "candidate") ? a : null;
  } catch {
    return null;
  }
}
function readRole(): Role | null {
  const v = read(ROLE);
  return v === "company" || v === "candidate" ? v : null;
}

let account = readAccount();
// Sunum sırasında rol değişir; sayfa yenilenirse hesabın kendi rolüne dönülür.
let role = account?.role ?? readRole();

export const getAccount = () => account;

export function setAccount(next: Account | null) {
  account = next;
  write(ACCOUNT, next && JSON.stringify(next));
  setRole(next?.role ?? null);
}

export function setRole(next: Role | null) {
  role = next;
  write(ROLE, next);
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
