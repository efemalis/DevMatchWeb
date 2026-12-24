import { accountOf, request, type Account, type AuthResponse } from "./api";
import { getAccount } from "./session";

/**
 * GitHub'a gidip dönen akış. `key` yalnızca bu sekmede durur ve adres çubuğuna
 * yazılmaz; başka bir sekmede veya cihazda başlatılmış bir dönüş kabul edilmez.
 */
const FLOW = "devmatch.github";
type Mode = "login" | "register" | "link";
interface Flow {
  key: string;
  mode: Mode;
}

export type GitHubResult = { account: Account } | { ticket: string; login: string } | { linked: string };

/** Başarılıysa sayfa GitHub'a gider; olmazsa ApiError fırlatır. */
export async function startGitHub(mode: Mode): Promise<void> {
  const answer = (await request<{ url: string; key: string }>("POST", `github/${mode === "link" ? "link" : "signin"}/start`, {}, mode === "link" ? getAccount()?.token : undefined))!;
  sessionStorage.setItem(FLOW, JSON.stringify({ key: answer.key, mode } satisfies Flow));
  window.location.assign(answer.url);
}

/** Bekleyen akışı bir kez verir; sayfa yenilenirse aynı kod ikinci kez kullanılmaz. */
export function takeFlow(): Flow | null {
  try {
    const flow = JSON.parse(sessionStorage.getItem(FLOW) ?? "null") as Flow | null;
    sessionStorage.removeItem(FLOW);
    return flow;
  } catch {
    return null;
  }
}

export async function finishGitHub(flow: Flow, code: string, state: string): Promise<GitHubResult> {
  if (flow.mode === "link") {
    const { login } = (await request<{ login: string }>("POST", "github/link/finish", { code, state, key: flow.key }, getAccount()?.token))!;
    return { linked: login };
  }
  const answer = (await request<AuthResponse | { ticket: string; login: string }>("POST", "github/signin/finish", { code, state, key: flow.key, create: flow.mode === "register" }))!;
  return "ticket" in answer ? answer : { account: accountOf(answer) };
}

export const registerWithGitHub = async (ticket: string) => accountOf((await request<AuthResponse>("POST", "github/signin/register", { ticket }))!);
