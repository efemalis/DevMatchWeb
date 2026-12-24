import type { Job } from "../types";

/** İlanlarda en çok istenen teknolojiler. Seçili olan, listeye girmese de görünür kalır. */
export function topTags(jobs: Job[], selected = "", max = 7): string[] {
  const seen = new Map<string, { name: string; count: number }>();
  for (const name of jobs.flatMap((j) => j.stack)) {
    const entry = seen.get(name.toLowerCase());
    if (entry) entry.count++;
    else seen.set(name.toLowerCase(), { name, count: 1 });
  }
  const tags = [...seen.values()].sort((a, b) => b.count - a.count).slice(0, max).map((x) => x.name);
  return selected && !tags.some((x) => x.toLowerCase() === selected.toLowerCase()) ? [...tags, selected] : tags;
}
