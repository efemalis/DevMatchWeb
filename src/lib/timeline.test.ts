import { describe, expect, it } from "vitest";
import { MY_PROFILE } from "../data/candidates";
import { API, repo, snapshot } from "../test/fixtures";
import { badgeSvg, canBadge } from "./badge";
import { buildProfile } from "./profile";
import { groupRows, ticks, timelineOf } from "./timeline";

const NOW = Date.UTC(2026, 11, 24);
const OLD = repo("old-api", { "Old.csproj": '<Project Sdk="Microsoft.NET.Sdk.Web"></Project>' }, { createdAt: Date.UTC(2022, 0, 1), pushedAt: Date.UTC(2023, 0, 1) });

describe("zaman çizelgesi", () => {
  it("teknolojiyi görüldüğü en eski repodan en yeni güncellemeye kadar gösterir", () => {
    const rows = timelineOf(buildProfile(snapshot(API, OLD), [], NOW), NOW);
    expect(rows.find((r) => r.skill === ".NET")).toEqual({ skill: ".NET", from: OLD.createdAt, to: API.pushedAt, repos: ["shop-api", "old-api"] });
    expect(rows.find((r) => r.skill === "CQRS")).toMatchObject({ from: API.createdAt, repos: ["shop-api"] });
  });
  it("yalnızca doğrulananları alır: compose dosyasındaki Redis dolaylı izdir", () => {
    expect(timelineOf(buildProfile(snapshot(API), [], NOW), NOW).map((r) => r.skill)).not.toContain("Redis");
  });
  it("örnek profilde de çalışır, tarihsiz eski taramada boş kalır", () => {
    expect(timelineOf(MY_PROFILE, NOW).map((r) => r.skill)).toContain("Flutter");
    expect(timelineOf({ ...buildProfile(snapshot(API), [], NOW), timeline: undefined }, NOW)).toEqual([]);
  });
  it("aynı aralıktaki teknolojileri tek satırda toplar", () => {
    const row = (skill: string, from: number) => ({ skill, from, to: 9, repos: [skill === "C" ? "y" : "x"] });
    expect(groupRows([row("A", 1), row("B", 1), row("C", 2)], (r) => String(r.from))).toMatchObject([{ skills: ["A", "B"], repos: ["x"] }, { skills: ["C"], repos: ["y"] }]);
  });
  it("eksende en çok sekiz çizgi olur", () => {
    for (const months of [1, 7, 15, 30, 80, 200]) expect(ticks(NOW - months * 30.44 * 86_400_000, NOW).length).toBeLessThanOrEqual(8);
  });
});

describe("rozet", () => {
  const me = buildProfile({ ...snapshot(API), login: "a<b>&" }, [], NOW);
  it("örnek profile verilmez", () => {
    expect(canBadge(MY_PROFILE)).toBe(false);
    expect(canBadge(me)).toBe(true);
  });
  it("geçerli ve dışa bağlı olmayan bir SVG üretir", () => {
    const svg = badgeSvg(me, "tr");
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.documentElement.textContent).toContain("a<b>&");
    expect(svg).not.toMatch(/<script|href=|url\(http/);
  });
});
