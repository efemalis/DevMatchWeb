import type { Role } from "../types";

/** DevMatch.Api'nin adresi; yayında VITE_API_URL ile değiştirilir. */
export const API_URL = String(import.meta.env.VITE_API_URL ?? "http://localhost:5000").replace(/\/+$/, "");

export interface Account {
  token: string;
  id: string;
  name: string;
  role: Role;
  github: string;
}

/** Hesap ayarlarında değişen bilgiler. */
export interface AccountInfo {
  name: string;
  title: string;
  location: string;
  github: string;
}

/** `status` 0 ise sunucuya hiç ulaşılamadı. */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message = "") {
    super(message);
    this.status = status;
  }
}

/** Gövdesiz cevapta null döner. */
export async function request<T>(method: string, path: string, body?: unknown, token?: string): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/${path}`, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError(0);
  }
  if (res.status === 204) return null;
  const data = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "");
  if (data === null) throw new ApiError(0); // Bu adreste başka bir sunucu çalışıyor.
  return data;
}

export interface AuthResponse {
  token: string;
  user: { id: string; fullName: string; role: "Company" | "Developer"; gitHubUsername: string | null };
}

export const accountOf = ({ token, user }: AuthResponse): Account => ({
  token, id: user.id, name: user.fullName, role: user.role === "Company" ? "company" : "candidate", github: user.gitHubUsername ?? "",
});

const auth = async (path: "login" | "register", body: unknown) => accountOf((await request<AuthResponse>("POST", `auth/${path}`, body))!);

export const login = (email: string, password: string) => auth("login", { email, password });

export const register = (form: { name: string; email: string; password: string; role: Role; github: string }) =>
  auth("register", {
    fullName: form.name,
    email: form.email,
    password: form.password,
    role: form.role === "company" ? 0 : 1,
    gitHubUsername: form.github || null,
  });
