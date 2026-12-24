import { useSyncExternalStore } from "react";
import { CANDIDATES, ME, MY_PROFILE } from "../data/candidates";
import { COMPANY, seedApplications, seedJobs } from "../data/seed";
import type { Application, Assessment, Candidate, CvClaim, CvText, DirectInvite, Interview, Job, Message, MessageTemplate, Note, Notice, OutsideApplication, OutsideStage, Role, SavedSearch, Scan, ScanStage, Stage, Weights } from "../types";
import { ApiError, request, type AccountInfo } from "./api";
import { downloadFile } from "./download";
import { SCAN_MS } from "./scan";
import { getAccount, setAccount } from "./session";
import { stateAt, TOUR_STEPS, type RealScan } from "./tour";

/**
 * Ekranlar yalnızca `useDb` ve `actions` kullanır. Hesapla girildiğinde
 * kayıtlar DevMatch.Api'den gelir ve yalnızca bellekte tutulur; hesapsız
 * gezilirken örnek veritabanı bu tarayıcıda saklanır.
 */
export interface Db {
  version: 2;
  /** Yalnızca hesapla girildiğinde. */
  account?: AccountInfo & { id: string; role: Role; email: string; hasPassword?: boolean; githubLinked?: string | null };
  /** Hesapta: şirketin ilanlarına başvuranlar. Yoksa örnek adaylar kullanılır. */
  candidates?: Candidate[];
  jobs: Job[];
  applications: Application[];
  /** Yalnızca hesapta; örnek veride mobil taraf yoktur. */
  invites?: DirectInvite[];
  /** Yalnızca hesapta: şirketlerin kendi sayfalarında yapılmış başvurular. */
  outside?: OutsideApplication[];
  savedCandidates: string[];
  savedJobs: string[];
  notices: Notice[];
  scan: Scan | null;
  publicProfile: boolean;
  /** Yalnızca hesapta: şirketler aday aramasında görebilir. */
  discoverable?: boolean;
  /** Yalnızca hesapta: yeni kod gelince sunucu kendiliğinden yeniden tarar. */
  autoUpdate?: boolean;
  searches?: SavedSearch[];
  templates?: MessageTemplate[];
  cv?: CvText;
  /** Gerçek taramanın sonucu; yoksa demo geliştirici örnek profili kullanır. */
  profile: Candidate | null;
  notes: Note[];
  /** Eski örnek kayıtlarda bulunmaz. */
  assessments?: Assessment[];
  messages: Message[];
  /** Sunum sürerken gerçek kayıtlar `base` içinde bekler, bitince geri gelir. */
  tour: { step: number; startedAt: number; base: Db; real: RealScan | null } | null;
}

const KEY = "devmatch.db";

export function seed(now = Date.now()): Db {
  return {
    version: 2,
    jobs: seedJobs(now),
    applications: seedApplications(now),
    savedCandidates: ["ahmet-yilmaz", "elif-soylu"],
    savedJobs: [],
    notices: [
      { id: "seed-1", to: "company", kind: "confirmed", candidateId: "elif-soylu", jobId: "fullstack-mobile", slot: seedApplications(now)[5].interview?.chosen, at: now - 5 * 3_600_000, read: false },
      { id: "seed-2", to: "company", kind: "applied", candidateId: "zeynep-kaya", jobId: "enterprise-backend", at: now - 26 * 3_600_000, read: true },
    ],
    scan: null,
    publicProfile: false,
    profile: null,
    notes: [
      { id: "seed-note", candidateId: "mert-aydin", text: "Sipariş servisindeki test yapısı iyi. Mülakatta Kubernetes deneyimini soralım.", at: now - 2 * 86_400_000 },
    ],
    assessments: [
      { appId: "enterprise-backend--ahmet-yilmaz", ratings: { "C#": 4, ".NET": 3, SQL: 3 }, note: "Katmanlı mimariyi kendi projesinden örnekle anlattı. Sorgu iyileştirmede rahat.", at: now - 2 * 86_400_000 },
    ],
    messages: [
      { id: "seed-msg", appId: "fullstack-mobile--elif-soylu", from: "candidate", text: "Merhaba, görüşme saatini onayladım. Hazırlamamı istediğiniz bir şey var mı?", at: now - 4 * 3_600_000, read: false },
    ],
    tour: null,
  };
}

