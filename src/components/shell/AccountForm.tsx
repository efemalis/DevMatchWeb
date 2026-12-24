import AccountDataPanel from "./AccountDataPanel";
import { useState, type FormEvent, type ReactNode } from "react";
import { useT } from "../../lib/prefs";
import { actions, TOO_MANY, type Db } from "../../lib/store";

type State = { kind: "idle" | "saving" | "saved" } | { kind: "error"; text: string };

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-[13px] text-muted">{label}</span>
      {children}
    </label>
  );
}

function Submit({ state, disabled, label }: { state: State; disabled: boolean; label: string }) {
  const { t } = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="submit" disabled={disabled || state.kind === "saving"} className="btn btn-solid">{state.kind === "saving" ? t("jf.saving") : label}</button>
      <p role="status" className="text-[13px] text-soft">{state.kind === "saved" && t("jf.saved")}</p>
      {state.kind === "error" && <p role="alert" className="text-[13px] text-(--danger)">{state.text}</p>}
    </div>
  );
}

export default function AccountForm({ account }: { account: NonNullable<Db["account"]> }) {
  const { t, lang } = useT();
  const company = account.role === "company";
  const noPassword = account.hasPassword === false;
  const [form, setForm] = useState({ name: account.name, title: account.title, location: account.location, github: account.github });
  const [saved, setSaved] = useState<State>({ kind: "idle" });
  const [mail, setMail] = useState("");
  const [pass, setPass] = useState({ old: "", next: "" });
  const [changed, setChanged] = useState<State>({ kind: "idle" });
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k].trim() !== account[k]);

  // Sunucunun açıklaması yalnızca Türkçe yazılır.
  const problem = (text: string, fallback: string): State => ({ kind: "error", text: (lang === "tr" && text) || fallback });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setSaved({ kind: "error", text: t("acc.errName") });
    setSaved({ kind: "saving" });
    const next = { name: form.name.trim(), title: form.title.trim(), location: form.location.trim(), github: form.github.trim() };
    const failed = await actions.updateAccount(next);
    if (failed === null) setForm(next);
    setSaved(failed === null ? { kind: "saved" } : problem(failed, t("acc.saveFailed")));
  };
  const addPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pass.next.length < 6) return setChanged({ kind: "error", text: t("au.errPassword") });
    setChanged({ kind: "saving" });
    const failed = await actions.setPassword(mail.trim(), pass.next);
    if (failed === null) setPass({ old: "", next: "" });
    setChanged(failed === null ? { kind: "saved" } : problem(failed, t("acc.saveFailed")));
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pass.next.length < 6) return setChanged({ kind: "error", text: t("au.errPassword") });
    setChanged({ kind: "saving" });
    const failed = await actions.changePassword(pass.old, pass.next);
    if (failed === null) setPass({ old: "", next: "" });
    setChanged(failed === null ? { kind: "saved" } : failed === TOO_MANY ? { kind: "error", text: t("acc.tooMany") } : problem(failed, t("acc.passwordFailed")));
  };

  const text = (key: keyof typeof form, max: number, autoComplete: string) => (
    <input
      value={form[key]}
      maxLength={max}
      autoComplete={autoComplete}
      onChange={(e) => {
        setForm({ ...form, [key]: e.target.value });
        setSaved({ kind: "idle" });
      }}
      className="field block"
    />
  );
  const secret = (key: "old" | "next", autoComplete: string) => (
    <input
      type="password"
      value={pass[key]}
      maxLength={100}
      autoComplete={autoComplete}
      onChange={(e) => {
        setPass({ ...pass, [key]: e.target.value });
        setChanged({ kind: "idle" });
      }}
      className="field block"
    />
  );

  return (
    <div className="space-y-7">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t(company ? "au.companyName" : "acc.fullName")}>{text("name", 120, company ? "organization" : "name")}</Field>
          {!company && <Field label={t("acc.headline")}>{text("title", 160, "organization-title")}</Field>}
          <Field label={t("jf.location")}>{text("location", 160, "address-level1")}</Field>
          {!company && !account.githubLinked && <Field label={t("au.githubName")}>{text("github", 39, "off")}</Field>}
        </div>
        <p className="text-[13px] leading-relaxed text-muted">{account.email && `${account.email} · `}{account.githubLinked && `${t("gh.linkedName", { user: account.githubLinked })} `}{t(company ? "acc.nameHintCompany" : "acc.nameHintDev")}</p>
        <Submit state={saved} disabled={!dirty} label={t("jf.save")} />
      </form>
      <hr className="hairline" />
      {noPassword ? <form onSubmit={addPassword} className="space-y-5">
        <div>
          <h3 className="text-[15px] font-semibold text-fg">{t("gh.setTitle")}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t("gh.setHint")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("au.email")}><input type="email" value={mail} maxLength={254} autoComplete="email" onChange={(e) => setMail(e.target.value)} className="field block" /></Field>
          <Field label={t("acc.new")}>{secret("next", "new-password")}</Field>
        </div>
        <Submit state={changed} disabled={!mail.trim() || !pass.next} label={t("jf.save")} />
      </form> : <form onSubmit={changePassword} className="space-y-5">
        <input type="text" name="username" autoComplete="username" value={account.email} readOnly hidden />
        <h3 className="text-[15px] font-semibold text-fg">{t("acc.passwordTitle")}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("acc.old")}>{secret("old", "current-password")}</Field>
          <Field label={t("acc.new")}>{secret("next", "new-password")}</Field>
        </div>
        <Submit state={changed} disabled={!pass.old || !pass.next} label={t("acc.changePassword")} />
      </form>}
      <hr className="hairline" />
      <AccountDataPanel company={company} noPassword={noPassword} />
    </div>
  );
}
