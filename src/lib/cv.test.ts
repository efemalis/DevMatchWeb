import { describe, expect, it } from "vitest";
import { claimsFromText, skillsOf } from "./cv";

const CV = `Deniz Örnek
deniz@example.com | +90 500 000 00 00 | github.com/deniz
Deneyim
Backend Geliştirici, Acme 2022 - 2024
• ASP.NET Core ile sipariş servisi geliştirdim, verileri
PostgreSQL üzerinde tuttum.
• Kapalı kaynak bir projede Kubernetes kümesi yönettim
• Yanıt süresini %40 azalttım
• 4 kişilik bir ekibe liderlik ettim
Teknolojiler: C#, .NET, React, Docker, SQL Server`;

describe("CV'den iddia çıkarma", () => {
  const claims = claimsFromText(CV);
  const find = (part: string) => claims.find((c) => c.text.includes(part));

  it("alt satıra taşan maddeyi tek iddia yapar", () => {
    expect(find("sipariş servisi")).toMatchObject({ skills: [".NET", "PostgreSQL"] });
    expect(find("sipariş servisi")!.text).toContain("üzerinde tuttum");
  });
  it("teknoloji listesini tek tek iddialara ayırır, cümlede geçeni yinelemez", () => {
    const singles = claims.filter((c) => c.skills.length === 1 && c.text === c.skills[0]).map((c) => c.text);
    expect(singles).toEqual(expect.arrayContaining(["C#", "React", "Docker", "SQL"]));
    expect(singles).not.toContain(".NET");
  });
  it("sayısal ve kişisel iddiaları teknolojisiz ayırır", () => {
    expect(find("%40")).toMatchObject({ skills: [] });
    expect(find("liderlik")).toMatchObject({ skills: [] });
  });
  it("kapalı kaynak işi işaretler", () => expect(find("Kubernetes")).toMatchObject({ closed: true }));
  it("iletişim bilgisini hiçbir iddiaya almaz", () => {
    expect(claims.map((c) => c.text).join(" ")).not.toMatch(/@|500 000|github\.com/);
  });
  it.each([
    ["JavaScript ve Java bilgisi", ["JavaScript", "Java"]],
    ["React Native ile uygulama", ["React Native"]],
    ["NoSQL ve MySQL deneyimi", ["MySQL"]],
    ["Go to market planını hazırladım", []],
    ["Golang ile servis yazdım", ["Go"]],
    ["Reactive programlama okudum", []],
  ])("benzer adları karıştırmaz: %s", (text, skills) => {
    expect(skillsOf(claimsFromText(text)).sort()).toEqual([...skills].sort());
  });
});