function load(raw: string | null): Db | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Db;
    if (data.version !== 2 || !Array.isArray(data.jobs) || !Array.isArray(data.applications)) return null;
    // Önceki sürümün kayıtlarında bulunmayan alanlar boş başlar.
    return { ...data, profile: data.profile ?? null, notes: data.notes ?? [], messages: data.messages ?? [], tour: data.tour ?? null };
  } catch {
    return null;
  }
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Depolama kapalıysa uygulama yalnızca bellekte çalışır.
  }
}

/** Sunucudan ilk cevap gelene kadar hesabın boş hali. */
function empty(): Db {
  const { id, name, role, github } = getAccount()!;
  return {
    version: 2, account: { id, name, role, github, email: "", title: "", location: "" }, candidates: [], jobs: [], applications: [], savedCandidates: [], savedJobs: [],
    notices: [], scan: null, publicProfile: false, profile: null, notes: [], messages: [], tour: null,
  };
}
const local = () => load(readStorage()) ?? seed();

let db = getAccount() ? empty() : local();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function commit(next: Db) {
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* Kota dolu veya depolama kapalı: bellekteki hali geçerli kalır. */
  }
  emit();
}

/** Değişiklikten önce en güncel hali okur; iki açık sekme birbirinin kaydını ezmez. */
function update(fn: (current: Db) => Db) {
  if (getAccount()) {
    db = fn(db);
    emit();
    return;
  }
  db = load(readStorage()) ?? db;
  commit(fn(db));
}

/** Hesabın sunucuyla durumu: `ready` ilk veri geldi, `offline` ulaşılamıyor, `failed` son kayıt yapılamadı. */
export interface Sync {
  ready: boolean;
  offline: boolean;
  failed: { message: string } | null;
}
let sync: Sync = { ready: false, offline: false, failed: null };
function setSync(patch: Partial<Sync>) {
  if ((Object.keys(patch) as (keyof Sync)[]).every((k) => sync[k] === patch[k])) return;
  sync = { ...sync, ...patch };
  emit();
}

let rev = "";
/** Yolda olan kayıt sayısı ve kaçıncı kayıtta olunduğu; bu sırada okunan eski hal ekrana yazılmaz. */
let saving = 0;
/** Şifre değişirken eski anahtar geçersizleşir; o sırada giden okuma oturumu kapatmasın. */
let rekeying = false;
let epoch = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Sunum kendi örnek verisiyle çalışır; hiçbir şeyi hesaba kaydetmez. */
const remote = () => Boolean(getAccount()) && !db.tour;

/** Sunucudaki son hali alır. Değişiklik yoksa sunucu gövde göndermez. */
export async function refresh() {
  const account = getAccount();
  if (!account || db.tour || rekeying) return;
  const at = epoch;
  try {
    const next = await request<{ rev: string; db: Omit<Db, "tour"> }>("GET", `web/state?rev=${rev}`, undefined, account.token);
    if (getAccount() !== account || at !== epoch || saving || db.tour) return;
    if (next) {
      rev = next.rev;
      db = { ...next.db, scan: next.db.scan ?? null, profile: next.db.profile ?? null, tour: null };
      emit();
    }
    setSync({ ready: true, offline: false });
  } catch (e) {
    if (getAccount() !== account || rekeying) return;
    if (e instanceof ApiError && e.status === 401) return signOut();
    setSync({ offline: true });
  }
}

function poll() {
  clearTimeout(timer);
  if (!getAccount()) return;
  const running = remote() && db.scan && !db.scan.done && !db.scan.error;
  timer = setTimeout(async () => {
    if (!document.hidden) await refresh();
    poll();
  }, running ? 700 : 4000);
}

