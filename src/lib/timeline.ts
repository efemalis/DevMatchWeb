import type { Candidate, TimelineRow } from "../types";
import { statusOf } from "./match";

const MONTH = 30.44 * 86_400_000;

/** Eskiden yeniye; aynı anda başlayanlarda uzun süren önce gelir. */
export const byStart = (a: TimelineRow, b: TimelineRow) => a.from - b.from || b.to - a.to || a.skill.localeCompare(b.skill, "en");

/**
 * Kodda doğrulanan teknolojilerin görüldüğü repoların tarih aralığı. Gerçek
 * taramada GitHub'ın verdiği tarihler kullanılır; örnek profillerde repoya
 * yazılmış aralık. Eski taramalarda tarih olmadığı için boş döner.
 */
export function timelineOf(candidate: Candidate, now: number): TimelineRow[] {
  if (candidate.live) return candidate.timeline ?? [];
  const rows = new Map<string, TimelineRow>();
  for (const claim of candidate.claims) {
    for (const skill of claim.skills) {
      if (statusOf(claim, skill) !== "verified") continue;
      for (const { repo } of claim.snippets) {
        const span = candidate.repos.find((r) => r.name === repo)?.span;
        if (!span) continue;
        const [from, to] = span.map((m) => now - m * MONTH);
        const old = rows.get(skill);
        rows.set(skill, {
          skill,
          from: Math.min(from, old?.from ?? from),
          to: Math.max(to, old?.to ?? to),
          repos: [...new Set([...(old?.repos ?? []), repo])],
        });
      }
    }
  }
  return [...rows.values()].sort(byStart);
}

/** Aynı aralıkta görülen teknolojileri birleştirir; `label` iki satırın aynı görünüp görünmediğini söyler. */
export function groupRows(rows: TimelineRow[], label: (row: TimelineRow) => string) {
  const groups = new Map<string, { key: string; from: number; to: number; skills: string[]; repos: string[] }>();
  for (const row of rows) {
    const key = label(row);
    const g = groups.get(key) ?? { key, from: row.from, to: row.to, skills: [], repos: [] };
    g.from = Math.min(g.from, row.from);
    g.to = Math.max(g.to, row.to);
    g.skills.push(row.skill);
    g.repos = [...new Set([...g.repos, ...row.repos])];
    groups.set(key, g);
  }
  return [...groups.values()];
}

export const hasTimeline = (candidate: Candidate) => timelineOf(candidate, 0).length > 0;

/** Kısa aralıkta ay veya çeyrek, uzun aralıkta yıl başları; en çok sekiz çizgi. */
export function ticks(from: number, to: number): number[] {
  const first = new Date(from);
  const months = (to - from) / MONTH;
  const step = months <= 7 ? 1 : months <= 20 ? 3 : 12 * Math.ceil(months / 84);
  const start = step >= 12 ? 0 : Math.floor(first.getMonth() / step) * step;
  const out: number[] = [];
  for (let i = 0; ; i++) {
    const at = new Date(first.getFullYear(), start + i * step, 1).getTime();
    if (at > to) return out;
    if (at >= from) out.push(at);
  }
}
