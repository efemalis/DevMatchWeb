import { describe, expect, it } from "vitest";
import { readJobText } from "./jobText";

const TR = `Kıdemli Backend Geliştirici
Ödeme ekibimizde günde milyonlarca işlemi karşılayan servisleri geliştirecek birini arıyoruz.

Aranan nitelikler:
• C# ve ASP.NET Core ile en az 4 yıl deneyim
• PostgreSQL üzerinde sorgu iyileştirme
• Docker bilgisi
• Kafka deneyimi tercih sebebidir

Tercihen:
- Kubernetes
- Docker

Neler sunuyoruz:
- Hibrit çalışma
- React Conf bileti
Tam zamanlı`;

describe("ilan metni", () => {
  it("zorunlu ve tercih edilen teknolojileri ayırır, yan haklardaki adı kriter saymaz", () => {
    const { stack, nice } = readJobText(TR);
    expect(stack).toEqual(["C#", ".NET", "PostgreSQL", "Docker"]);
    expect(nice).toEqual(["Kafka", "Kubernetes"]);
  });
  it("başlık, kıdem, çalışma modeli ve maddeleri doldurur", () => {
    const { form } = readJobText(TR);
    expect(form).toMatchObject({
      jobTitleInput: "Kıdemli Backend Geliştirici",
      seniorityLevel: "Senior",
      workMode: "Hibrit",
      employmentType: "Tam Zamanlı",
      jobStackInput: "C#, .NET, PostgreSQL, Docker",
    });
    expect(form.roleSummary).toMatch(/^Ödeme ekibimizde/);
    expect(form.expectationsText!.split("\n")[0]).toBe("C# ve ASP.NET Core ile en az 4 yıl deneyim");
    expect(form.expectationsText).not.toContain("React Conf");
  });
  it("İngilizce ilanı da okur", () => {
    const { stack, nice, form } = readJobText("Position: Junior Frontend Engineer\nRequirements\n- React and TypeScript\n- GraphQL is a plus\nRemote, full-time");
    expect(stack).toEqual(["React", "TypeScript"]);
    expect(nice).toEqual(["GraphQL"]);
    expect(form).toMatchObject({ jobTitleInput: "Junior Frontend Engineer", seniorityLevel: "Junior", workMode: "Uzaktan", employmentType: "Tam Zamanlı" });
  });
  it("teknoloji geçmeyen metinde alan uydurmaz", () => {
    expect(readJobText("Bizimle çalışmak ister misin?")).toEqual({ stack: [], nice: [], form: {} });
  });
});