/** Oturum açıldıktan veya kapandıktan sonra çağrılır. */
export function openAccount() {
  epoch++;
  rev = "";
  sync = { ready: false, offline: false, failed: null };
  db = getAccount() ? empty() : local();
  emit();
  void refresh().then(poll);
}
/** GitHub hesabı bağlanınca kayıtları yeniden getirir. */
export async function refreshAccount(github: string) {
  const account = getAccount();
  if (account) setAccount({ ...account, github });
  rev = "";
  await refresh();
}

export function signOut() {
  setAccount(null);
  openAccount();
}

/**
 * Ekrandaki değişikliği sunucuya yazar ve kesinleşen hali geri okur. Kayıt
 * başarısızsa ekran sunucudaki hale döner ve hata gösterilir.
 */
async function save<T>(method: string, path: string, body?: unknown): Promise<{ ok: boolean; data: T | null }> {
  if (!remote()) return { ok: true, data: null };
  const account = getAccount()!;
  const result: { ok: boolean; data: T | null } = { ok: false, data: null };
  saving++;
  epoch++;
  rev = "";
  try {
    result.data = await request<T>(method, `web/${path}`, body, account.token);
    result.ok = true;
    if (getAccount() === account) setSync({ failed: null, offline: false });
  } catch (e) {
    if (getAccount() === account) {
      if (e instanceof ApiError && e.status === 401) signOut();
      else setSync({ failed: { message: e instanceof ApiError ? e.message : "" } });
    }
  }
  saving--;
  epoch++;
  if (!saving) {
    await refresh();
    poll();
  }
  return result;
}

/** Çok fazla yanlış şifre denendiğinde `direct` bunu döndürür. */
export const TOO_MANY = "429";

/** Genel hata şeridini kullanmadan yazar; olmazsa sunucunun açıklamasını (yoksa boş metin) döndürür. */
async function direct<T>(method: string, path: string, body: unknown, done?: (data: T | null) => void): Promise<string | null> {
  const account = getAccount();
  if (!account) return "";
  try {
    const data = await request<T>(method, path, body, account.token);
    if (getAccount() === account) done?.(data);
    return null;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && getAccount() === account) signOut();
    if (e instanceof ApiError && e.status === 429) return TOO_MANY;
    return e instanceof ApiError ? e.message : "";
  }
}

/** Kaydırıcı her adımda değil, durunca kaydeder. */
let slider: { jobId: string; weights: Weights; timer: ReturnType<typeof setTimeout> } | null = null;
function saveWeights(jobId: string, weights: Weights) {
  if (!remote()) return;
  if (slider) {
    clearTimeout(slider.timer);
    if (slider.jobId !== jobId) void save("PUT", `jobs/${slider.jobId}/weights`, slider.weights);
  } else saving++; // Beklerken gelen eski hal kaydırıcıyı geri çekmesin.
  slider = {
    jobId,
    weights,
    timer: setTimeout(() => {
      slider = null;
      saving--;
      void save("PUT", `jobs/${jobId}/weights`, weights);
    }, 400),
  };
}

export const useSync = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sync
  );

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || getAccount()) return;
    db = load(e.newValue) ?? seed();
    emit();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void refresh();
  });
  if (getAccount()) void refresh().then(poll);
}

export const useDb = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => db
  );

export const getDb = () => db;

const unscanned = ({ name, github }: NonNullable<Db["account"]>): Candidate => ({
  id: ME, name, title: "", location: "", github, email: "", phone: "", bio: "", lastCommitDays: 0, commitsLastYear: 0,
  archScore: 0, actScore: 0, claims: [], repos: [], experience: [], education: [], languages: [],
});

/** Geliştirici, taraması varsa gerçek profiliyle görünür; örnek gezintide yoksa örnek profille. */
export const findCandidate = (d: Db, id?: string): Candidate | undefined =>
  id === ME ? (d.profile ?? (d.account ? unscanned(d.account) : MY_PROFILE)) : (d.candidates ?? CANDIDATES).find((c) => c.id === id);

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const notify = (notices: Notice[], notice: Omit<Notice, "id" | "at" | "read">): Notice[] =>
  [{ ...notice, id: uid(), at: Date.now(), read: false }, ...notices].slice(0, 40);

