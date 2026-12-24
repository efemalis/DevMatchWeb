export type Role = "company" | "candidate";

/** Bir iddianın public kaynak koddaki karşılığı. */
export type EvidenceStatus = "verified" | "partial" | "missing" | "unverifiable";

export interface CodeSnippet {
  repo: string;
  path: string;
  /** İlk satırın dosyadaki numarası. */
  start: number;
  code: string;
  /** Kanıt sayılan satırların dosyadaki numaraları. */
  hits: number[];
  /** Gerçek taramada dosyanın GitHub adresi. */
  url?: string;
}

/** Bir repodaki commit'lerin kime ait olduğu; botlar sayılmaz. */
export interface Authors {
  own: number;
  others: number;
  /** E-postası hiçbir GitHub hesabına bağlı olmayan commit'ler; kişinin kendisi de olabilir. */
  unknown: number;
}

export interface Claim {
  id: string;
  /** CV'de geçen ifade; adayın kendi metni olduğu için çevrilmez. */
  text: string;
  status: EvidenceStatus;
  skills: string[];
  /** Birden çok teknoloji içeren iddiada her birinin kendi durumu. */
  skillStatus?: Record<string, EvidenceStatus>;
  snippets: CodeSnippet[];
}

/** Geliştiricinin tarama sonucuna itirazı; `none` gösterilen dosyada kanıt bulunamadığını söyler. */
export interface Dispute {
  skill: string;
  result: "verified" | "partial" | "none" | "removed";
  note: string;
  at: number;
  url?: string;
}

/** Şirketin mülakattan sonraki iç değerlendirmesi; aday görmez. Puanı olmayan teknoloji sorulmamıştır. */
export interface Assessment {
  appId: string;
  ratings: Record<string, number>;
  note: string;
  at: number;
}

/** CV metninden çıkarılan, henüz denetlenmemiş iddia. */
export interface CvClaim {
  text: string;
  skills: string[];
  /** Kapalı kaynak olduğu metinde yazıyor. */
  closed?: boolean;
}

export type ArchSignal = "manifest" | "layers" | "tests" | "ci" | "container" | "schema";

export interface Repo {
  name: string;
  language: string;
  color: string;
  commits: number;
  description: string;
  /** Örnek repolarda çalışılan aralık: [kaç ay önce başladı, kaç ay önce bitti]. */
  span?: [number, number];
}

/** Bir teknolojinin doğrulandığı repoların açılışı ile son güncellemesi arası. */
export interface TimelineRow {
  skill: string;
  from: number;
  to: number;
  repos: string[];
}

export interface Candidate {
  id: string;
  name: string;
  title: string;
  location: string;
  github: string;
  email: string;
  phone: string;
  bio: string;
  lastCommitDays: number;
  commitsLastYear: number;
  /** 0-100; taramadan gelen mimari ve aktiflik sinyalleri. */
  archScore: number;
  actScore: number;
  claims: Claim[];
  /** CV'de geçmeyen ama kodda görülen teknolojiler. */
  extra?: Claim[];
  disputes?: Dispute[];
  /** Yalnızca gerçek taramada; örnek profillerde repolardan hesaplanır. */
  timeline?: TimelineRow[];
  repos: Repo[];
  /** Taranan her reponun commit sahipliği; GitHub bildirmediyse o repo yer almaz. */
  authors?: Record<string, Authors>;
  experience: { role: string; company: string; period: string; bullets: string[] }[];
  education: { degree: string; school: string; year: string }[];
  languages: string[];
  /** Hesapta sunucu bildirir: GitHub hesabının sahipliği kanıtlandı mı. */
  verified?: boolean;
  /** Yalnızca gerçek GitHub taramasından gelen profilde bulunur. */
  live?: { at: number; cv: boolean; repos: number; eligible: number; files: number; signals: ArchSignal[] };
}

