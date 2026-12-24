import { COMPANY } from "../data/seed";
import type { Job } from "../types";
import { DEFAULT_WEIGHTS } from "./match";

export const AVAILABLE_BENEFITS = [
  "Özel Sağlık Sigortası",
  "Yemek Kartı (Günlük 450₺)",
  "MacBook Pro / RTX Donanım",
  "Yıllık Eğitim & Konferans Bütçesi",
  "Yılda 2 Maaş Performans Primi",
  "Esnek Çalışma Saatleri",
  "Yabancı Dil Eğitim Desteği",
  "Servis & Ulaşım Desteği",
];

export const SENIORITY = ["Junior", "Mid-Level", "Senior", "Tech Lead"] as const;
export const WORK_MODES = ["Hibrit", "Uzaktan", "Ofiste"] as const;
export const EMPLOYMENT_TYPES = ["Tam Zamanlı", "Yarı Zamanlı", "Stajyer"] as const;

export interface JobForm {
  departmentName: string;
  companyAbout: string;
  jobTitleInput: string;
  /** Mobilden açılan ilanda seçilmemiş (boş) olabilir. */
  seniorityLevel: (typeof SENIORITY)[number] | "";
  workMode: (typeof WORK_MODES)[number] | "";
  employmentType: (typeof EMPLOYMENT_TYPES)[number] | "";
  jobLocation: string;
  roleSummary: string;
  expectationsText: string;
  jobStackInput: string;
  minEducation: string;
  salaryRange: string;
  workConditionsText: string;
  selectedBenefits: string[];
}

export const DEFAULT_JOB_FORM: JobForm = {
  departmentName: "Kurumsal Backend & Altyapı Ekibi",
  companyAbout:
    "Türkiye'nin önde gelen havalimanlarında yüksek erişilebilirlikli yer hizmetleri, finans ve operasyon yazılımları geliştiren teknoloji merkezi.",
  jobTitleInput: "",
  seniorityLevel: "Senior",
  workMode: "Hibrit",
  employmentType: "Tam Zamanlı",
  jobLocation: "İstanbul, Türkiye",
  roleSummary:
    "Yüksek trafikli mikroservis mimarimizde C#, ASP.NET Core 8 ve ilişkisel veritabanları üzerinde ölçeklenebilir API'ler geliştirecek takım arkadaşı arıyoruz.",
  expectationsText:
    "C# ve ASP.NET Core 8 ile temiz, test edilebilir RESTful API'ler geliştirmek\nPostgreSQL veya MS SQL Server üzerinde sorgu ve indeks optimizasyonu yapmak\nDocker ve CI/CD süreçlerine aktif katkı sağlamak\nKod inceleme (Code Review) ve mimari tasarım kararlarına katılmak",
  jobStackInput: "C#, .NET, SQL, Docker",
  minEducation: "Bilgisayar / Yazılım Mühendisliği (Lisans)",
  salaryRange: "95.000₺ - 135.000₺ / Ay (Net)",
  workConditionsText:
    "Haftada 2 gün ofis, 3 gün uzaktan (Hibrit) çalışma esnekliği\nYılda 2 kez performansa dayalı prim ve maaş güncellemesi\nHer mühendise özel yıllık 1.500$ uluslararası konferans bütçesi",
  selectedBenefits: [
    "Özel Sağlık Sigortası",
    "Yemek Kartı (Günlük 450₺)",
    "MacBook Pro / RTX Donanım",
    "Esnek Çalışma Saatleri",
  ],
};

/** Gerçek hesapta form boş başlar; örnek şirketin metinleri kimsenin ilanına karışmaz. */
export const EMPTY_JOB_FORM: JobForm = {
  ...DEFAULT_JOB_FORM,
  departmentName: "", companyAbout: "", jobLocation: "", roleSummary: "", expectationsText: "", jobStackInput: "",
  minEducation: "", salaryRange: "", workConditionsText: "", selectedBenefits: [],
};

export const parseStack = (text: string) => [...new Set(text.split(",").map((s) => s.trim()).filter(Boolean))];
const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

const known = <T extends string>(options: readonly T[], value: string): T | "" => options.find((o) => o === value) ?? "";

/** Yayındaki ilanı düzenlemek için forma geri çevirir. */
export const formOf = (job: Job): JobForm => ({
  departmentName: job.team,
  companyAbout: job.about,
  jobTitleInput: job.title,
  seniorityLevel: known(SENIORITY, job.seniority),
  workMode: known(WORK_MODES, job.workMode),
  employmentType: known(EMPLOYMENT_TYPES, job.employment),
  jobLocation: job.location,
  roleSummary: job.summary,
  expectationsText: job.expectations.join("\n"),
  jobStackInput: job.stack.join(", "),
  minEducation: job.education,
  salaryRange: job.salary,
  workConditionsText: job.conditions.join("\n"),
  selectedBenefits: job.benefits,
});

/** İlan her zaman giriş yapan şirket adına açılır. */
export function buildJob(form: JobForm): Omit<Job, "id" | "createdAt"> {
  return {
    title: form.jobTitleInput.trim(),
    company: COMPANY,
    team: form.departmentName.trim(),
    about: form.companyAbout.trim(),
    summary: form.roleSummary.trim(),
    location: form.jobLocation.trim(),
    seniority: form.seniorityLevel,
    workMode: form.workMode,
    employment: form.employmentType,
    salary: form.salaryRange.trim(),
    education: form.minEducation.trim(),
    stack: parseStack(form.jobStackInput),
    expectations: lines(form.expectationsText),
    conditions: lines(form.workConditionsText),
    benefits: form.selectedBenefits,
    weights: DEFAULT_WEIGHTS,
  };
}
