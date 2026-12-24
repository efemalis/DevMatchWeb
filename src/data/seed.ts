import type { Application, Job } from "../types";

const DAY = 86_400_000;
const W = { lang: 45, arch: 30, act: 25 };
export const COMPANY = "TGS Teknoloji A.Ş.";

const tgs = {
  company: COMPANY,
  about: "Havalimanlarında kesintisiz çalışan yer hizmetleri, finans ve operasyon yazılımları geliştiren teknoloji ekibi.",
  location: "Yeşilköy, İstanbul",
  employment: "Tam Zamanlı",
  education: "Bilgisayar / Yazılım Mühendisliği (Lisans)",
  benefits: ["Özel Sağlık Sigortası", "Esnek Çalışma Saatleri", "Servis & Ulaşım Desteği"],
  conditions: ["Haftada 2 gün ofis, 3 gün uzaktan.", "Yılda 2 kez performansa dayalı prim."],
};

/** O günün saatini verir; hafta sonuna denk gelirse pazartesiye kaydırır. */
export function workdayAt(now: number, days: number, hour: number, minute = 0) {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

export function seedJobs(now: number): Job[] {
  return [
    { ...tgs, id: "senior-dotnet", title: "Senior .NET Backend", team: "Kurumsal Backend", summary: "Yüksek trafikli servislerimizde ölçeklenebilir API'ler geliştirecek bir takım arkadaşı arıyoruz.", seniority: "Senior", workMode: "Hibrit", salary: "95.000₺ - 135.000₺ / Ay (Net)", stack: ["C#", ".NET", "SQL", "Docker"], expectations: ["ASP.NET Core ile test edilebilir REST API'ler geliştirmek", "Sorgu ve indeks iyileştirmesi yapmak", "Kod incelemelerine katılmak"], weights: W, createdAt: now - 16 * DAY },
    { ...tgs, id: "fullstack-mobile", title: "Full-Stack & Mobile Engineer", team: "Dijital Ürünler", summary: "Saha ekiplerinin kullandığı web paneli ve mobil uygulamayı birlikte geliştireceğiz.", seniority: "Mid-Level", workMode: "Uzaktan", salary: "80.000₺ - 110.000₺ / Ay (Net)", stack: ["React", "TypeScript", "Flutter"], expectations: ["React ile panel, Flutter ile mobil ekranlar geliştirmek", "Tasarım ekibiyle yakın çalışmak"], weights: { lang: 60, arch: 20, act: 20 }, createdAt: now - 13 * DAY },
    { ...tgs, id: "enterprise-backend", title: "Enterprise Backend Developer", team: "Operasyonel Yazılımlar", summary: "Uçuş ve yer hizmetleri verisini işleyen iç sistemleri geliştirecek bir backend geliştirici arıyoruz.", seniority: "Mid-Level", workMode: "Hibrit", salary: "85.000₺ - 115.000₺ / Ay (Net)", stack: ["C#", ".NET", "SQL"], expectations: ["C# ve ASP.NET Core ile iç sistemler geliştirmek", "MS SQL Server üzerinde performanslı sorgular yazmak"], weights: W, createdAt: now - 6 * DAY },
    { ...tgs, id: "frontend", company: "CloudWave Digital", title: "Frontend Engineer", team: "Ürün", about: "E-ticaret markaları için hızlı vitrinler geliştiren dijital ürün stüdyosu.", location: "Uzaktan", summary: "Yüksek trafikli vitrinlerde performans ve erişilebilirlik üzerine çalışacaksın.", seniority: "Mid-Level", workMode: "Uzaktan", salary: "75.000₺ - 105.000₺ / Ay (Net)", stack: ["React", "TypeScript", "Next.js", "GraphQL"], expectations: ["Next.js ile vitrin sayfaları geliştirmek", "Sayfa performansını ölçüp iyileştirmek"], weights: W, createdAt: now - 4 * DAY },
    { ...tgs, id: "platform", company: "Marmara Bulut", title: "Platform Engineer", team: "Altyapı", about: "Orta ölçekli şirketlere yönetilen bulut altyapısı sunan ekip.", location: "İstanbul", summary: "Servislerin güvenle dağıtılmasını sağlayan araçları geliştireceksin.", seniority: "Senior", workMode: "Hibrit", salary: "110.000₺ - 150.000₺ / Ay (Net)", stack: ["Go", "Kubernetes", "Docker", "CI/CD"], expectations: ["Dağıtım hatlarını geliştirmek", "Gözlemlenebilirlik araçlarını kurmak"], weights: W, createdAt: now - 2 * DAY },
  ];
}

export function seedApplications(now: number): Application[] {
  const app = (jobId: string, candidateId: string, daysAgo: number, stage: Application["stage"], extra?: Partial<Application>): Application => ({
    id: `${jobId}--${candidateId}`, jobId, candidateId, stage, createdAt: now - daysAgo * DAY, ...extra,
  });
  const elif = workdayAt(now, 2, 14);
  // Hafta sonuna denk gelirse ileri kayar; yine de geçmişte kalır.
  const past = workdayAt(now, -4, 11);
  return [
    app("senior-dotnet", "ahmet-yilmaz", 11, "reviewing"),
    app("senior-dotnet", "zeynep-kaya", 9, "applied"),
    app("senior-dotnet", "caner-demir", 9, "applied"),
    app("senior-dotnet", "mert-aydin", 5, "interview", {
      interview: { status: "proposed", slots: [workdayAt(now, 3, 10), workdayAt(now, 3, 15, 30), workdayAt(now, 5, 11, 30)], note: "" },
    }),
    app("senior-dotnet", "burak-sahin", 2, "applied"),
    app("fullstack-mobile", "elif-soylu", 10, "interview", { interview: { status: "confirmed", slots: [elif, workdayAt(now, 4, 10)], chosen: elif, note: "" } }),
    app("fullstack-mobile", "selin-acar", 5, "reviewing"),
    app("enterprise-backend", "mert-aydin", 3, "applied"),
    app("enterprise-backend", "zeynep-kaya", 1, "applied"),
    app("enterprise-backend", "ahmet-yilmaz", 9, "offer", { interview: { status: "confirmed", slots: [past], chosen: past, note: "" } }),
  ];
}
