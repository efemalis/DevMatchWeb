import { beforeEach, expect, it, vi } from "vitest";
import { finishGitHub, takeFlow } from "./githubLogin";

const FLOW = { key: "anahtar", mode: "login" as const };
beforeEach(() => sessionStorage.clear());

it("bekleyen akış bir kez kullanılır", () => {
  expect(takeFlow()).toBeNull();
  sessionStorage.setItem("devmatch.github", JSON.stringify(FLOW));
  expect(takeFlow()).toEqual(FLOW);
  expect(takeFlow()).toBeNull();
});

it("girişte yeni kişi için hesap açılmaz, önce sorulur", async () => {
  const sent = vi.fn((..._: unknown[]) => Promise.resolve(new Response(JSON.stringify({ ticket: "bilet", login: "efemalis" }))));
  vi.stubGlobal("fetch", sent);
  expect(await finishGitHub(FLOW, "kod", "durum")).toEqual({ ticket: "bilet", login: "efemalis" });
  expect(JSON.parse((sent.mock.calls[0][1] as RequestInit).body as string)).toEqual({ code: "kod", state: "durum", key: "anahtar", create: false });
});
