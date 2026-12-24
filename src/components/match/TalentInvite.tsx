import { Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { Candidate, Job } from "../../types";
import { SlotDialog } from "../process/InviteDialog";

/** Başvurmamış geliştiriciyi, seçili ilan için görüşmeye çağırır. */
export default function TalentInvite({ candidate, job, solid = false }: { candidate: Candidate; job?: Job; solid?: boolean }) {
  const { t } = useT();
  const { invites = [] } = useDb();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  if (invites.some((v) => v.candidateId === candidate.id)) {
    return (
      <Link to="/takvim#davetler" className="btn btn-ghost">
        <Check aria-hidden="true" className="h-4 w-4" />
        {t("tal.invited")}
      </Link>
    );
  }
  if (!job) return <span className="text-[13px] leading-snug text-muted">{t("tal.needJob")}</span>;
  return (
    <>
      <button type="button" disabled={sending} onClick={() => setOpen(true)} className={`btn ${solid ? "btn-solid" : "btn-ghost"}`}>{t("inv.title")}</button>
      {open && (
        <SlotDialog
          name={candidate.name}
          onClose={() => setOpen(false)}
          onSend={async (slots) => {
            setSending(true);
            await actions.inviteTalent(candidate.id, job.id, slots);
            setSending(false);
          }}
        />
      )}
    </>
  );
}
