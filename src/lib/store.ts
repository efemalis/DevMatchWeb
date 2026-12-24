import { useSyncExternalStore } from "react";
import { CANDIDATES, ME, MY_PROFILE } from "../data/candidates";
import { COMPANY, seedApplications, seedJobs } from "../data/seed";
import type { Application, Candidate, CvClaim, Interview, Job, Message, Note, Notice, Role, Scan, ScanStage, Stage, Weights } from "../types";
import { SCAN_MS } from "./scan";
import { stateAt, TOUR_STEPS, type RealScan } from "./tour";

/**
 * Tarayıcıda saklanan örnek veritabanı. Ekranlar yalnızca `useDb` ve `actions`
 * kullanır; DevMatch.Api bağlanınca değişecek tek yer bu dosyadır.
 */
export interface Db {
  version: 2;
  jobs: Job[];
  applications: Application[];
  savedCandidates: string[];
  savedJobs: string[];
  notices: Notice[];
  scan: Scan | null;
  publicProfile: boolean;
  /** Gerçek taramanın sonucu; yoksa demo geliştirici örnek profili kullanır. */
  profile: Candidate | null;
  notes: Note[];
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

let db = load(readStorage()) ?? seed();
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
  db = load(readStorage()) ?? db;
  commit(fn(db));
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    db = load(e.newValue) ?? seed();
    emit();
  });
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

/** Demo geliştirici, taraması varsa gerçek profiliyle görünür. */
export const findCandidate = (d: Db, id?: string): Candidate | undefined =>
  id === ME ? (d.profile ?? MY_PROFILE) : CANDIDATES.find((c) => c.id === id);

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

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export const isCompanyJob = (job?: Job) => job?.company === COMPANY;

/** Şirketin başka bir adayla kesinleşmiş görüşme saatleri. */
export const busySlots = (d: Db, exceptAppId?: string) =>
  new Set(
    d.applications
      .filter((a) => a.id !== exceptAppId && a.interview?.status === "confirmed" && isCompanyJob(d.jobs.find((j) => j.id === a.jobId)))
      .map((a) => a.interview!.chosen!)
  );

export const actions = {
  toggleSavedCandidate: (id: string) => update((d) => ({ ...d, savedCandidates: toggle(d.savedCandidates, id) })),
  toggleSavedJob: (id: string) => update((d) => ({ ...d, savedJobs: toggle(d.savedJobs, id) })),

  publishJob(job: Omit<Job, "id" | "createdAt">) {
    const id = `job-${uid()}`;
    update((d) => ({
      ...d,
      jobs: [{ ...job, id, createdAt: Date.now() }, ...d.jobs],
      notices: notify(d.notices, { to: "candidate", kind: "newJob", jobId: id }),
    }));
    return id;
  },

  setWeights: (jobId: string, weights: Weights) =>
    update((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === jobId ? { ...j, weights } : j)) })),

  /** Aynı ilana ikinci başvuru kaydedilmez. */
  apply(jobId: string) {
    update((d) => {
      const id = `${jobId}--${ME}`;
      const job = d.jobs.find((j) => j.id === jobId);
      if (!job || !d.scan?.done || d.applications.some((a) => a.id === id)) return d;
      return {
        ...d,
        applications: [{ id, jobId, candidateId: ME, stage: "applied", createdAt: Date.now() }, ...d.applications],
        notices: isCompanyJob(job) ? notify(d.notices, { to: "company", kind: "applied", candidateId: ME, jobId }) : d.notices,
      };
    });
  },

  /** Mülakat aşamasına yalnızca davetle geçilir (bkz. invite). */
  moveStage(appId: string, stage: Exclude<Stage, "interview">) {
    update((d) => {
      const app = d.applications.find((a) => a.id === appId);
      if (!app || app.stage === stage) return d;
      const cancelled = stage !== "offer" && app.interview && app.interview.status !== "declined";
      return {
        ...d,
        applications: patchApp(d, appId, (a) => ({ ...a, stage, interview: stage === "offer" ? a.interview : undefined })),
        notices: notifyCandidate(d.notices, app, cancelled ? { kind: "cancelled" } : { kind: "stage", stage }),
      };
    });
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
  },

  /** Saat bu arada dolduysa kaydetmez ve false döner. */
  chooseSlot(appId: string, slot: number) {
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
  },

  /** `cv` verilmezse örnek tarama başlar; GitHub'a bağlanılmaz. */
  startScan: (github: string, cvName: string, cv?: CvClaim[]) =>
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
    })),
  /** Tarama bu arada iptal edildiyse veya yenisi başladıysa yok sayılır. */
  scanStep: (startedAt: number, stage: ScanStage, percent: number, lines: string[]) =>
    update((d) =>
      d.scan?.startedAt !== startedAt || d.scan.done
        ? d
        : { ...d, scan: { ...d.scan, stage, percent, log: [...new Set([...(d.scan.log ?? []), ...lines])].slice(-150) } }
    ),
  scanFail: (startedAt: number, error: NonNullable<Scan["error"]>) =>
    update((d) => (d.scan?.startedAt !== startedAt || d.scan.done ? d : { ...d, scan: { ...d.scan, error } })),
  retryScan: () => update((d) => (d.scan?.error ? { ...d, scan: { ...d.scan, error: undefined, startedAt: Date.now(), stage: "queued", percent: 0, log: [] } } : d)),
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
  cancelScan: () => update((d) => (d.scan?.done ? d : { ...d, scan: d.scan?.previous ?? null })),
  setPublicProfile: (on: boolean) => update((d) => ({ ...d, publicProfile: on })),

  addNote: (candidateId: string, text: string) =>
    update((d) => ({ ...d, notes: [{ id: uid(), candidateId, text: text.trim(), at: Date.now() }, ...d.notes] })),
  removeNote: (id: string) => update((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })),

  sendMessage: (appId: string, from: Role, text: string) =>
    update((d) =>
      !text.trim() || !d.applications.some((a) => a.id === appId)
        ? d
        : { ...d, messages: [...d.messages, { id: uid(), appId, from, text: text.trim(), at: Date.now(), read: false }] }
    ),
  /** Karşı tarafın yazdıkları, konuşma açılınca okunmuş sayılır. */
  readThread: (appId: string, reader: Role) =>
    update((d) =>
      d.messages.some((m) => m.appId === appId && m.from !== reader && !m.read)
        ? { ...d, messages: d.messages.map((m) => (m.appId === appId && m.from !== reader ? { ...m, read: true } : m)) }
        : d
    ),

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
  endTour: () => update((d) => d.tour?.base ?? d),

  markRead: (role: Role, id?: string) =>
    update((d) => ({ ...d, notices: d.notices.map((n) => (n.to === role && (!id || n.id === id) ? { ...n, read: true } : n)) })),

  reset: () => commit(seed()),
};
