import data from "../data/accuracy.json";

export type SetName = "A" | "B";
export const TECHNOLOGIES = data.technologies;
export const reposOf = (set: SetName) => data.repos.filter((r) => r.set === set);

/** Oranın %95 güven aralığı (Wilson); örneklem küçükken yüzdenin ne kadar oynayabileceğini gösterir. */
export function interval(hit: number, total: number): [number, number] {
  const z = 1.96;
  const p = hit / total;
  const d = 1 + z ** 2 / total;
  const mid = (p + z ** 2 / (2 * total)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / total + z ** 2 / (4 * total ** 2))) / d;
  return [Math.floor((mid - half) * 100), Math.ceil((mid + half) * 100)];
}

/** Bütün sayılar repo kayıtlarından toplanır; sayfada elle yazılmış sonuç yoktur. */
export function totals(set: SetName) {
  const repos = reposOf(set);
  const sum = (n: (r: (typeof repos)[number]) => number) => repos.reduce((s, r) => s + n(r), 0);
  const present = sum((r) => r.present);
  const right = sum((r) => r.verified.right.length);
  return {
    repos: repos.length,
    present,
    unsure: sum((r) => r.unsure),
    right,
    verified: right + sum((r) => r.verified.wrong.length),
    found: present - sum((r) => r.missed.length),
    partial: sum((r) => r.partial.right.length + r.partial.wrong.length),
    partialWrong: sum((r) => r.partial.wrong.length),
  };
}
