import { beforeEach, describe, expect, it } from "vitest";
import { ME } from "../data/candidates";
import { API, snapshot } from "../test/fixtures";
import { buildJob, formOf } from "./jobForm";
import { buildProfile } from "./profile";
import { actions, canInvite, getDb, noticesOf } from "./store";

const APP = `senior-dotnet--${ME}`;
const app = () => getDb().applications.find((a) => a.id === APP);
beforeEach(() => {
  actions.reset();
  actions.startScan("ornek", "", []);
  actions.finishLiveScan(getDb().scan!.startedAt, buildProfile(snapshot(API), [], Date.now()));
});

describe("ilan", () => {
  it("kapanan ilan başvuru almaz ve duyurusu görünmez, açılınca alır", () => {
    actions.setClosed("senior-dotnet", true);
    actions.apply("senior-dotnet");
    expect(app()).toBeUndefined();
    expect(noticesOf(getDb(), "candidate").some((n) => n.kind === "newJob" && n.jobId === "senior-dotnet")).toBe(false);
    actions.setClosed("senior-dotnet", false);
    actions.apply("senior-dotnet");
    expect(app()).toBeDefined();
  });
  it("forma çevrilip değiştirilmeden kaydedilen ilan aynı kalır", async () => {
    const before = getDb().jobs.find((j) => j.id === "senior-dotnet")!;
    await actions.updateJob(before.id, buildJob(formOf(before)));
    expect(getDb().jobs.find((j) => j.id === before.id)).toEqual(before);
  });
});

describe("başvurunun sonucu", () => {
  beforeEach(() => actions.apply("senior-dotnet"));
  it("olumsuz yanıt daveti kaldırır, adaya tek bildirim gider, karar geri alınabilir", () => {
    actions.invite(APP, [Date.now() + 86_400_000], "");
    actions.moveStage(APP, "rejected");
    expect(app()).toMatchObject({ stage: "rejected" });
    expect(app()!.interview).toBeUndefined();
    expect(getDb().notices.filter((n) => n.to === "candidate" && n.kind === "cancelled")).toHaveLength(0);
    expect(canInvite(app()!)).toBe(false);
    actions.withdraw(APP);
    expect(app()).toBeDefined();
    actions.moveStage(APP, "reviewing");
    expect(canInvite(app()!)).toBe(true);
  });
  it("geri çekilen başvuru mesajlarıyla kalkar ve şirkete bildirilir", () => {
    actions.sendMessage(APP, "company", "Merhaba");
    actions.withdraw(APP);
    expect(app()).toBeUndefined();
    expect(getDb().messages.some((m) => m.appId === APP)).toBe(false);
    expect(getDb().notices[0]).toMatchObject({ to: "company", kind: "withdrawn" });
  });
});
