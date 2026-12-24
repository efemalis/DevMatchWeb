import type { Scan } from "../types";
import { fetchSnapshot, ScanError } from "./github";
import { buildProfile } from "./profile";
import { actions, getDb } from "./store";

let current: { id: number; abort: AbortController } | null = null;

const isActive = (id: number) => {
  const { scan } = getDb();
  return scan?.startedAt === id && !scan.done && !scan.error;
};

async function run(id: number, signal: AbortSignal) {
  if (!isActive(id)) return;
  const { github, cv = [] } = getDb().scan!;
  try {
    const snapshot = await fetchSnapshot(github, signal, (stage, percent, ...lines) => actions.scanStep(id, stage, percent, lines));
    actions.scanStep(id, "scoring", 92, []);
    actions.finishLiveScan(id, buildProfile(snapshot, cv, Date.now()));
  } catch (e) {
    if (signal.aborted) return;
    actions.scanFail(id, e instanceof ScanError ? { code: e.code, resetAt: e.resetAt } : { code: "network" });
  }
}

/**
 * Bekleyen gerçek taramayı yürütür. İki sekme açıksa yalnızca biri çalışır;
 * çalışan sekme kapanırsa kilit diğerine geçer. Sayfa yenilenirse baştan başlar.
 */
export function syncScan(scan: Scan | null) {
  const id = scan?.live && !scan.done && !scan.error ? scan.startedAt : null;
  if (current?.id === id) return;
  current?.abort.abort();
  current = null;
  if (id === null) return;
  const abort = new AbortController();
  current = { id, abort };
  const { locks } = navigator;
  if (!locks) return void run(id, abort.signal);
  locks.request("devmatch-scan", { signal: abort.signal }, () => run(id, abort.signal)).catch(() => {
    /* Sıra beklerken iptal edildi. */
  });
}
