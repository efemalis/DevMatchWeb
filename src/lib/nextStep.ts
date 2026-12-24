import type { Job } from "../types";
import { ME } from "../data/candidates";
import type { MessageKey } from "./i18n";
import { GOOD_MATCH, jobScore } from "./match";
import { findCandidate, type Db } from "./store";

export interface NextStep {
  /** "Sonra" denince bu kimlikle saklanır. */
  id: string;
  text: MessageKey;
  cta: MessageKey;
  to: string;
  params?: Record<string, string | number>;
  /** Görüşme saati; metindeki {slot} yerine yazılır. */
  slot?: number;
  /** Ertelenemeyen adım. */
  must?: boolean;
}

const SOON = 48 * 3_600_000;

/** Geliştiricinin yapabileceği işler, en önemlisi başta. */
export function stepsFor(db: Db, jobs: Job[], now = Date.now()): NextStep[] {
  if (!db.scan) return [{ id: "scan", text: "job.scanFirst", cta: "job.scanCta", to: "/kanitlarim", must: true }];
  const steps: NextStep[] = [];
  const jobOf = (id: string) => jobs.find((j) => j.id === id);
  const mine = db.applications.filter((a) => a.candidateId === ME && a.stage !== "rejected");

  if (db.scan.error) steps.push({ id: `error-${db.scan.startedAt}`, text: "next.scanError", cta: "next.look", to: "/kanitlarim", must: true });
  for (const a of mine) {
    if (a.interview?.status !== "proposed" || !a.interview.slots.some((s) => s > now)) continue;
    const job = jobOf(a.jobId);
    steps.push({ id: `slot-${a.id}`, text: "next.slot", cta: "next.slotCta", to: "/basvurular", params: { company: job?.company ?? "", job: job?.title ?? "" } });
  }
  for (const v of db.invites ?? []) {
    if (!v.chosen && v.slots.some((s) => !s.busy && (!s.at || s.at > now))) steps.push({ id: `invite-${v.id}`, text: "next.invite", cta: "next.slotCta", to: "/basvurular#davetler", params: { company: v.name } });
  }
  const meetings = mine
    .filter((a) => a.interview?.status === "confirmed" && a.interview.chosen! > now && a.interview.chosen! - now < SOON)
    .sort((a, b) => a.interview!.chosen! - b.interview!.chosen!);
  for (const a of meetings) steps.push({ id: `meet-${a.id}`, text: "next.meeting", cta: "next.meetingCta", to: "/takvim", slot: a.interview!.chosen!, params: { company: jobOf(a.jobId)?.company ?? "" } });
  for (const a of mine) {
    if (db.messages.some((m) => m.appId === a.id && m.from === "company" && !m.read)) steps.push({ id: `msg-${a.id}-${db.messages.length}`, text: "next.message", cta: "next.messageCta", to: `/mesajlar?app=${a.id}`, params: { company: jobOf(a.jobId)?.company ?? "" } });
  }

  const me = findCandidate(db, ME);
  if (!db.scan.done || !me) return steps;
  if (me.verified === false) steps.push({ id: "github", text: "next.github", cta: "own.connect", to: "/kanitlarim#dogrula" });
  if (me.live && !me.live.cv) steps.push({ id: "cv", text: "next.cv", cta: "next.cvCta", to: "/kanitlarim?tara=1" });
  const taken = new Set([...db.applications.filter((a) => a.candidateId === ME).map((a) => a.jobId), ...(db.outside ?? []).map((o) => o.jobId)]);
  const best = jobs
    .filter((j) => !j.closed && !taken.has(j.id))
    .map((job) => ({ job, score: jobScore(me, job) ?? 0 }))
    .filter((x) => x.score >= GOOD_MATCH)
    .sort((a, b) => b.score - a.score || b.job.createdAt - a.job.createdAt);
  for (const { job, score } of best.slice(0, 5)) steps.push({ id: `job-${job.id}`, text: "next.job", cta: "next.look", to: `/ilanlar/${job.id}`, params: { job: job.title, company: job.company, score } });
  return steps;
}

const KEY = "devmatch.later";
const LATER = 3 * 86_400_000;

/** Ertelenen adımlar üç gün sonra yeniden önerilir. */
export function postponed(now = Date.now()): Record<string, number> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    return Object.fromEntries(Object.entries(all).filter(([, until]) => until > now));
  } catch {
    return {};
  }
}
export function postpone(id: string, now = Date.now()): Record<string, number> {
  const next = { ...postponed(now), [id]: now + LATER };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* Erteleme yalnızca bu sayfada geçerli olur. */
  }
  return next;
}
