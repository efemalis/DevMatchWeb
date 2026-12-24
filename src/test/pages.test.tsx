import { act, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { setRole } from "../lib/session";
import { actions, getDb } from "../lib/store";
import type { Role } from "../types";
import { API, snapshot } from "./fixtures";
import { buildProfile } from "../lib/profile";

function open(path: string, role: Role | null) {
  act(() => setRole(role));
  window.history.replaceState(null, "", path);
  return render(<App />);
}
/** jsdom stil uygulamaz: renk karşıtlığı ölçülemez, masaüstü ve telefon menüsü birlikte görünür. */
async function problems() {
  const { violations } = await axe.run(document.body, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"], rules: { "color-contrast": { enabled: false }, "landmark-unique": { enabled: false } } });
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120)).join(" | ")}`);
}

beforeEach(() => {
  actions.reset();
  actions.startScan("ornek", "", []);
  actions.finishLiveScan(getDb().scan!.startedAt, buildProfile(snapshot(API), [{ text: "Docker ve Kafka ile servis", skills: ["Docker", "Kafka"] }], Date.now()));
  actions.apply("senior-dotnet");
});

describe("erişilebilirlik", () => {
  it.each<[string, Role | null]>([
    ["/", null],
    ["/adaylar", "company"],
    ["/adaylar/me?job=senior-dotnet", "company"],
    ["/adaylar/me?job=senior-dotnet&sekme=questions", "company"],
    ["/adaylar/mert-aydin?sekme=notes", "company"],
    ["/adaylar/ahmet-yilmaz?sekme=cv", "company"],
    ["/adaylar/ahmet-yilmaz?job=enterprise-backend&sekme=assessment", "company"],
    ["/adaylar/mert-aydin?sekme=assessment", "company"],
    ["/pano", "company"],
    ["/ozet", "company"],
    ["/mesajlar", "company"],
    ["/takvim", "company"],
    ["/ilanlar", "candidate"],
    ["/ilanlar/senior-dotnet", "candidate"],
    ["/kanitlarim", "candidate"],
    ["/basvurular", "candidate"],
    ["/mesajlar", "candidate"],
    ["/p/ahmet-yilmaz", null],
    ["/dogruluk", null],
    ["/gizlilik", null],
  ])("%s sayfasında kural ihlali yok", async (path, role) => {
    open(path, role);
    expect(await problems()).toEqual([]);
  });
});

describe("akışlar", () => {
  it("onay verilmeden tarama başlamaz", () => {
    act(() => actions.reset());
    open("/kanitlarim", "candidate");
    fireEvent.change(screen.getByRole("textbox", { name: "GitHub kullanıcı adı" }), { target: { value: "ornek" } });
    fireEvent.click(screen.getByRole("button", { name: "Taramayı başlat" }));
    expect(screen.getByText("Taramak için izin vermen gerekiyor.")).toBeTruthy();
    expect(getDb().scan).toBeNull();
  });
  it("şirketin mesajı geliştiriciye okunmamış olarak düşer", () => {
    open("/mesajlar?app=senior-dotnet--me", "company");
    fireEvent.change(screen.getByRole("textbox", { name: "Mesajını yaz" }), { target: { value: "Merhaba!" } });
    fireEvent.click(screen.getByRole("button", { name: "Gönder" }));
    expect(within(screen.getByRole("log")).getByText("Merhaba!", { exact: false })).toBeTruthy();
    expect(getDb().messages.at(-1)).toMatchObject({ from: "company", read: false });
  });
  it("aday, şirketin iç notunu hiçbir sayfada görmez", () => {
    act(() => actions.addNote("me", "Gizli iç not"));
    for (const path of ["/kanitlarim", "/basvurular", "/mesajlar"]) {
      const view = open(path, "candidate");
      expect(screen.queryByText("Gizli iç not")).toBeNull();
      view.unmount();
    }
  });
  it("mülakat puanı kaydedilir ve kodla ayrıştığı yer söylenir", async () => {
    open("/adaylar/ahmet-yilmaz?job=enterprise-backend&sekme=assessment", "company");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "C# için mülakat puanı" })).getByRole("radio", { name: "Zayıf" }));
    expect(screen.getByText("Kodda kanıtı var ama mülakatta zayıf kaldı.")).toBeTruthy();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Değişiklikleri kaydet" })));
    expect(getDb().assessments).toMatchObject([{ appId: "enterprise-backend--ahmet-yilmaz", ratings: { "C#": 1, ".NET": 3, SQL: 3 } }]);
  });
  it("görüşme yapılmadan değerlendirme yazılamaz", () => {
    open("/adaylar/mert-aydin?sekme=assessment", "company");
    expect(screen.getByText("Değerlendirme görüşmeden sonra açılır")).toBeTruthy();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
  it("sunum klavyeyle ilerler ve rolü değiştirir", () => {
    open("/", null);
    fireEvent.click(screen.getByRole("button", { name: "2 dakikalık sunumu başlat" }));
    for (let i = 0; i < 6; i++) fireEvent.keyDown(document.body, { key: "ArrowRight" });
    expect(window.location.pathname).toBe("/adaylar/me");
    expect(screen.getByText("Şirket adayı kanıtlarıyla görür")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sunumdan çık" }));
    expect(getDb().tour).toBeNull();
  });
});
