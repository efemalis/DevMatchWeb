import { useNavigate } from "react-router-dom";
import { fmtAgo, fmtSlot } from "../../lib/dates";
import { useAllJobs } from "../../lib/externalJobs";
import { useT } from "../../lib/prefs";
import { actions, findCandidate, noticesOf, useDb, type Db } from "../../lib/store";
import type { Notice, Role } from "../../types";
import GlassDialog from "../ui/GlassDialog";

function linkOf(n: Notice, db: Db) {
  if (n.kind === "newJob" || n.kind === "match") return `/ilanlar/${n.jobId}`;
  if (n.kind === "scanDone" || n.kind === "skills") return "/kanitlarim";
  if (n.to === "candidate") return n.jobId ? "/basvurular" : "/basvurular#davetler";
  if (!n.jobId) return "/takvim#davetler";
  // Başvurusunu geri çeken adayın sayfası kalmaz.
  if (!db.applications.some((a) => a.candidateId === n.candidateId)) return `/adaylar?job=${n.jobId}`;
  return `/adaylar/${n.candidateId}?job=${n.jobId}`;
}

export default function NotificationsDialog({ role, onClose }: { role: Role; onClose: () => void }) {
  const { t, lang } = useT();
  const db = useDb();
  const navigate = useNavigate();
  const { jobs } = useAllJobs();
  const list = noticesOf(db, role, jobs);

  const textOf = (n: Notice) => {
    const job = jobs.find((j) => j.id === n.jobId);
    const direct = !n.jobId && (n.kind === "invited" || n.kind === "cancelled");
    return t(n.stage === "rejected" ? "nt.rejected" : direct ? `nt.${n.kind as "invited" | "cancelled"}Direct` : `nt.${n.kind}`, {
      name: n.name ?? findCandidate(db, n.candidateId)?.name ?? "",
      job: job?.title ?? "",
      company: job?.company ?? "",
      skills: n.text ?? "",
      stage: n.stage ? t(`stage.${n.stage}`) : "",
      slot: n.slot ? fmtSlot(n.slot, lang) : "",
    });
  };

  return (
    <GlassDialog title={t("nt.title")} onClose={onClose} width="max-w-lg">
      {list.length === 0 && <p className="py-8 text-center text-sm text-muted">{t("nt.empty")}</p>}
      <ul className="-mx-3">
        {list.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => {
                actions.markRead(role, n.id);
                onClose();
                navigate(linkOf(n, db));
              }}
              className="flex w-full cursor-pointer items-start gap-4 rounded-2xl px-3 py-3.5 text-left transition hover:bg-tint/[0.08]"
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-tint/20" : "bg-fg shadow-[0_0_14px_3px_var(--glow)]"}`} />
              <span>
                <span className={`block text-sm leading-relaxed ${n.read ? "text-soft" : "font-medium text-fg"}`}>{textOf(n)}</span>
                <span className="text-[13px] text-muted">{fmtAgo(n.at, lang)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.some((n) => !n.read) && (
        <button type="button" onClick={() => actions.markRead(role)} className="btn btn-ghost mt-4 w-full">
          {t("nt.readAll")}
        </button>
      )}
    </GlassDialog>
  );
}
