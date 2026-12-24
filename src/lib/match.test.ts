import { expect, it } from "vitest";
import { CANDIDATES } from "../data/candidates";
import { seedJobs } from "../data/seed";
import { scoreOf } from "./match";

it("taranmamış adaya sıfır değil, puansız denir", () => {
  const [job] = seedJobs(Date.now());
  const [candidate] = CANDIDATES;
  expect(scoreOf(candidate, job)).toBeGreaterThan(0);
  expect(scoreOf({ ...candidate, claims: [], repos: [], archScore: 0, actScore: 0 }, job)).toBeNull();
});
