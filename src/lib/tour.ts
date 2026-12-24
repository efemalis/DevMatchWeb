import { ME, MY_PROFILE } from "../data/candidates";
import { workdayAt } from "../data/seed";
import type { Candidate, Role, Scan } from "../types";
import type { MessageKey } from "./i18n";
import { SCAN_MS } from "./scan";
import type { Db } from "./store";

const JOB = "senior-dotnet";
const APP = `${JOB}--${ME}`;

export interface RealScan {
  scan: Scan;
  profile: Candidate | null;
}

export interface TourStep {
  role: Role;
  path: string;
  title: MessageKey;
  text: MessageKey;
  /** Sayfada kaydırılacak bölümün id'si. */
  anchor?: string;
  /** Bu adıma gelindiğinde olmuş sayılan değişiklik. */
  apply?: (d: Db, now: number) => Db;
}

const patchApp = (d: Db, patch: Partial<Db["applications"][number]>): Db => ({
  ...d,
  applications: d.applications.map((a) => (a.id === APP ? { ...a, ...patch } : a)),
});
const slots = (now: number) => [workdayAt(now, 2, 10), workdayAt(now, 2, 15, 30), workdayAt(now, 4, 11, 30)];

/** Taramadan mülakata iki dakikalık anlatım. Metinler i18n'de "tour." ile başlar. */
export const TOUR_STEPS: TourStep[] = [
  { role: "candidate", path: "/kanitlarim", title: "tour.scan", text: "tour.scan.d" },
  {
    role: "candidate", path: "/kanitlarim", title: "tour.running", text: "tour.running.d",
    // Önceden yapılmış gerçek taramanın kaydı oynatılır; sunumda başlatılan tarama olduğu gibi sürer.
    apply: (d, now) => {
      if (!d.scan) return { ...d, scan: { github: MY_PROFILE.github, cvName: "cv.pdf", startedAt: Date.now(), done: false } };
      if (!d.scan.done || d.scan.startedAt >= now || !d.scan.log?.length) return d;
      return { ...d, scan: { ...d.scan, live: undefined, replay: true, done: false, startedAt: Date.now() } };
    },
  },
  {
    role: "candidate", path: "/kanitlarim", title: "tour.evidence", text: "tour.evidence.d",
    apply: (d, now) => (d.scan?.replay
      ? { ...d, scan: { ...d.scan, live: true, replay: undefined, done: true } }
      : d.scan?.live
      ? d
      : { ...d, scan: { github: MY_PROFILE.github, cvName: "cv.pdf", startedAt: now - SCAN_MS, done: true } }),
  },
  { role: "candidate", path: `/ilanlar/${JOB}`, title: "tour.match", text: "tour.match.d" },
  { role: "candidate", path: `/ilanlar/${JOB}`, title: "tour.growth", text: "tour.growth.d", anchor: "gelisim" },
  {
    role: "candidate", path: "/basvurular", title: "tour.apply", text: "tour.apply.d",
    apply: (d, now) => ({
      ...d,
      applications: [{ id: APP, jobId: JOB, candidateId: ME, stage: "applied", createdAt: now }, ...d.applications],
      notices: [{ id: "tour-1", to: "company", kind: "applied", candidateId: ME, jobId: JOB, at: now, read: false }, ...d.notices],
    }),
  },
  { role: "company", path: `/adaylar/${ME}?job=${JOB}`, title: "tour.company", text: "tour.company.d" },
  { role: "company", path: `/adaylar/${ME}?job=${JOB}&sekme=questions`, title: "tour.questions", text: "tour.questions.d", anchor: "sekmeler" },
  {
    role: "company", path: `/pano?job=${JOB}`, title: "tour.invite", text: "tour.invite.d",
    apply: (d, now) => patchApp(d, { stage: "interview", interview: { status: "proposed", slots: slots(now), note: "" } }),
  },
  { role: "candidate", path: "/basvurular", title: "tour.pick", text: "tour.pick.d" },
  {
    role: "company", path: "/takvim", title: "tour.calendar", text: "tour.calendar.d",
    apply: (d, now) => patchApp(d, { interview: { status: "confirmed", slots: slots(now), chosen: slots(now)[0], note: "" } }),
  },
];

/** Sunumda rol değişirken sayfa kendi ana sayfasına değil, adımın sayfasına gider. */
export const tourPath = (tour: Db["tour"], role: Role) => {
  const step = tour && TOUR_STEPS[tour.step];
  return step?.role === role ? step.path : null;
};

/** Her adımın verisi baştan hesaplanır; bu yüzden geri gitmek de çalışır. */
export function stateAt(step: number, fresh: Db, real: RealScan | null, now: number): Db {
  // İlk adım boş formu gösterir. Tarama sonucu isteyen adımlarda yarım kalmış tarama yerine örnek kullanılır.
  const use = step > 0 && real && (real.scan.done || step < 3) ? real : null;
  return TOUR_STEPS.slice(0, step + 1).reduce<Db>((d, s) => s.apply?.(d, now) ?? d, { ...fresh, ...use });
}
