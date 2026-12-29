import { useState } from "react";
import { CANDIDATES } from "../../data/candidates";
import { seedJobs } from "../../data/seed";
import { matchJob } from "../../lib/match";
import { pointerLight } from "../../lib/pointerLight";
import { useT } from "../../lib/prefs";
import EvidenceExplorer from "../evidence/EvidenceExplorer";
import MatchBreakdown from "../match/MatchBreakdown";
import ScoreWell from "../match/ScoreWell";

const STEPS = [1, 2, 3] as const;
const candidate = CANDIDATES.find((c) => c.id === "elif-soylu")!;

/** Giriş sayfasının alt bölümü: üç adım ve altında ürünün kendi ekranları, örnek adayla. */
export default function LandingTour() {
  const { t } = useT();
  const [job] = useState(() => seedJobs(Date.now()).find((j) => j.id === "fullstack-mobile")!);
  const [claim, setClaim] = useState<string>();

  const showClaim = (id: string) => {
    setClaim(id);
    document.getElementById("kanit-ornegi")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <>
      <div {...pointerLight} className="glass rounded-[36px] p-7 sm:p-12">
        <h2 className="max-w-2xl text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-title sm:text-5xl">{t("ld.headline")}</h2>
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-soft">{t("ld.body")}</p>
        <hr className="hairline my-10" />
        <ol className="grid gap-x-12 gap-y-10 md:grid-cols-3">
          {STEPS.map((n) => (
            <li key={n}>
              <span aria-hidden="true" className="metal inline-block text-6xl font-light leading-none tracking-[-0.05em]">{n}</span>
              <h3 className="mt-5 text-lg font-medium text-fg">{t(`ld.s${n}`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-soft">{t(`ld.s${n}d`)}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative mt-24 sm:mt-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[34vw] top-24 aspect-[8/5] w-[1350px] -scale-x-100 bg-(image:--art) bg-cover [mask-image:radial-gradient(closest-side,#000_55%,transparent)]"
        />
        <div className="relative">
          <h2 className="max-w-2xl text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-title sm:text-5xl">{t("ld.try")}</h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-soft">{t("ld.tryd", { name: candidate.name, job: job.title })}</p>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-[300px_1fr]">
            <ScoreWell label={t("cand.match")} score={matchJob(candidate, job).score} />
            <MatchBreakdown candidate={candidate} job={job} onClaim={showClaim} />
          </div>
          <div id="kanit-ornegi" className="mt-5"><EvidenceExplorer key={claim ?? "ilk"} candidate={candidate} claimId={claim} /></div>
        </div>
      </div>
    </>
  );
}
