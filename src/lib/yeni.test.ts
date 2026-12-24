import { expect, it } from "vitest";
import { ME, CANDIDATES } from "../data/candidates";
import { seedJobs } from "../data/seed";
import type { Candidate, Job } from "../types";
import { matchJob } from "./match";
import { marketOf } from "./market";
import { goodMatches } from "./matchNotices";
import { noticesOf, seed } from "./store";
import { tailoredCv } from "./tailoredCv";

const claim = (id: string, skill: string, status: "verified" | "partial" | "missing") => ({ id, text: skill, status, skills: [skill], snippets: [] });
const me: Candidate = {
  ...CANDIDATES[0], id: ME, archScore: 80, actScore: 80, extra: [],
  claims: [claim("1", "C#", "verified"), claim("2", "Docker", "partial"), claim("3", "Kafka", "missing")],
  live: { at: 1, cv: true, repos: 2, eligible: 2, files: 5, signals: [] },
  timeline: [{ skill: "C#", from: 1, to: 2, repos: ["api"] }],
  repos: [
    { name: "site", language: "HTML", color: "", commits: 90, description: "" },
    { name: "api", language: "C#", color: "", commits: 5, description: "" },
  ],
};
const job = (id: string, stack: string[], extra: Partial<Job> = {}): Job => ({ ...seedJobs(1)[0], id, stack, company: id, ...extra });

it("piyasa özeti kapalı ilanı saymaz, aynı teknolojiyi bir ilanda bir kez sayar", () => {
  const m = marketOf([job("a", ["C#", "c#", "Docker"]), job("b", ["C#"]), job("c", ["Go"], { closed: true })], me);
  expect(m).toMatchObject({ jobs: 2, companies: 2 });
  expect(m.demand).toEqual([{ skill: "C#", jobs: 2, status: "verified" }, { skill: "Docker", jobs: 1, status: "partial" }]);
});
it("sıradaki adım, kanıtlanınca %70'i geçen ilanları sayar", () => {
  const go = job("a", ["C#", "Go"]);
  expect(matchJob(me, go).score).toBeLessThan(70);
  const m = marketOf([go, job("b", ["Go", "Rust", "Kafka", "Scala"])], me);
  expect(m.unlocks[0]).toMatchObject({ skill: "Go", jobs: 2, opens: 1 });
  expect(m.unlocks.some((u) => u.skill === "C#")).toBe(false);
});
it("CV'ye yalnızca kanıtlanan teknoloji girer, ilgili proje öne geçer", () => {
  const cv = tailoredCv(me, job("a", ["C#", "Docker", "Kafka", "Go"]), 10);
  expect(cv.wanted).toEqual([{ skill: "C#", span: { from: 1, to: 2 }, repos: ["api"] }]);
  expect(cv.left).toEqual(["Docker", "Kafka", "Go"]);
  expect(cv.others).toEqual([]);
  expect(cv.projects.map((x) => x.name)).toEqual(["api", "site"]);
});
it("uyan ilanlar puana göre sıralanır, yayından kalkanın bildirimi gizlenir", () => {
  const jobs = [job("a", ["Go"]), job("b", ["C#", "Docker"]), job("c", ["C#"])];
  expect(goodMatches(me, jobs)).toEqual(["c", "b"]);
  const d = { ...seed(), notices: [{ id: "n", to: "candidate" as const, kind: "match" as const, jobId: "c", at: 1, read: false }] };
  expect(noticesOf(d, "candidate")).toHaveLength(0);
  expect(noticesOf(d, "candidate", jobs)).toHaveLength(1);
});
