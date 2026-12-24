import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import BadgePanel from "../components/evidence/BadgePanel";
import { DisputeAction, DisputeList } from "../components/evidence/Disputes";
import EvidenceExplorer from "../components/evidence/EvidenceExplorer";
import { FirstMatches, QuickStart } from "../components/evidence/QuickStart";
import { ConnectGitHub, OwnerBadge } from "../components/evidence/GitHubOwner";
import ScanForm from "../components/evidence/ScanForm";
import ScanProgress from "../components/evidence/ScanProgress";
import SkillTimeline from "../components/evidence/SkillTimeline";
import CopyLink from "../components/ui/CopyLink";
import PageHead from "../components/ui/PageHead";
import { ME } from "../data/candidates";
import { fmtSlot, fmtTime } from "../lib/dates";
import { useT } from "../lib/prefs";
import { actions, findCandidate, useDb } from "../lib/store";
import type { Scan } from "../types";

function ScanFailed({ scan, onChange }: { scan: Scan; onChange: () => void }) {
  const { t, lang } = useT();
  const { account } = useDb();
  const { code, resetAt } = scan.error!;
  return (
    <section role="alert" className="glass rise rounded-[32px] p-6 sm:p-9">
      <h2 className="text-2xl font-semibold tracking-tight text-fg">{t("scan.errTitle")}</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-soft">
        {code === "limit"
          ? t(resetAt ? "scan.err.limit" : "scan.err.limitLater", { when: resetAt ? fmtTime(resetAt, lang) : "" })
          : t(`scan.err.${code}`, { user: scan.github })}
      </p>
      <div className="mt-7 flex flex-wrap gap-2">
        {(code === "network" || code === "limit") && <button type="button" onClick={actions.retryScan} className="btn btn-solid">{t("scan.retry")}</button>}
        <button type="button" onClick={onChange} className={`btn ${code === "user" || code === "empty" ? "btn-solid" : "btn-ghost"}`}>{t("scan.change")}</button>
        {!account && <button type="button" onClick={() => actions.startScan("denizarslan-ornek", "")} className="btn btn-ghost">{t("scan.trySample")}</button>}
        <button type="button" onClick={actions.cancelScan} className="btn btn-ghost">{t("common.cancel")}</button>
      </div>
    </section>
  );
}

export default function MyEvidencePage() {
  const { t, lang } = useT();
  const db = useDb();
  const { scan, publicProfile } = db;
  const [params, setParams] = useSearchParams();
  const [again, setAgain] = useState(params.has("tara"));
  const linked = db.account?.githubLinked;

  if (!scan && !again && linked) {
    return (
      <>
        <PageHead title={t("me.title")} />
        <div className="mt-8"><QuickStart user={linked} onStart={() => setParams({ ilk: "1" }, { replace: true })} onForm={() => setAgain(true)} /></div>
      </>
    );
  }

  if (!scan || again) {
    return (
      <>
        <PageHead title={t("me.title")} />
        {!scan && db.account && !linked && <ConnectGitHub onScan={() => setAgain(true)} />}
        <div className="mt-8"><ScanForm initial={db.account?.githubLinked || (scan?.live ? scan.github : "")} onCancel={scan || linked ? () => setAgain(false) : undefined} /></div>
      </>
    );
  }
  if (!scan.done) {
    return (
      <>
        <PageHead title={t("me.title")} />
        <div className="mt-8">{scan.error ? <ScanFailed scan={scan} onChange={() => setAgain(true)} /> : <ScanProgress scan={scan} />}</div>
      </>
    );
  }

  const me = findCandidate(db, ME)!;
  const { live } = me;
  const locked = me.verified === false;
  const report = `/p/${db.account?.id ?? ME}`;
  return (
    <>
      <PageHead title={t("me.title")} subtitle={live ? `${me.name} · ${t("me.liveFrom", { user: me.github, when: fmtSlot(live.at, lang) })}` : `${t("me.sample")}: ${me.name} · ${me.title}`}>
        <button type="button" onClick={() => setAgain(true)} className="btn btn-ghost">{t("scan.again")}</button>
      </PageHead>
      {live && (
        <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-muted">
          {t("me.coverage", { n: live.repos, total: live.eligible, files: live.files })}
          {!live.cv && ` ${t("me.noCv")}`}
          {!me.authors && ` ${t("aut.rescan")}`}{" "}
          <Link to="/dogruluk" className="text-soft underline underline-offset-2 hover:text-fg">{t("info.accuracy")}</Link>
        </p>
      )}
      <OwnerBadge candidate={me} className="mt-3" />
      {locked && db.account && <ConnectGitHub user={me.github} linked={db.account.githubLinked} onScan={() => setAgain(true)} />}
      {params.has("ilk") && live && <FirstMatches />}
      <div className="mt-8"><EvidenceExplorer key={live?.at ?? 0} candidate={me} claimId={params.get("iddia") ?? undefined} action={db.account && live ? (c) => <DisputeAction key={c.id} claim={c} /> : undefined} /></div>
      {db.account && live && <DisputeList candidate={me} own />}
      <section className="glass mt-5 rounded-[30px] p-6 sm:p-8"><SkillTimeline candidate={me} /></section>
      <BadgePanel candidate={me} />

      <section className="glass mt-5 rounded-[30px] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-5">
        <label className={`flex max-w-xl items-start gap-4 ${locked ? "" : "cursor-pointer"}`}>
          <input type="checkbox" role="switch" checked={publicProfile} disabled={locked} onChange={(e) => actions.setPublicProfile(e.target.checked)} className="switch mt-0.5" />
          <span>
            <span className="block text-[15px] font-semibold text-fg">{t("me.public")}</span>
            <span className="mt-1 block text-[13px] leading-relaxed text-muted">{t(locked ? "own.publicLocked" : "me.publicHint")}</span>
          </span>
        </label>
        {publicProfile && (
          <div className="flex gap-2">
            <CopyLink path={report} />
            <Link to={report} className="btn btn-solid">{t("rep.title")}</Link>
          </div>
        )}
        </div>
        {db.account && live && (
          <>
            <hr className="hairline my-6" />
            <label className="flex max-w-xl cursor-pointer items-start gap-4">
              <input type="checkbox" role="switch" checked={Boolean(db.autoUpdate)} onChange={(e) => actions.setAutoUpdate(e.target.checked)} className="switch mt-0.5" />
              <span>
                <span className="block text-[15px] font-semibold text-fg">{t("auto.title")}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">{t("auto.hint")}</span>
              </span>
            </label>
          </>
        )}
        {db.account && (
          <>
            <hr className="hairline my-6" />
            <label className={`flex max-w-xl items-start gap-4 ${locked ? "" : "cursor-pointer"}`}>
              <input type="checkbox" role="switch" checked={Boolean(db.discoverable)} disabled={locked} onChange={(e) => actions.setDiscoverable(e.target.checked)} className="switch mt-0.5" />
              <span>
                <span className="block text-[15px] font-semibold text-fg">{t("me.discoverable")}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted">{t(locked ? "me.discoverableLocked" : "me.discoverableHint")}</span>
              </span>
            </label>
          </>
        )}
      </section>
    </>
  );
}
