import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { fmtSlot } from "../../lib/dates";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { DirectInvite, Role } from "../../types";
import Avatar from "../ui/Avatar";
import ConfirmButton from "../ui/ConfirmButton";
import SlotPicker from "./SlotPicker";

/** Başvurusu olmayan geliştiricilere, aday aramasından veya mobilden gönderilen davetler. Yoksa hiç yer kaplamaz. */
export default function DirectInvites({ role }: { role: Role }) {
  const { t, lang } = useT();
  const { invites = [] } = useDb();
  const { hash } = useLocation();
  const ref = useRef<HTMLElement>(null);
  const company = role === "company";
  const any = invites.length > 0;

  useEffect(() => {
    if (any && hash === "#davetler") ref.current?.scrollIntoView({ block: "start" });
  }, [any, hash]);

  if (!any) return null;
  const label = (slot: DirectInvite["slots"][number]) => (slot.at ? fmtSlot(slot.at, lang) : slot.text);

  return (
    <section ref={ref} id="davetler" className="glass scroll-mt-6 rounded-[30px] p-6 sm:p-8">
      <h2 className="text-lg font-semibold text-fg">{t(company ? "dir.titleCompany" : "dir.title")}</h2>
      <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">{t(company ? "dir.hintCompany" : "dir.hint")}</p>
      <ul className="mt-3">
        {invites.map((v) => {
          const chosen = v.slots.find((s) => s.text === v.chosen);
          return (
            <li key={v.id}>
              <hr className="hairline" />
              <div className="flex gap-4 py-6">
                <Avatar name={v.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="text-[15px] font-semibold text-fg">{v.name}</h3>
                    <span className="text-[13px] text-soft">{chosen ? t("inv.confirmed", { slot: label(chosen) }) : company ? t("dir.waiting") : ""}</span>
                  </div>
                  {v.role && <p className="mt-0.5 text-[13px] text-muted">{v.role}</p>}
                  {!chosen && !company && (
                    <SlotPicker
                      options={v.slots.map((s) => ({ key: s.text, label: label(s), busy: s.busy, past: s.at !== undefined && s.at < Date.now() }))}
                      onPick={(slot) => actions.chooseInvite(v.id, slot)}
                      onNone={() => actions.removeInvite(v.id)}
                    />
                  )}
                  {company && (
                    <>
                      {!chosen && <p className="mt-2 text-[13px] leading-relaxed text-soft">{v.slots.map(label).join("  ·  ")}</p>}
                      <ConfirmButton onConfirm={() => actions.removeInvite(v.id)} className="btn btn-ghost mt-4 h-9">{t("dir.cancel")}</ConfirmButton>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
