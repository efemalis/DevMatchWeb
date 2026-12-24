import { beforeEach, describe, expect, it, vi } from "vitest";
import { chooseRepos, countAuthors, countFromLink, fetchSnapshot } from "./github";

const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), init);
const apiRepo = (name: string, extra = {}) => ({ name, fork: false, archived: false, size: 10, default_branch: "main", language: "TypeScript", description: null, created_at: "2025-01-01T00:00:00Z", pushed_at: "2026-12-01T00:00:00Z", ...extra });

function fakeGithub(routes: [RegExp, () => Response][]) {
  const fetch = vi.fn(async (url: string) => routes.find(([re]) => re.test(url))?.[1]() ?? json({}, { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
const scan = (user = "ornek") => fetchSnapshot(user, new AbortController().signal, () => {});

beforeEach(() => sessionStorage.clear());

describe("GitHub taraması", () => {
  it("fork, arşiv ve boş repoları atlar; ikinci taramada istek harcamaz", async () => {
    const fetch = fakeGithub([
      [/\/users\/ornek$/, () => json({ login: "ornek", name: null, bio: null, location: null })],
      [/\/users\/ornek\/repos/, () => json([apiRepo("app"), apiRepo("f", { fork: true }), apiRepo("a", { archived: true }), apiRepo("e", { size: 0 })])],
      [/git\/trees/, () => json({ tree: [{ path: "package.json", type: "blob", size: 50 }, { path: ".env", type: "blob", size: 5 }] })],
      [/contributors/, () => json([{ login: "Ornek", type: "User", contributions: 30 }, { login: "x", type: "User", contributions: 6 }, { login: "dependabot[bot]", type: "Bot", contributions: 90 }, { type: "Anonymous", contributions: 4 }])],
      [/commits/, () => json([{}], { headers: { link: '<https://api.github.com/x?per_page=1&page=37>; rel="last"' } })],
      [/raw\.githubusercontent\.com\/ornek\/app\/main\/package\.json$/, () => new Response(`{"dependencies":{"react":"^19"}}`)],
    ]);
    const data = await scan();
    expect(data.repos.map((r) => r.name)).toEqual(["app"]);
    expect(data.repos[0]).toMatchObject({ commits: 37, authors: { own: 30, others: 6, unknown: 4 }, createdAt: Date.UTC(2025, 0, 1), files: [{ path: "package.json" }] });
    const calls = fetch.mock.calls.length;
    expect(await scan()).toEqual(data);
    expect(fetch).toHaveBeenCalledTimes(calls);
  });
  it("olmayan kullanıcıyı bildirir", async () => {
    fakeGithub([]);
    await expect(scan("yok")).rejects.toMatchObject({ code: "user" });
  });
  it("istek sınırını ve açılacağı saati bildirir", async () => {
    fakeGithub([[/users/, () => json({}, { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1800000000" } })]]);
    await expect(scan()).rejects.toMatchObject({ code: "limit", resetAt: 1_800_000_000_000 });
  });
  it("bağlantı hatasını ayırır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(scan()).rejects.toMatchObject({ code: "network" });
  });
});

it("her dilin en güncel reposunu öne alır", () => {
  const r = (name: string, language: string, day: string) => ({ name, language, pushed_at: `2026-12-${day}` });
  const picked = chooseRepos([r("a", "Go", "09"), r("b", "Go", "08"), r("c", "C#", "01")], 2);
  expect(picked.map((x) => x.name)).toEqual(["a", "c"]);
});

it("commit sayısını sayfa bağlantısından okur", () => {
  expect(countFromLink(null, 1)).toBe(1);
  expect(countFromLink('<https://x?per_page=1&page=2>; rel="next", <https://x?per_page=1&page=214>; rel="last"', 1)).toBe(214);
});

it("katkı listesi boşsa veya yalnızca botlar varsa pay bildirmez", () => {
  expect(countAuthors([], "a")).toBeUndefined();
  expect(countAuthors([{ login: "x[bot]", type: "Bot", contributions: 5 }], "a")).toBeUndefined();
});
