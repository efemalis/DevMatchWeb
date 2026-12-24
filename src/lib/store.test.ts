import { beforeEach, describe, expect, it, vi } from "vitest";
import { ME, MY_PROFILE } from "../data/candidates";
import { API, snapshot } from "../test/fixtures";
import { suggestions } from "./growth";
import { matchJob } from "./match";
import { buildProfile } from "./profile";
import { questionsFor } from "./questions";
import { SCAN_MS } from "./scan";
import { actions, findCandidate, getDb } from "./store";
import { TOUR_STEPS } from "./tour";

const APP = `senior-dotnet--${ME}`;
const live = buildProfile(snapshot(API), [], Date.now());
const scanned = () => {
  actions.startScan("ornek", "", []);
  actions.finishLiveScan(getDb().scan!.startedAt, live);
};
beforeEach(() => actions.reset());

describe("başvuru ve mülakat", () => {
  it("taramadan önce başvuru almaz, aynı ilana ikinci başvuruyu kaydetmez", () => {
    actions.apply("senior-dotnet");
    expect(getDb().applications.some((a) => a.id === APP)).toBe(false);
    scanned();
    actions.apply("senior-dotnet");
    actions.apply("senior-dotnet");
    expect(getDb().applications.filter((a) => a.id === APP)).toHaveLength(1);
  });
  it("başkasına verilmiş saati seçtirmez", async () => {
    scanned();
    actions.apply("senior-dotnet");
    const taken = getDb().applications.find((a) => a.candidateId === "elif-soylu")!.interview!.chosen!;
    actions.invite(APP, [taken, taken + 3_600_000], "");
    expect(await actions.chooseSlot(APP, taken)).toBe(false);
    expect(await actions.chooseSlot(APP, taken + 3_600_000)).toBe(true);
  });
});

describe("tarama sonucu", () => {
  it("iptal edilen taramanın sonucunu yazmaz", () => {
    actions.startScan("ornek", "", []);
    const id = getDb().scan!.startedAt;
    actions.cancelScan();
    actions.finishLiveScan(id, live);
    expect(getDb()).toMatchObject({ scan: null, profile: null });
  });
  it("başka hesap taranınca eski yayın iznini kaldırır", () => {
    actions.setPublicProfile(true);
    scanned();
    expect(getDb().publicProfile).toBe(false);
    expect(findCandidate(getDb(), ME)!.github).toBe("ornek");
  });
});

describe("mesaj ve notlar", () => {
  it("yalnızca karşı tarafın mesajını okundu sayar", () => {
    const id = "senior-dotnet--mert-aydin";
    actions.sendMessage(id, "company", " Merhaba ");
    actions.sendMessage(id, "company", "   ");
    actions.readThread(id, "company");
    expect(getDb().messages.filter((m) => m.appId === id)).toMatchObject([{ text: "Merhaba", read: false }]);
    actions.readThread(id, "candidate");
    expect(getDb().messages.find((m) => m.appId === id)!.read).toBe(true);
  });
  it("notu ekler ve siler", () => {
    actions.addNote("burak-sahin", "Aranacak");
    const note = getDb().notes.find((n) => n.candidateId === "burak-sahin")!;
    actions.removeNote(note.id);
    expect(getDb().notes).not.toContainEqual(note);
  });
});

describe("sunum modu", () => {
  it("taramadan kesinleşen mülakata ilerler, geri döner, çıkınca kayıtları geri getirir", () => {
    actions.addNote("burak-sahin", "Kaybolmamalı");
    const before = getDb();
    actions.startTour();
    expect(getDb().scan).toBeNull();
    actions.goTour(TOUR_STEPS.length - 1);
    expect(getDb().applications.find((a) => a.id === APP)!.interview!.status).toBe("confirmed");
    actions.goTour(2);
    expect(getDb().scan!.done).toBe(true);
    expect(getDb().applications.some((a) => a.id === APP)).toBe(false);
    actions.endTour();
    expect(getDb()).toEqual(before);
  });
  it("gerçek tarama varsa formdan başlar, kaydını oynatır ve sonucunu kullanır", () => {
    actions.startScan("ornek", "", []);
    const id = getDb().scan!.startedAt;
    actions.scanStep(id, "fetching", 20, ["GET /users/ornek"]);
    actions.finishLiveScan(id, live);
    // Sunumdan önce yapılmış sayılması için sunum daha geç başlar.
    vi.useFakeTimers({ now: id + 1000 });
    actions.startTour();
    expect(getDb().scan).toBeNull();
    actions.goTour(1);
    expect(getDb().scan).toMatchObject({ github: "ornek", done: false, replay: true });
    vi.setSystemTime(id + 1000 + SCAN_MS);
    actions.finishScan();
    expect(getDb().scan).toMatchObject({ done: true, live: true });
    expect(findCandidate(getDb(), ME)!.github).toBe("ornek");
    vi.useRealTimers();
  });
  it("sunum sırasında yapılan gerçek tarama sonraki adımlarda kalır", () => {
    actions.startTour();
    scanned();
    actions.goTour(1);
    expect(getDb().scan!.done).toBe(true);
    actions.goTour(6);
    expect(findCandidate(getDb(), ME)!.github).toBe("ornek");
  });
  it("yarım kalan gerçek tarama ilan adımında örnekle tamamlanır", () => {
    actions.startTour();
    actions.startScan("ornek", "", []);
    actions.goTour(2);
    expect(getDb().scan).toMatchObject({ live: true, done: false });
    actions.goTour(3);
    expect(getDb().scan).toMatchObject({ done: true });
    expect(getDb().profile).toBeNull();
  });
  it("gerçek tarama kaydı olmadan da kullanılır", () => {
    scanned();
    actions.startTour();
    actions.goTour(4);
    expect(findCandidate(getDb(), ME)!.github).toBe("ornek");
  });
});

describe("sorular ve öneriler", () => {
  const job = getDb().jobs.find((j) => j.id === "senior-dotnet")!;
  it("kanıtı eksik ve ilanda istenen iddiadan başlar, doğrulananı sormaz", () => {
    const list = questionsFor(MY_PROFILE, job, "tr");
    expect(list[0]).toMatchObject({ claim: "Docker ile geliştirme ortamı", status: "partial", inJob: true });
    expect(list.map((q) => q.status)).not.toContain("verified");
  });
  it("CV'de geçmeyen ilan teknolojisini de sorar", () => {
    expect(questionsFor(MY_PROFILE, { ...job, stack: ["Elixir"] }, "en")[0].text).toContain("Elixir");
  });
  it("önerinin kazancı, kanıt eklendiğindeki gerçek puan farkıdır", () => {
    const [first] = suggestions(MY_PROFILE, job);
    expect(first).toMatchObject({ kind: "skill", skill: "Docker", partial: true });
    const fixed = { ...MY_PROFILE, claims: MY_PROFILE.claims.map((c) => (c.skills.includes("Docker") ? { ...c, status: "verified" as const } : c)) };
    expect(first.gain).toBe(matchJob(fixed, job).score - matchJob(MY_PROFILE, job).score);
  });
});
