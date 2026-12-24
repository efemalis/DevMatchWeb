import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAccount, setAccount } from "./session";
import { actions, getDb, openAccount, refresh, signOut } from "./store";

const ACCOUNT = { token: "jeton", id: "u1", name: "Deneme Aday", role: "candidate" as const, github: "ornek" };
const JOB = { id: "j1", title: "Backend", company: "Örnek", location: "", workMode: "", summary: "", stack: ["C#"], requirements: [], createdAt: 1 };

/** Sunucunun yerine geçer: `down` ulaşılamaz, `status` hata döndürür. */
const server = { savedJobs: [] as string[], down: false, status: 200, calls: [] as string[] };

function answer(status: number, body?: unknown) {
  return Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));
}

beforeEach(async () => {
  Object.assign(server, { savedJobs: [], down: false, status: 200, calls: [] });
  localStorage.clear();
  vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.replace("/api/web/", "");
    server.calls.push(`${init.method} ${path}`);
    if (server.down) return Promise.reject(new TypeError("fetch failed"));
    if (server.status !== 200) return answer(server.status, { message: "Kaydedilemedi" });
    if (path !== "state") {
      if (path.startsWith("saved/")) server.savedJobs = ["j1"];
      return answer(204);
    }
    return answer(200, {
      rev: "1",
      db: {
        version: 2, account: { id: "u1", name: "Deneme Aday", role: "candidate", github: "ornek" }, candidates: [], jobs: [JOB], applications: [],
        savedCandidates: [], savedJobs: server.savedJobs, notices: [], publicProfile: false, notes: [], messages: [],
      },
    });
  });
  setAccount(ACCOUNT);
  openAccount();
  await vi.waitFor(() => expect(getDb().jobs).toHaveLength(1));
});
afterEach(() => {
  signOut();
  vi.unstubAllGlobals();
});

describe("hesapla kullanım", () => {
  it("değişikliği sunucuya yazar, tarayıcıya hesap verisi bırakmaz", async () => {
    actions.toggleSavedJob("j1");
    expect(getDb().savedJobs).toEqual(["j1"]);
    await vi.waitFor(() => expect(server.savedJobs).toEqual(["j1"]));
    expect(server.calls).toContain("PUT saved/j1");
    expect(localStorage.getItem("devmatch.db")).toBeNull();
  });

  it("kayıt reddedilirse sunucudaki hale döner", async () => {
    server.status = 409;
    actions.toggleSavedJob("j1");
    expect(getDb().savedJobs).toEqual(["j1"]);
    await vi.waitFor(() => expect(server.calls.at(-1)).toBe("GET state"));
    server.status = 200;
    await refresh();
    expect(getDb().savedJobs).toEqual([]);
  });

  it("bağlantı kopunca ekrandaki veriyi ve oturumu korur", async () => {
    server.down = true;
    await refresh();
    expect(getDb().jobs).toHaveLength(1);
    expect(getAccount()).not.toBeNull();
  });

  it("oturum süresi dolunca çıkış yapar", async () => {
    server.status = 401;
    await refresh();
    expect(getAccount()).toBeNull();
    expect(getDb().account).toBeUndefined();
  });

  it("şifre değişince sunucunun verdiği yeni anahtarla sürer", async () => {
    vi.stubGlobal("fetch", (url: string) => (url.endsWith("auth/change-password") ? answer(200, { token: "yeni-jeton" }) : answer(401)));
    const change = actions.changePassword("eski", "yeni-sifre");
    await refresh(); // Değişiklik sürerken giden okuma oturumu kapatmaz.
    expect(await change).toBeNull();
    expect(getAccount()?.token).toBe("yeni-jeton");
  });

  it("sunum sırasında hesaba hiçbir şey yazmaz", async () => {
    actions.startTour();
    server.calls = [];
    actions.toggleSavedJob("senior-dotnet");
    actions.sendMessage(getDb().applications[0].id, "company", "Merhaba");
    expect(server.calls).toEqual([]);
    actions.endTour();
    expect(getDb().jobs.map((j) => j.id)).toEqual(["j1"]);
  });
});
