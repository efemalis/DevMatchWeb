import type { Scan, ScanStage } from "../types";

export const SCAN_STAGES: ScanStage[] = ["queued", "fetching", "extracting", "scoring", "done"];

const ENDS: [ScanStage, number][] = [
  ["queued", 1500],
  ["fetching", 5000],
  ["extracting", 10000],
  ["scoring", 13000],
];
export const SCAN_MS = 13000;

const LOG: [number, string][] = [
  [1700, "GET /users/{user}/repos"],
  [2500, "campus-api"],
  [3300, "campus-mobile"],
  [4200, "campus-admin"],
  [5400, "campus-api/src/Api/Api.csproj"],
  [6300, "campus-api/db/migrations/003_stock_movements.sql"],
  [7100, "campus-api/docker-compose.yml"],
  [8000, "campus-mobile/pubspec.yaml"],
  [8900, "campus-admin/package.json"],
];

/** Kayıttaki satırları dosya okuma süresine eşit yayar. */
const replayLog = (lines: string[]): [number, string][] =>
  lines.map((line, i) => [ENDS[0][1] + ((ENDS[2][1] - ENDS[0][1]) * i) / lines.length, line]);

/**
 * Gerçek tarama ilerlemesini kendisi yazar (bkz. scanRunner). Örnek taramada
 * ilerleme yalnızca başlangıç zamanından hesaplanır.
 */
export function scanProgress(scan: Scan, now: number) {
  if (scan.live) return { stage: scan.stage ?? "queued", percent: scan.percent ?? 0, log: scan.log ?? [] };
  const elapsed = scan.done ? SCAN_MS : Math.min(SCAN_MS, Math.max(0, now - scan.startedAt));
  const stage: ScanStage = ENDS.find(([, end]) => elapsed < end)?.[0] ?? "done";
  return {
    stage,
    percent: Math.round((elapsed / SCAN_MS) * 100),
    log: (scan.replay ? replayLog(scan.log ?? []) : LOG).filter(([at]) => at <= elapsed).map(([, line]) => line.replace("{user}", scan.github)),
  };
}
