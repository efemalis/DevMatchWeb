import { expect, it } from "vitest";
import type { Job } from "../types";
import { topTags } from "./tags";

it("süzgeç, ilanlarda en çok istenen teknolojilerden oluşur", () => {
  const jobs = [["Go", "SQL"], ["sql", "Docker"], ["SQL"]].map((stack) => ({ stack }) as unknown as Job);
  expect(topTags(jobs, "", 2)).toEqual(["SQL", "Go"]);
  expect(topTags(jobs, "Rust", 2)).toEqual(["SQL", "Go", "Rust"]);
  expect(topTags([], "")).toEqual([]);
});
