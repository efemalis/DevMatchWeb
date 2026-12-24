import { useEffect, useRef } from "react";
import type { Candidate, Job } from "../types";
import { useExternalJobs } from "./externalJobs";
import { GOOD_MATCH, jobScore } from "./match";
import { actions, useDb } from "./store";

/** İyi uyan ilanlar, en uygunu başta. */
export const goodMatches = (me: Candidate, jobs: Job[]) =>
  jobs
    .map((job) => ({ job, score: jobScore(me, job) ?? 0 }))
    .filter((x) => x.score >= GOOD_MATCH)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.job.id);

/** Şirket sayfalarından gelen ilanlardan uyanları sunucuya bildirir; hangilerinin yeni olduğuna sunucu karar verir. */
export function useMatchNotices() {
  const { account, profile, scan } = useDb();
  const { jobs } = useExternalJobs();
  const sent = useRef("");
  const ready = account?.role === "candidate" && scan?.done;
  useEffect(() => {
    if (!ready || !profile) return;
    const ids = goodMatches(profile, jobs);
    const key = ids.join();
    if (!key || key === sent.current) return;
    sent.current = key;
    void actions.reportMatches(ids);
  }, [ready, profile, jobs]);
}
