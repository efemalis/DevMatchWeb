import { beforeEach, describe, expect, it } from "vitest";
import { API, snapshot } from "../test/fixtures";
import { ME } from "../data/candidates";
import { postpone, postponed, stepsFor } from "./nextStep";
import { buildProfile } from "./profile";
import { searchLabel, searchOf } from "./savedSearch";
import { actions, findCandidate, getDb } from "./store";
import { summaryOf } from "./summary";
import { fill, readyTemplates, unfill } from "./templates";

const scan = (cv: { text: string; skills: string[] }[] = []) => {
  actions.startScan("ornek", "", []);
  actions.finishLiveScan(getDb().scan!.startedAt, buildProfile(snapshot(API), cv, Date.now()));
};
beforeEach(() => {
  localStorage.clear();
  actions.reset();
});

describe("sıradaki adım", () => {
  it("tarama yoksa tek ve ertelenemeyen adım taramadır", () => {
    expect(stepsFor(getDb(), getDb().jobs)).toMatchObject([{ id: "scan", must: true }]);
  });
  it("bekleyen davet, CV ve ilan önerisinden önce gelir", () => {
    scan();
    actions.apply("senior-dotnet");
    const app = getDb().applications.find((a) => a.candidateId === ME && a.jobId === "senior-dotnet")!;
    actions.invite(app.id, [Date.now() + 86_400_000], "");
    const ids = stepsFor(getDb(), getDb().jobs).map((s) => s.id);
    expect(ids[0]).toBe(`slot-${app.id}`);
    expect(ids).toContain("cv");
    expect(ids).not.toContain("job-senior-dotnet");
  });
  it("saatleri geçmiş davet önerilmez", () => {
    scan();
    actions.apply("senior-dotnet");
    const app = getDb().applications.find((a) => a.candidateId === ME)!;
    actions.invite(app.id, [Date.now() + 1000], "");
    expect(stepsFor(getDb(), getDb().jobs, Date.now() + 5000).some((s) => s.id.startsWith("slot-"))).toBe(false);
  });
  it("ertelenen adım üç gün sonra geri gelir", () => {
    postpone("cv", 1000);
    expect(postponed(2000)).toHaveProperty("cv");
    expect(postponed(1000 + 3 * 86_400_000)).not.toHaveProperty("cv");
  });
});

describe("kayıtlı arama", () => {
  it("sıra ve ilgisiz parametreler sonucu değiştirmez", () => {
    expect(searchOf(new URLSearchParams("remote=1&tag=React&x=1"))).toBe(searchOf(new URLSearchParams("tag=React&remote=1")));
  });
  it("adı süzgeçlerden oluşur", () => expect(searchLabel("tag=React&remote=1&high=1", "tr")).toBe("React · Uzaktan · %70 ve üzeri"));
});

describe("mesaj şablonu", () => {
  const blanks = { name: "Deniz Aday", job: "Backend", company: "Kuzey" };
  it("hazır metinlerde doldurulmamış boşluk kalmaz", () => {
    for (const lang of ["tr", "en"] as const) for (const kind of ["reject", "invite"] as const) for (const x of readyTemplates(kind, lang)) expect(fill(x.text, blanks)).not.toMatch(/[{}]/);
  });
  it("davet metinleri uzun adlarda da not sınırına sığar", () => {
    const long = { name: "A".repeat(40), job: "B".repeat(60), company: "C".repeat(40) };
    for (const lang of ["tr", "en"] as const) for (const x of readyTemplates("invite", lang)) expect(fill(x.text, long).length).toBeLessThanOrEqual(300);
  });
  it("kaydederken adı ve ilanı boşluğa çevirir", () => expect(unfill("Merhaba Deniz Aday, Backend için", blanks, "tr")).toBe("Merhaba {aday}, {ilan} için"));
});

it("özet ilandaki kanıtları başa alır, eksiği ve soruyu gösterir", () => {
  scan([{ text: "Kafka ile servis", skills: ["Kafka"] }]);
  const job = { ...getDb().jobs[0], stack: ["Docker", "Kafka"] };
  const s = summaryOf(findCandidate(getDb(), ME)!, job, "tr");
  expect(s.missing).toContain("Kafka");
  expect(s.strong).not.toContain("Kafka");
  expect(s.ask?.text).toBeTruthy();
  if (s.wanted) expect(s.strong[0]).toBe("Docker");
});

it("toplu olumsuz yanıt yalnızca seçilenleri değiştirir ve kişiye özel mesaj bırakır", async () => {
  const [a, b, c] = getDb().applications.filter((x) => x.stage !== "rejected");
  expect(await actions.moveMany([a.id, b.id], "rejected", { [a.id]: "bir", [b.id]: "iki" })).toBe(true);
  const stage = (id: string) => getDb().applications.find((x) => x.id === id)!.stage;
  expect([stage(a.id), stage(b.id)]).toEqual(["rejected", "rejected"]);
  expect(stage(c.id)).toBe(c.stage);
  expect(getDb().messages.find((m) => m.appId === b.id && m.text === "iki")).toBeTruthy();
});
