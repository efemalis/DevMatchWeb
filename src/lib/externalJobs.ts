import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Job } from "../types";
import { request } from "./api";
import { parseStack } from "./jobForm";
import { readJobText } from "./jobText";
import { DEFAULT_WEIGHTS } from "./match";
import { getAccount } from "./session";
import { useDb } from "./store";

/** Sunucunun, şirketlerin kariyer sayfalarından topladığı ilan. */
export interface ExternalJob {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: string;
  employment: string;
  text: string;
  url: string;
  createdAt: number;
}

const ROLE = /looking for|seeking|searching for|as an? .{3,60}, you|arıyoruz|aramaktayız/i;

/** Teknolojiler ve beklentiler ilan metninden okunur; başvuru şirketin sayfasında yapılır. */
export function toJob(x: ExternalJob): Job {
  const { form } = readJobText(`${x.title}\n${x.text}`);
  // Çoğu ilan şirketi tanıtarak başlar; pozisyonu anlatan cümle varsa o gösterilir.
  const about = x.text.split("\n").find((l) => !l.startsWith("•") && l.length <= 600 && ROLE.test(l));
  return {
    id: x.id,
    title: x.title,
    company: x.company,
    location: x.location,
    workMode: x.workMode,
    employment: x.employment,
    // Metinde geçen "senior ekip" gibi sözler kıdem sayılmaz.
    seniority: readJobText(x.title).form.seniorityLevel ?? "",
    summary: shorten(about ?? form.roleSummary ?? "", 400),
    stack: parseStack(form.jobStackInput ?? ""),
    expectations: form.expectationsText?.split("\n").map((l) => l.replace(/[,;]\s*$/, "")) ?? [],
    team: "",
    about: "",
    salary: "",
    education: "",
    conditions: [],
    benefits: [],
    weights: DEFAULT_WEIGHTS,
    createdAt: x.createdAt,
    url: x.url,
  };
}

const shorten = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max).replace(/[\s,;]+\S*$/, "")}…`);

/** Şirketler bazı ilanları yıllarca açık tutar; o tarih ilanın eskidiğini göstermez. */
export const showsDate = (job: Job) => !job.url || Date.now() - job.createdAt < 365 * 24 * HOUR;

const HOUR = 3_600_000;
let cache: { at: number; jobs?: Job[]; failed?: boolean } = { at: 0 };
let pending = false;
const listeners = new Set<() => void>();

/** Menü ve sayfa aynı anda istese de sunucuya tek istek gider. */
async function load() {
  if (pending || Date.now() - cache.at < HOUR) return;
  pending = true;
  try {
    const list = await request<ExternalJob[]>("GET", "web/external-jobs", undefined, getAccount()?.token);
    cache = { at: Date.now(), jobs: (list ?? []).filter((x) => x.url.startsWith("https://")).map(toJob) };
  } catch {
    // Sitedeki ilanlar bu listeye bağlı değildir; bir sonraki açılışta yeniden denenir.
    cache = { ...cache, failed: true };
  }
  pending = false;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Yalnızca hesapta yüklenir: örnek gezinti ve sunum sunucusuz çalışır. */
export function useExternalJobs(): { jobs: Job[]; loading: boolean } {
  const { account } = useDb();
  const wanted = account?.role === "candidate";
  const { jobs, failed } = useSyncExternalStore(subscribe, () => cache);

  useEffect(() => {
    if (!wanted) return;
    void load();
    const timer = window.setInterval(() => void load(), 5 * 60_000); // Yalnızca bir saati dolunca istek gider.
    return () => window.clearInterval(timer);
  }, [wanted]);

  return { jobs: wanted && jobs ? jobs : NONE, loading: wanted && !jobs && !failed };
}
const NONE: Job[] = [];

/** Sitedeki ve şirket sayfalarındaki ilanlar birlikte. */
export function useAllJobs() {
  const db = useDb();
  const { jobs, loading } = useExternalJobs();
  return { jobs: useMemo(() => [...db.jobs, ...jobs], [db.jobs, jobs]), loading };
}