/** Aday bildirimleri yalnızca demo geliştiriciye gider; örnek adayların hesabı yok. */
const notifyCandidate = (
  notices: Notice[],
  app: Application,
  notice: Omit<Notice, "id" | "at" | "read" | "to" | "jobId" | "candidateId">
) => (app.candidateId === ME ? notify(notices, { ...notice, to: "candidate", jobId: app.jobId }) : notices);

function patchApp(d: Db, id: string, fn: (a: Application) => Application) {
  return d.applications.map((a) => (a.id === id ? fn(a) : a));
}

/** Saat önerilebilen başvuru: henüz daveti yok veya önerilen saatler uymadı. */
export const canInvite = (app: Application) =>
  app.stage === "applied" || app.stage === "reviewing" || (app.stage === "interview" && (!app.interview || app.interview.status === "declined"));

/** İlanı sonradan kapanan duyurular gösterilmez; açılacak bir sayfaları kalmamıştır. */
export const noticesOf = (d: Db, role: Role, jobs: Job[] = d.jobs) =>
  d.notices.filter((n) => n.to === role && ((n.kind !== "newJob" && n.kind !== "match") || jobs.some((j) => j.id === n.jobId && !j.closed)));

/** Değerlendirme, kesinleşen görüşme saatinden sonra yazılır. */
export const canAssess = (app: Application, now = Date.now()) => app.interview?.status === "confirmed" && app.interview.chosen! <= now;

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const isCompanyJob = (job?: Job) => job?.owned ?? job?.company === COMPANY;

/** Şirketin başka bir adayla kesinleşmiş görüşme saatleri. Hesapta aday tarafına bunları sunucu bildirir. */
export const busySlots = (d: Db, exceptAppId?: string) =>
  new Set([
    ...d.applications
      .filter((a) => a.id !== exceptAppId && a.interview?.status === "confirmed" && isCompanyJob(d.jobs.find((j) => j.id === a.jobId)))
      .map((a) => a.interview!.chosen!),
    ...(d.invites ?? []).flatMap((v) => v.slots.filter((s) => s.text === v.chosen && s.at).map((s) => s.at!)),
    ...(d.applications.find((a) => a.id === exceptAppId)?.interview?.busy ?? []),
  ]);

async function changeEvidence(path: string, body: unknown): Promise<string | null> {
  const account = getAccount();
  const problem = await direct("POST", path, body);
  if (problem === null && getAccount() === account) {
    rev = "";
    await refresh();
  }
  return problem;
}