export interface Weights {
  lang: number;
  arch: number;
  act: number;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  team: string;
  about: string;
  summary: string;
  location: string;
  seniority: string;
  workMode: string;
  employment: string;
  salary: string;
  education: string;
  stack: string[];
  expectations: string[];
  conditions: string[];
  benefits: string[];
  weights: Weights;
  createdAt: number;
  /** Hesapta sunucu bildirir: ilan giriş yapan şirketin. */
  owned?: boolean;
  /** Listelenmez ve başvuru almaz; eski başvuruları sürer. */
  closed?: boolean;
  /** Şirketin kendi kariyer sayfasındaki ilan; başvuru bu adreste yapılır. */
  url?: string;
}

/** `rejected` sürecin sütunu değil, sonucudur. */
export type Stage = "applied" | "reviewing" | "interview" | "offer" | "rejected";

export interface Interview {
  status: "proposed" | "confirmed" | "declined";
  slots: number[];
  note: string;
  chosen?: number;
  /** Hesapta sunucu bildirir: önerilen saatlerden bu arada dolanlar. */
  busy?: number[];
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  stage: Stage;
  createdAt: number;
  interview?: Interview;
}

/** Şirketin kendi sayfasında yapılmış başvuru; aşamasını geliştirici kendisi işler. */
export type OutsideStage = Exclude<Stage, "reviewing">;
export interface OutsideApplication {
  jobId: string;
  title: string;
  company: string;
  url: string;
  stage: OutsideStage;
  createdAt: number;
}

/** Geliştiricinin CV çıktısına kendi eklediği, kanıtlanmamış metinler. */
export interface CvText {
  intro: string;
  history: string;
}

/** İlan listesinin adres çubuğundaki süzgeçleri. */
export interface SavedSearch {
  id: string;
  query: string;
}

/** Metindeki {aday}, {ilan} ve {şirket} gönderirken dolar. */
export interface MessageTemplate {
  id: string;
  kind: "invite" | "reject";
  name: string;
  text: string;
}

/** Başvurusu olmayan bir geliştiriciye, aday aramasından veya mobilden gönderilmiş mülakat daveti. */
export interface DirectInvite {
  id: string;
  /** Yalnızca şirkete bildirilir. */
  candidateId?: string;
  /** Karşı tarafın adı. */
  name: string;
  role: string;
  createdAt: number;
  /** `at`, tarihi okunamayan eski metinlerde yoktur. */
  slots: { text: string; at?: number; busy: boolean }[];
  chosen?: string;
}

export type NoticeKind =
  | "applied"
  | "newJob"
  | "match"
  | "stage"
  | "invited"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "withdrawn"
  | "scanDone"
  | "skills";

export interface Notice {
  id: string;
  to: Role;
  kind: NoticeKind;
  candidateId?: string;
  /** Sunucu bildirir; kişi listeden çıkmış olsa da adı görünür. */
  name?: string;
  jobId?: string;
  stage?: Stage;
  slot?: number;
  /** Yeni kanıtlanan teknolojiler. */
  text?: string;
  at: number;
  read: boolean;
}

/** API'deki AnalysisJobs aşamalarıyla aynı adlar. */
export type ScanStage = "queued" | "fetching" | "extracting" | "scoring" | "done";
export type ScanErrorCode = "user" | "empty" | "limit" | "network";

/** Şirketin aday hakkındaki iç notu; aday görmez. */
export interface Note {
  id: string;
  candidateId: string;
  text: string;
  at: number;
}

export interface Message {
  id: string;
  appId: string;
  from: Role;
  text: string;
  at: number;
  read: boolean;
}

export interface Scan {
  github: string;
  cvName: string;
  startedAt: number;
  done: boolean;
  /** Gerçek tarama; yoksa örnek profil gösterilir. */
  live?: boolean;
  cv?: CvClaim[];
  stage?: ScanStage;
  percent?: number;
  log?: string[];
  /** Sunumda bitmiş gerçek taramanın kaydı oynatılır; GitHub'a yeniden bağlanılmaz. */
  replay?: boolean;
  error?: { code: ScanErrorCode; resetAt?: number };
  /** Yeniden tarama iptal edilirse geri dönülecek son tamamlanmış tarama. */
  previous?: Scan;
}
