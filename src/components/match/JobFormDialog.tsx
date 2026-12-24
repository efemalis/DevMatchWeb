import { ArrowRight, Check } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AVAILABLE_BENEFITS,
  DEFAULT_JOB_FORM,
  EMPLOYMENT_TYPES,
  EMPTY_JOB_FORM,
  SENIORITY,
  WORK_MODES,
  buildJob,
  formOf,
  parseStack,
  type JobForm,
} from "../../lib/jobForm";
import { useT } from "../../lib/prefs";
import { actions, useDb } from "../../lib/store";
import type { Job } from "../../types";
import {
  DissolveInput,
  InputShake,
  MatrixLoader,
  SlidingTabs,
  SuccessCheck,
  type InputShakeHandle,
} from "../TransitionsUI";
import GlassDialog from "../ui/GlassDialog";
import JobTextFill from "./JobTextFill";

type Step = "step1" | "step2" | "step3";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-2 block text-[13px] text-muted">{label}</span>
      {children}
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T | "";
  onChange: (v: T) => void;
}) {
  return (
    <Field label={label}>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
            className="btn btn-ghost h-9 px-3.5"
          >
            {o}
          </button>
        ))}
      </div>
    </Field>
  );
}

/** Kapatılınca yazılanlar kaybolmasın diye hep bağlı kalır, `open` ile görünür. */
export default function JobFormDialog({
  open,
  job,
  onClose,
  onPublished,
}: {
  open: boolean;
  /** Verilirse yeni ilan açılmaz, bu ilan değişir. */
  job?: Job;
  onClose: () => void;
  onPublished?: (jobId: string) => void;
}) {
  const { t } = useT();
  const { account } = useDb();
  const [form, setForm] = useState<JobForm>(() => (job ? formOf(job) : account ? EMPTY_JOB_FORM : DEFAULT_JOB_FORM));
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<Step>("step1");
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");
  const titleRef = useRef<InputShakeHandle>(null);
  const stackRef = useRef<InputShakeHandle>(null);

  const set = <K extends keyof JobForm>(key: K, value: JobForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const text = (key: "departmentName" | "jobLocation" | "minEducation" | "salaryRange", placeholder: string) => (
    <div className="t-input">
      <DissolveInput value={form[key]} onChange={(v) => set(key, v)} placeholder={placeholder} />
    </div>
  );
  const area = (key: "companyAbout" | "roleSummary" | "expectationsText" | "workConditionsText", rows: number, label: string) => (
    <textarea aria-label={label} rows={rows} value={form[key]} onChange={(e) => set(key, e.target.value)} className="field block" />
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (status !== "idle") return;
    const invalid = form.jobTitleInput.trim().length < 3 ? titleRef : parseStack(form.jobStackInput).length === 0 ? stackRef : null;
    if (invalid) {
      setStep(invalid === titleRef ? "step1" : "step2");
      window.setTimeout(() => invalid.current?.trigger(), 60);
      return;
    }
    setStatus("saving");
    setFailed(false);
    window.setTimeout(async () => {
      const id = job ? ((await actions.updateJob(job.id, buildJob(form))) ? job.id : null) : await actions.publishJob(buildJob(form));
      if (id === null) {
        setStatus("idle");
        return setFailed(true);
      }
      setStatus("done");
      window.setTimeout(() => {
        setStatus("idle");
        setStep("step1");
        if (account) setForm(EMPTY_JOB_FORM);
        else set("jobTitleInput", "");
        onClose();
        onPublished?.(id);
      }, 700);
    }, 700);
  };

  if (!open) return null;
  // İlandaki, listede bulunmayan yan haklar düzenlerken kaybolmaz.
  const benefits = [...new Set([...AVAILABLE_BENEFITS, ...(job?.benefits ?? [])])];

  return (
    <GlassDialog title={job ? job.title : t("nav.newJob")} subtitle={t(job ? "jf.editHint" : "jf.subtitle")} onClose={onClose} width="max-w-3xl">
      <form onSubmit={submit} className="space-y-7">
        <SlidingTabs<Step>
          activeTab={step}
          onChange={setStep}
          tabs={[
            { id: "step1", label: t("jf.step1") },
            { id: "step2", label: t("jf.step2") },
            { id: "step3", label: t("jf.step3") },
          ]}
        />

        {step === "step1" && (
          <div className="fade space-y-5">
            {!job && <JobTextFill stackInput={form.jobStackInput} onFill={(patch) => setForm((prev) => ({ ...prev, ...patch }))} />}
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <Field label={t("jf.title")}>
                <InputShake ref={titleRef} message={t("jf.titleErr")}>
                  <DissolveInput
                    value={form.jobTitleInput}
                    onChange={(v) => set("jobTitleInput", v)}
                    placeholder="Senior .NET Backend Developer"
                  />
                </InputShake>
              </Field>
              <Field label={t("jf.team")}>{text("departmentName", "Core Banking ekibi")}</Field>
              <Field label={t("jf.location")}>{text("jobLocation", "İstanbul, Türkiye")}</Field>
            </div>
            <Field label={t("jf.about")}>{area("companyAbout", 2, t("jf.about"))}</Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Choice label={t("jf.seniority")} options={SENIORITY} value={form.seniorityLevel} onChange={(v) => set("seniorityLevel", v)} />
              <Choice label={t("jf.mode")} options={WORK_MODES} value={form.workMode} onChange={(v) => set("workMode", v)} />
              <Choice label={t("jf.employment")} options={EMPLOYMENT_TYPES} value={form.employmentType} onChange={(v) => set("employmentType", v)} />
            </div>
          </div>
        )}

        {step === "step2" && (
          <div className="fade space-y-5">
            <Field label={t("jf.summary")}>{area("roleSummary", 2, t("jf.summary"))}</Field>
            <Field label={t("jf.expect")}>{area("expectationsText", 4, t("jf.expect"))}</Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("jf.stack")}>
                <InputShake ref={stackRef} message={t("jf.stackErr")}>
                  <DissolveInput value={form.jobStackInput} onChange={(v) => set("jobStackInput", v)} placeholder="C#, .NET, SQL, Docker" />
                </InputShake>
              </Field>
              <Field label={t("jf.education")}>{text("minEducation", "Bilgisayar Mühendisliği (Lisans)")}</Field>
            </div>
          </div>
        )}

        {step === "step3" && (
          <div className="fade space-y-5">
            <Field label={t("jf.salary")}>{text("salaryRange", "95.000₺ - 135.000₺ / Ay")}</Field>
            <Field label={t("jf.conditions")}>{area("workConditionsText", 3, t("jf.conditions"))}</Field>
            <Field label={t("jf.benefits")}>
              <div className="flex flex-wrap gap-2">
                {benefits.map((b) => {
                  const active = form.selectedBenefits.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        set("selectedBenefits", active ? form.selectedBenefits.filter((x) => x !== b) : [...form.selectedBenefits, b])
                      }
                      className="btn btn-ghost h-9 px-3.5"
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {b}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
        )}

        {failed && <p role="alert" className="text-sm text-(--danger)">{t(job ? "acc.saveFailed" : "acc.jobFailed")}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {step !== "step1" && (
              <button type="button" onClick={() => setStep(step === "step3" ? "step2" : "step1")} className="btn btn-ghost">
                {t("common.back")}
              </button>
            )}
            {step !== "step3" && (
              <button type="button" onClick={() => setStep(step === "step1" ? "step2" : "step3")} className="btn btn-ghost">
                {t("jf.next")}
              </button>
            )}
          </div>
          <button type="submit" disabled={status !== "idle"} className="btn btn-solid min-w-40">
            {status === "idle" && (
              <>
                {t(job ? "jf.save" : "jf.publish")}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
            {status === "saving" && (
              <>
                <span className="invert"><MatrixLoader variant="orbit" /></span>
                {t(job ? "jf.saving" : "jf.publishing")}
              </>
            )}
            {status === "done" && (
              <>
                <SuccessCheck show />
                {t(job ? "jf.saved" : "jf.published")}
              </>
            )}
          </button>
        </div>
      </form>
    </GlassDialog>
  );
}