export const actions = {
  toggleSavedCandidate(id: string) {
    update((d) => ({ ...d, savedCandidates: toggle(d.savedCandidates, id) }));
    void save("PUT", `saved/${id}`, { on: db.savedCandidates.includes(id) });
  },
  toggleSavedJob(id: string) {
    update((d) => ({ ...d, savedJobs: toggle(d.savedJobs, id) }));
    void save("PUT", `saved/${id}`, { on: db.savedJobs.includes(id) });
  },

  /** Kaydedilemezse null döner. */
  async publishJob(job: Omit<Job, "id" | "createdAt">): Promise<string | null> {
    if (remote()) return (await save<{ id: string }>("POST", "jobs", job)).data?.id ?? null;
    const id = `job-${uid()}`;
    update((d) => ({
      ...d,
      jobs: [{ ...job, id, createdAt: Date.now() }, ...d.jobs],
      notices: notify(d.notices, { to: "candidate", kind: "newJob", jobId: id }),
    }));
    return id;
  },

  /** Kaydedilemezse false döner. */
  async updateJob(jobId: string, { title, team, about, summary, location, seniority, workMode, employment, salary, education, stack, expectations, conditions, benefits }: Omit<Job, "id" | "createdAt">): Promise<boolean> {
    const patch = { title, team, about, summary, location, seniority, workMode, employment, salary, education, stack, expectations, conditions, benefits };
    if (remote()) return (await save("PUT", `jobs/${jobId}`, patch)).ok;
    update((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, ...patch } : j)) }));
    return true;
  },
  setClosed(jobId: string, closed: boolean) {
    update((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, closed } : j)) }));
    void save("PUT", `jobs/${jobId}/closed`, { on: closed });
  },

  setWeights(jobId: string, weights: Weights) {
    update((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, weights } : j)) }));
    saveWeights(jobId, weights);
  },

  /** Aynı ilana ikinci başvuru kaydedilmez. */
  apply(jobId: string) {
    update((d) => {
      const id = `${jobId}--${ME}`;
      const job = d.jobs.find((j) => j.id === jobId);
      if (!job || job.closed || !d.scan?.done || d.applications.some((a) => a.id === id)) return d;
      return {
        ...d,
        applications: [{ id, jobId, candidateId: ME, stage: "applied", createdAt: Date.now() }, ...d.applications],
        notices: isCompanyJob(job) ? notify(d.notices, { to: "company", kind: "applied", candidateId: ME, jobId }) : d.notices,
      };
    });
    void save("POST", `jobs/${jobId}/apply`);
  },

  /** Sonuçlanmış başvuru geri çekilemez. */
  withdraw(appId: string) {
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (!app || app.stage === "rejected") return d;
      return {
        ...d,
        applications: d.applications.filter((a) => a.id !== appId),
        messages: d.messages.filter((m) => m.appId !== appId),
        assessments: d.assessments?.filter((a) => a.appId !== appId),
        notices: isCompanyJob(d.jobs.find((j) => j.id === app.jobId))
          ? notify(d.notices, { to: "company", kind: "withdrawn", candidateId: app.candidateId, name: findCandidate(d, app.candidateId)?.name, jobId: app.jobId })
          : d.notices,
      };
    });
    void save("DELETE", `applications/${appId}`);
  },

  /** Şirketin sayfasındaki başvuruyu takibe alır veya aşamasını değiştirir. */
  trackOutside(job: Pick<Job, "id" | "title" | "company" | "url">, stage: OutsideStage = "applied") {
    update((d) => {
      const list = d.outside ?? [];
      const known = list.some((o) => o.jobId === job.id);
      return {
        ...d,
        outside: known
          ? list.map((o) => (o.jobId === job.id ? { ...o, stage } : o))
          : [{ jobId: job.id, title: job.title, company: job.company, url: job.url ?? "", stage, createdAt: Date.now() }, ...list],
      };
    });
    void save("PUT", `outside/${job.id}`, { stage });
  },
  forgetOutside(jobId: string) {
    update((d) => ({ ...d, outside: d.outside?.filter((o) => o.jobId !== jobId) }));
    void save("DELETE", `outside/${jobId}`);
  },
  /** Arka planda çalışır; olmazsa sessizce geçilir, sonraki açılışta yeniden denenir. */
  async reportMatches(ids: string[]) {
    if (remote() && (await direct("POST", "web/matches", { ids })) === null) await refresh();
  },
  setCvText(cv: CvText) {
    update((d) => ({ ...d, cv }));
    void save("PUT", "cv", cv);
  },

  /** Aramada bulunan geliştiriciyi görüşmeye çağırır; gönderilemezse false döner. */
  async inviteTalent(candidateId: string, jobId: string, slots: number[]): Promise<boolean> {
    return (await save("POST", `talent/${candidateId}/invite`, { jobId, slots })).ok;
  },

  /** Başvurusuz davette saat seçer; saat dolduysa false döner. */
  async chooseInvite(id: string, slot: string): Promise<boolean> {
    return (await save("POST", `invites/${id}/choose`, { slot })).ok;
  },
  removeInvite(id: string) {
    update((d) => ({ ...d, invites: d.invites?.filter((v) => v.id !== id) }));
    void save("DELETE", `invites/${id}`);
  },

  /** Mülakat aşamasına yalnızca davetle geçilir (bkz. invite). */
  moveStage(appId: string, stage: Exclude<Stage, "interview">) {
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (!app || app.stage === stage) return d;
      const cancelled = stage !== "offer" && stage !== "rejected" && app.interview && app.interview.status !== "declined";
      return {
        ...d,
        applications: patchApp(d, appId, (a) => ({ ...a, stage, interview: stage === "offer" ? a.interview : undefined })),
        notices: notifyCandidate(d.notices, app, cancelled ? { kind: "cancelled" } : { kind: "stage", stage }),
      };
    });
    void save("PUT", `applications/${appId}/stage`, { stage });
  },

  /** Hepsi değişir ya da hiçbiri; kaydedilemezse false döner. */
  async moveMany(ids: string[], stage: "reviewing" | "rejected", messages: Record<string, string> = {}): Promise<boolean> {
    if (remote()) return (await save("POST", "applications/bulk", { ids, stage, messages })).ok;
    for (const id of ids) {
      actions.moveStage(id, stage);
      actions.sendMessage(id, "company", messages[id] ?? "");
    }
    return true;
  },

  invite(appId: string, slots: number[], note: string) {
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (!app || slots.length === 0) return d;
      const interview: Interview = { status: "proposed", slots: [...slots].sort((a, b) => a - b), note };
      return {
        ...d,
        applications: patchApp(d, appId, (a) => ({ ...a, stage: "interview", interview })),
        notices: notifyCandidate(d.notices, app, { kind: "invited" }),
      };
    });
    if (slots.length) void save("POST", `applications/${appId}/invite`, { slots, note });
  },

  /** Saat bu arada dolduysa kaydetmez ve false döner. */
  async chooseSlot(appId: string, slot: number): Promise<boolean> {
    if (remote()) return (await save("POST", `applications/${appId}/choose`, { slot })).ok;
    let ok = false;
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (app?.interview?.status !== "proposed" || !app.interview.slots.includes(slot) || busySlots(d, appId).has(slot) || slot < Date.now()) return d;
      ok = true;
      return {
        ...d,
        applications: patchApp(d, appId, (a) => ({ ...a, interview: { ...a.interview!, status: "confirmed", chosen: slot } })),
        notices: notify(d.notices, { to: "company", kind: "confirmed", candidateId: app.candidateId, jobId: app.jobId, slot }),
      };
    });
    return ok;
  },

  declineSlots(appId: string) {
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (app?.interview?.status !== "proposed") return d;
      return {
        ...d,
        applications: patchApp(d, appId, (a) => ({ ...a, interview: { ...a.interview!, status: "declined" } })),
        notices: notify(d.notices, { to: "company", kind: "declined", candidateId: app.candidateId, jobId: app.jobId }),
      };
    });
    void save("POST", `applications/${appId}/decline`);
  },

  /**
   * `cv` verilmezse örnek tarama başlar; GitHub'a bağlanılmaz. Hesapta taramayı
   * sunucu yapar: tarayıcıdan yalnızca CV'den çıkarılan iddialar gider.
   */
  startScan(github: string, cvName: string, cv?: CvClaim[], autoUpdate = false) {
    update((d) => ({
      ...d,
      scan: {
        github,
        cvName,
        startedAt: Date.now(),
        done: false,
        ...(cv ? { live: true, cv, stage: "queued" as const, percent: 0, log: [] } : {}),
        previous: d.scan?.done ? { ...d.scan, previous: undefined } : d.scan?.previous,
      },
    }));
    if (cv) void save("POST", "scan", { github, cvName, claims: cv, consent: true, autoUpdate });
  },
  /** Tarama bu arada iptal edildiyse veya yenisi başladıysa yok sayılır. */
  scanStep: (startedAt: number, stage: ScanStage, percent: number, lines: string[]) =>
    update((d) =>
      d.scan?.startedAt !== startedAt || d.scan.done
        ? d
        : { ...d, scan: { ...d.scan, stage, percent, log: [...new Set([...(d.scan.log ?? []), ...lines])].slice(-150) } }
    ),
  scanFail: (startedAt: number, error: NonNullable<Scan["error"]>) =>
    update((d) => (d.scan?.startedAt !== startedAt || d.scan.done ? d : { ...d, scan: { ...d.scan, error } })),
  retryScan() {
    update((d) => (d.scan?.error ? { ...d, scan: { ...d.scan, error: undefined, startedAt: Date.now(), stage: "queued", percent: 0, log: [] } } : d));
    void save("POST", "scan/retry");
  },
  finishLiveScan: (startedAt: number, profile: Candidate) =>
    update((d) =>
      d.scan?.startedAt !== startedAt || d.scan.done
        ? d
        : {
            ...d,
            profile,
            // Başka bir hesap taranırsa eski yayın izni ona geçmez.
            publicProfile: d.publicProfile && d.profile?.github === profile.github,
            scan: { github: profile.github, cvName: d.scan.cvName, startedAt, done: true, live: true, log: d.scan.log },
            notices: notify(d.notices, { to: "candidate", kind: "scanDone" }),
          }
    ),
  finishScan: () =>
    update((d) =>
      !d.scan || d.scan.live || d.scan.done || Date.now() - d.scan.startedAt < SCAN_MS
        ? d
        : d.scan.replay
        ? { ...d, scan: { ...d.scan, done: true, live: true, replay: undefined } }
        : { ...d, profile: null, publicProfile: d.publicProfile && !d.profile, scan: { ...d.scan, done: true, previous: undefined }, notices: notify(d.notices, { to: "candidate", kind: "scanDone" }) }
    ),
  cancelScan() {
    update((d) => (d.scan?.done ? d : { ...d, scan: d.scan?.previous ?? null }));
    void save("DELETE", "scan");
  },
  setPublicProfile(on: boolean) {
    update((d) => ({ ...d, publicProfile: on }));
    void save("PUT", "public", { on });
  },

  setAutoUpdate(on: boolean) {
    update((d) => ({ ...d, autoUpdate: on }));
    void save("PUT", "auto-update", { on });
  },
  setSearches(searches: SavedSearch[]) {
    update((d) => ({ ...d, searches }));
    void save("PUT", "searches", { items: searches });
  },
  setTemplates(templates: MessageTemplate[]) {
    update((d) => ({ ...d, templates }));
    void save("PUT", "templates", { items: templates });
  },
  setDiscoverable(on: boolean) {
    update((d) => ({ ...d, discoverable: on }));
    void save("PUT", "discoverable", { on });
  },

  addNote(candidateId: string, text: string) {
    update((d) => ({ ...d, notes: [{ id: uid(), candidateId, text: text.trim(), at: Date.now() }, ...d.notes] }));
    void save("POST", "notes", { candidateId, text });
  },
  removeNote(id: string) {
    update((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }));
    void save("DELETE", `notes/${id}`);
  },

  /** Kaydedilemezse false döner. */
  async assess(appId: string, ratings: Record<string, number>, note: string): Promise<boolean> {
    if (remote()) return (await save("PUT", `applications/${appId}/assessment`, { ratings, note })).ok;
    update((d) => ({ ...d, assessments: [{ appId, ratings, note, at: Date.now() }, ...(d.assessments ?? []).filter((a) => a.appId !== appId)] }));
    return true;
  },

  /** Dosya sunucuda incelenir. Başarılıysa null, değilse sunucunun açıklaması döner. */
  dispute: (body: { skill: string; url: string; note: string; remove: boolean }) => changeEvidence("web/disputes", body),
  withdrawDispute: (skill: string) => changeEvidence("web/disputes/withdraw", { skill, remove: false }),

  sendMessage(appId: string, from: Role, text: string) {
    if (!text.trim()) return;
    update((d) =>
      !d.applications.some((a) => a.id === appId)
        ? d
        : { ...d, messages: [...d.messages, { id: uid(), appId, from, text: text.trim(), at: Date.now(), read: false }] }
    );
    void save("POST", `applications/${appId}/messages`, { text });
  },
  /** Karşı tarafın yazdıkları, konuşma açılınca okunmuş sayılır. */
  readThread(appId: string, reader: Role) {
    if (!db.messages.some((m) => m.appId === appId && m.from !== reader && !m.read)) return;
    update((d) => ({ ...d, messages: d.messages.map((m) => (m.appId === appId && m.from !== reader ? { ...m, read: true } : m)) }));
    void save("POST", `applications/${appId}/read`);
  },

  startTour: () =>
    update((d) => {
      if (d.tour) return d;
      const base = { ...d, tour: null };
      const startedAt = Date.now();
      const real = d.scan?.live && d.scan.done ? { scan: d.scan, profile: d.profile } : null;
      return { ...stateAt(0, seed(startedAt), real, startedAt), tour: { step: 0, startedAt, base, real } };
    }),
  goTour: (step: number) =>
    update((d) => {
      if (!d.tour || step < 0 || step >= TOUR_STEPS.length) return d;
      const { startedAt, base } = d.tour;
      // Sunum sırasında başlatılan gerçek tarama sonraki adımlarda da kullanılır.
      const real = d.scan?.live && !d.scan.error && d.scan.startedAt >= startedAt ? { scan: d.scan, profile: d.profile } : (d.tour.real ?? null);
      return { ...stateAt(step, seed(startedAt), real, startedAt), tour: { step, startedAt, base, real } };
    }),
  endTour() {
    update((d) => d.tour?.base ?? d);
    void refresh();
  },

  markRead(role: Role, id?: string) {
    update((d) => ({ ...d, notices: d.notices.map((n) => (n.to === role && (!id || n.id === id) ? { ...n, read: true } : n)) }));
    void save("POST", "notices/read", { id: id ?? null });
  },

  /** Hatayı form kendisi gösterir. */
  async updateAccount(info: AccountInfo): Promise<string | null> {
    const account = getAccount();
    if (!account) return "";
    const problem = await direct("PUT", "web/account", info);
    if (problem === null && getAccount() === account) {
      setAccount({ ...account, name: info.name, github: info.github });
      rev = "";
      await refresh();
    }
    return problem;
  },
  /** GitHub ile açılmış hesaba e-posta ve şifre ekler. */
  async setPassword(email: string, password: string): Promise<string | null> {
    rekeying = true;
    const problem = await direct<{ token: string }>("POST", "auth/set-password", { email, password }, (data) => {
      const account = getAccount();
      if (account && data?.token) setAccount({ ...account, token: data.token });
    });
    rekeying = false;
    if (problem === null) {
      rev = "";
      await refresh();
    }
    return problem;
  },
  /** Öteki cihazlardaki oturumlar kapanır; bu sekme sunucunun verdiği yeni anahtarla sürer. */
  async changePassword(oldPassword: string, newPassword: string): Promise<string | null> {
    rekeying = true;
    const problem = await direct<{ token: string }>("POST", "auth/change-password", { userId: getAccount()?.id, oldPassword, newPassword }, (data) => {
      const account = getAccount();
      if (account && data?.token) setAccount({ ...account, token: data.token });
    });
    rekeying = false;
    return problem;
  },

  /** Hesaba bağlı bütün kayıtları JSON dosyası olarak indirir. */
  async downloadData(): Promise<boolean> {
    const account = getAccount();
    if (!account) return false;
    try {
      const data = await request("GET", "web/export", undefined, account.token);
      downloadFile("devmatch-verilerim.json", "application/json", JSON.stringify(data, null, 2));
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401 && getAccount() === account) signOut();
      return false;
    }
  },
  /** Geri alınamaz. Başarılıysa oturumu kapatır ve null döner. */
  async deleteAccount(password: string): Promise<string | null> {
    const account = getAccount();
    const problem = await direct("POST", "web/account/delete", { password });
    if (problem === null && getAccount() === account) signOut();
    return problem;
  },

  dismissFailure: () => setSync({ failed: null }),

  /** Yalnızca örnek veriler sıfırlanır; hesaptaki kayıtlara dokunmaz. */
  reset: () => {
    if (!getAccount()) commit(seed());
  },
};
