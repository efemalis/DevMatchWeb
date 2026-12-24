import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../lib/prefs";
import { actions, TOO_MANY } from "../../lib/store";

/** KVKK: verilerin dökümü ve hesabın kalıcı silinmesi. */
export default function AccountDataPanel({ company, noPassword }: { company: boolean; noPassword: boolean }) {
  const { t, lang } = useT();
  const [download, setDownload] = useState<"idle" | "busy" | "failed">("idle");
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [remove, setRemove] = useState({ busy: false, error: "" });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setRemove({ busy: true, error: "" });
    // Başarılıysa oturum kapanır ve bu pencere kalkar.
    const problem = await actions.deleteAccount(password);
    if (problem !== null) setRemove({ busy: false, error: problem === TOO_MANY ? t("acc.tooMany") : (lang === "tr" && problem) || t(noPassword ? "acc.saveFailed" : "dat.deleteFailed") });
  };
  return (
    <>
      <section>
        <h3 className="text-[15px] font-semibold text-fg">{t("dat.title")}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {t("dat.hint")} <Link to="/gizlilik" className="text-soft underline underline-offset-2 hover:text-fg">{t("info.privacy")}</Link>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={download === "busy"}
            onClick={async () => {
              setDownload("busy");
              setDownload((await actions.downloadData()) ? "idle" : "failed");
            }}
            className="btn btn-ghost"
          >
            {t(download === "busy" ? "dat.preparing" : "dat.download")}
          </button>
          {download === "failed" && <p role="alert" className="text-[13px] text-(--danger)">{t("dat.downloadFailed")}</p>}
        </div>
      </section>
      <hr className="hairline" />
      <section>
        <h3 className="text-[15px] font-semibold text-fg">{t("dat.delete")}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t(company ? "dat.deleteCompany" : "dat.deleteDev")}</p>
        {open ? (
          <form onSubmit={submit} className="mt-4 space-y-4">
            {noPassword ? <p className="text-[13px] leading-relaxed text-soft">{t("gh.deleteConfirm")}</p> : <label className="block">
              <span className="mb-2 block text-[13px] text-muted">{t("dat.password")}</span>
              <input type="password" autoFocus maxLength={100} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field block" />
            </label>}
            {remove.error && <p role="alert" className="text-[13px] text-(--danger)">{remove.error}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={(!noPassword && !password) || remove.busy} className="btn btn-solid">{t(remove.busy ? "dat.deleting" : "dat.deleteNow")}</button>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">{t("common.cancel")}</button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost mt-4">{t("dat.delete")}</button>
        )}
      </section>
    </>
  );
}
