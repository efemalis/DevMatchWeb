import type { ReactNode } from "react";
import { useT } from "../../lib/prefs";
import type { Candidate } from "../../types";
import { Section } from "../ui/PageHead";

const Line = () => <hr className="hairline my-7" />;

export default function CvView({ candidate: c }: { candidate: Candidate }) {
  const { t } = useT();
  const contact: ReactNode[] = [c.location, c.email, c.phone, c.languages.join(", "), c.live && `github.com/${c.github}`].filter(Boolean);
  return (
    <div className="glass rounded-[30px] p-6 sm:p-8">
      {c.bio && (
        <>
          <p className="max-w-3xl text-[17px] leading-relaxed text-fg">{c.bio}</p>
          <Line />
        </>
      )}
      <Section title={t("cv.repos")} aside={t("cv.commitsYear", { n: c.commitsLastYear })}>
        <ul className="space-y-4">
          {c.repos.map((r) => (
            <li key={r.name} className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:flex-nowrap">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
              <span className="min-w-0 flex-1 basis-[70%] sm:basis-auto">
                <span className="block truncate text-sm font-medium text-fg">{r.name}</span>
                <span className="block text-[13px] text-muted">{r.description}</span>
              </span>
              <span className="shrink-0 pl-6 text-[13px] text-muted tabular-nums sm:pl-0 sm:text-right">
                {r.language} · {t("cv.commits", { n: r.commits })}
              </span>
            </li>
          ))}
        </ul>
      </Section>
      {c.live && <p className="mt-7 max-w-2xl text-[13px] leading-relaxed text-muted">{t("cv.liveHint")}</p>}
      <Line />
      {c.experience.length > 0 && <Section title={t("cv.experience")}>
        <div className="space-y-6">
          {c.experience.map((e) => (
            <div key={e.role + e.company}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="text-sm font-medium text-fg">{e.role}</h3>
                <span className="text-[13px] text-muted">{e.period}</span>
              </div>
              <p className="text-[13px] text-muted">{e.company}</p>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-soft marker:text-faint">
                {e.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>}
      {c.experience.length > 0 && <Line />}
      <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
        {c.education.length > 0 && <Section title={t("cv.education")}>
          {c.education.map((e) => (
            <div key={e.degree}>
              <p className="text-sm text-fg">{e.degree}</p>
              <p className="text-[13px] text-muted">{e.school} · {e.year}</p>
            </div>
          ))}
        </Section>}
        <Section title={t("cv.contact")}>
          <ul className="space-y-1.5 text-[13px] leading-relaxed text-soft">
            {contact.map((line, i) => (
              <li key={i} className="break-words">{line}</li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}
