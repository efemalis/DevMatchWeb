import { expect, it } from "vitest";
import { toJob } from "./externalJobs";
import { jobScore } from "./match";
import { buildProfile } from "./profile";
import { API, snapshot } from "../test/fixtures";
import { ME, CANDIDATES } from "../data/candidates";

const X = {
  id: "x", title: "Backend Engineer", company: "Örnek", location: "İstanbul", workMode: "Hibrit", employment: "", url: "https://ornek.test/1", createdAt: 1,
  text: "Örnek was founded in 2012 and serves millions of people.\nWe are looking for a Backend Engineer to join our senior team.\nRequirements:\n• Experience with C# and Docker\n• Kafka is a plus",
};

it("şirket sayfasındaki ilanın teknolojileri, pozisyon cümlesi ve adresi okunur", () => {
  expect(toJob(X)).toMatchObject({ stack: ["C#", "Docker"], seniority: "", url: X.url, summary: "We are looking for a Backend Engineer to join our senior team." });
  expect(toJob({ ...X, title: "Software Engineer (New Grad)" }).seniority).toBe("Junior");
});
it("yeterli teknoloji geçmeyen ilana puan verilmez", () => {
  const me = { ...CANDIDATES[0], ...buildProfile(snapshot(API), [], 1), id: ME };
  expect(jobScore(me, toJob({ ...X, text: "Join us." }))).toBeNull();
  expect(jobScore(me, toJob({ ...X, text: "Experience with C#" }))).toBeNull();
  expect(jobScore(me, toJob(X))).toBeGreaterThan(0);
});
