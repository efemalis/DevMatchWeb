import { EyeOff, FileText, FolderGit2, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { MY_PROFILE } from "../../data/candidates";
import { claimsFromText, readPdf, skillsOf } from "../../lib/cv";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { CvClaim } from "../../types";
import { DissolveInput, InputShake, type InputShakeHandle } from "../TransitionsUI";

/** GitHub kuralı: harf, rakam ve tek tire; en çok 39 karakter. */
const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

type CvState = { name: string; claims: CvClaim[] | null } | null;
type CvError = "scan.cvError" | "scan.cvImage" | "scan.cvBroken";

export default function ScanForm({ initial = "", onCancel }: { initial?: string; onCancel?: () => void }) {
  const { t } = useT();
  const { account } = useDb();
  const [github, setGithub] = useState(initial || (account?.github ?? ""));
  const [cv, setCv] = useState<CvState>(null);
  const [cvError, setCvError] = useState<CvError | null>(null);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const githubRef = useRef<InputShakeHandle>(null);
  const reading = useRef(0);
  const user = github.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/^@|\/.*$/g, "");

  const pickCv = async (file: File) => {
    const id = ++reading.current;
    setCvError(null);
    if (!/\.pdf$/i.test(file.name)) {
      setCv(null);
      return setCvError("scan.cvError");
    }
    setCv({ name: file.name, claims: null });
    let text: string | null = null;
    try {
      text = await readPdf(file);
    } catch {
      /* Aşağıda bozuk dosya olarak bildirilir. */
    }
    if (id !== reading.current) return; // Bu arada başka dosya seçildi.
    if (text && text.trim().length > 40) return setCv({ name: file.name, claims: claimsFromText(text) });
    setCv(null);
    setCvError(text === null ? "scan.cvBroken" : "scan.cvImage");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!USERNAME.test(user)) return githubRef.current?.trigger();
    if (cv && !cv.claims) return;
    if (!consent) return setConsentError(true);
    actions.startScan(user, cv?.name ?? "", cv?.claims ?? []);
    onCancel?.();
  };

  const skills = cv?.claims ? skillsOf(cv.claims) : [];

  return (
    <form onSubmit={submit} noValidate className="glass rise grid gap-x-12 gap-y-9 rounded-[32px] p-6 sm:p-9 lg:grid-cols-2">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-fg">{t("scan.title")}</h2>
        <p className="mb-7 mt-2 max-w-md text-sm leading-relaxed text-soft">{t("scan.lead")}</p>

        <span className="mb-2 block text-[13px] text-muted">{t("scan.github")}</span>
        <InputShake ref={githubRef} message={t("scan.githubError")}>
          <DissolveInput value={github} onChange={setGithub} placeholder={t("scan.github")} />
        </InputShake>

        <span className="mb-2 mt-1 block text-[13px] text-muted">{t("scan.cv")}</span>
        <div className="flex items-center gap-2">
          <label className="field flex min-w-0 cursor-pointer items-center gap-3 focus-within:shadow-[inset_0_0_0_1px_rgb(var(--tint)/0.4)]">
            <FileText className="h-4 w-4 shrink-0 text-muted" />
            <span className={`min-w-0 flex-1 truncate ${cv ? "text-fg" : "text-muted"}`}>{cv?.name || t("scan.cvPick")}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              aria-label={t("scan.cv")}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void pickCv(file);
              }}
            />
          </label>
          {cv && (
            <button
              type="button"
              aria-label={t("scan.cvRemove")}
              onClick={() => {
                reading.current++;
                setCv(null);
              }}
              className="btn btn-ghost btn-icon"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <p role="status" className="mt-2.5 text-[13px] leading-relaxed text-soft">
          {cv && !cv.claims && t("scan.cvReading")}
          {cv?.claims && (cv.claims.length ? t("scan.cvFound", { n: cv.claims.length, skills: skills.length > 8 ? `${skills.slice(0, 8).join(", ")} +${skills.length - 8}` : skills.join(", ") || "–" }) : t("scan.cvNone"))}
        </p>
        <p role="alert" className="min-h-[18px] text-xs font-medium text-(--danger)">{cvError && t(cvError)}</p>
      </div>

      <div className="flex flex-col">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2.5 text-sm font-medium text-fg"><FolderGit2 className="h-4 w-4" />{t("scan.reads")}</h3>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-soft">
              {(["scan.reads1", "scan.reads2", "scan.reads3"] as const).map((k) => <li key={k}>{t(k)}</li>)}
            </ul>
          </div>
          <div>
            <h3 className="flex items-center gap-2.5 text-sm font-medium text-fg"><EyeOff className="h-4 w-4" />{t("scan.never")}</h3>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-soft">
              {(["scan.never1", "scan.never2"] as const).map((k) => <li key={k}>{t(k)}</li>)}
            </ul>
          </div>
        </div>
        <hr className="hairline my-7" />
        <label className="flex cursor-pointer items-start gap-3.5 text-sm leading-relaxed text-fg">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              setConsentError(false);
            }}
            className="mt-0.5 h-5 w-5 shrink-0 accent-(--solid)"
          />
          {t("scan.consent")}
        </label>
        <p role="alert" className="mt-1 min-h-[18px] pl-[34px] text-xs font-medium text-(--danger)">{consentError && t("scan.consentError")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={Boolean(cv && !cv.claims)} className="btn btn-solid h-11 px-6">{t("scan.start")}</button>
          {!account && <button
            type="button"
            onClick={() => {
              actions.startScan(MY_PROFILE.github, "");
              onCancel?.();
            }}
            className="btn btn-ghost h-11"
          >
            {t("scan.trySample")}
          </button>}
          {onCancel && <button type="button" onClick={onCancel} className="btn btn-ghost h-11">{t("common.cancel")}</button>}
        </div>
        <p className="mt-5 text-[13px] leading-relaxed text-muted">{t(account ? "acc.scanPrivacy" : "scan.privacy")}</p>
      </div>
    </form>
  );
}
