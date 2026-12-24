import { EMPLOYMENT_TYPES, SENIORITY, WORK_MODES, type JobForm } from "./jobForm";
import { SKILLS } from "./skills";

export interface JobText {
  /** İlanda aranan teknolojiler, metinde geçiş sırasıyla. */
  stack: string[];
  /** "Tercihen" veya "artı" denenler; kriter olup olmayacağına şirket karar verir. */
  nice: string[];
  /** Yalnızca metinde bulunan alanlar. */
  form: Partial<JobForm>;
}

const NICE = /tercihen|tercih sebebi|artı(?:dır| olur| sayılır)|nice to have|good to have|bonus|preferred|is a plus|a plus\b/iu;
const OFFER = /^(?:neler sunuyoruz|sunduklarımız|(?:yan )?haklar|olanaklar|biz ne sunuyoruz|benefits|perks|what we offer|we offer)/iu;
const ROLE = /developer|engineer|geliştirici|mühendis|uzman|architect|mimar|lead|stajyer|intern\b|programmer|yazılımcı/iu;
const BULLET = /^\s*(?:[•●▪■◦‣·*–—-]|\d+[.)])\s+/;
const LABEL = /^(?:pozisyon(?: adı)?|ilan başlığı|unvan|position|job title|title|role)\s*:\s*/iu;

const has = (words: string) => new RegExp(`(?<!\\p{L})(?:${words})`, "iu");
const LEVELS: [RegExp, JobForm["seniorityLevel"]][] = [
  [has("tech(?:nical)? lead|team lead|takım lideri|ekip lideri"), SENIORITY[3]],
  [has("senior|kıdemli|sr\\."), SENIORITY[2]],
  [has("mid[- ]?(?:level|senior)|orta seviye"), SENIORITY[1]],
  [has("junior|jr\\.|yeni mezun|new grad|entry[- ]level"), SENIORITY[0]],
];
const MODES: [RegExp, JobForm["workMode"]][] = [
  [has("hibrit|hybrid"), WORK_MODES[0]],
  [has("uzaktan|remote"), WORK_MODES[1]],
  [has("ofisten|ofiste|on-?site|in-office"), WORK_MODES[2]],
];
const TYPES: [RegExp, JobForm["employmentType"]][] = [
  [has("stajyer|staj ilanı|intern(?:ship)?(?!\\p{L})"), EMPLOYMENT_TYPES[2]],
  [has("yarı zamanlı|part[- ]time"), EMPLOYMENT_TYPES[1]],
  [has("tam zamanlı|full[- ]time"), EMPLOYMENT_TYPES[0]],
];
function pick<T>(rules: [RegExp, T][], ...texts: string[]) {
  for (const text of texts) for (const [test, value] of rules) if (test.test(text)) return value;
  return undefined;
}

/** Yapıştırılan ilandan formu doldurur. CV okumayla aynı sözlüğü kullanır; metin bu tarayıcıdan çıkmaz. */
export function readJobText(text: string): JobText {
  const rows = text.split(/\r?\n/).map((r) => r.replace(/\s+/g, " ").trim()).filter(Boolean);
  const found = new Map<string, { at: number; nice: boolean }>();
  const wants: string[] = [];
  const prose: string[] = [];
  let section: "want" | "nice" | "offer" = "want";
  let title = "";

  rows.forEach((row, at) => {
    const bullet = BULLET.test(row);
    const line = row.replace(BULLET, "");
    if (LABEL.test(line)) title ||= line.replace(LABEL, "");
    else if (!title && at < 4 && !bullet && line.length <= 80 && !/[.!?:]$/.test(line) && ROLE.test(line)) title = line;
    // Sonunda noktalama olmayan kısa satır veya "Başlık:" yeni bölüm açar.
    const heading = !bullet && (/:$/.test(line) || (line.split(" ").length <= 5 && !/[.!?,;]$/.test(line)));
    if (heading) section = OFFER.test(line) ? "offer" : NICE.test(line) ? "nice" : "want";
    if (section === "offer") return;

    const optional = section === "nice" || NICE.test(line);
    for (const { name, cv } of SKILLS) {
      const pos = line.search(cv);
      if (pos < 0) continue;
      const old = found.get(name);
      // Bir yerde zorunlu istenen teknoloji, başka yerde artı sayılsa da zorunludur.
      if (!old) found.set(name, { at: at * 10_000 + pos, nice: optional });
      else if (!optional) old.nice = false;
    }
    if (heading || line === title) return;
    if (bullet) wants.push(line);
    else if (line.split(" ").length >= 6 && !LABEL.test(line)) prose.push(line);
  });

  const ordered = [...found].sort((a, b) => a[1].at - b[1].at);
  const stack = ordered.filter(([, f]) => !f.nice).map(([name]) => name);
  const level = pick(LEVELS, title, text);
  const mode = pick(MODES, text);
  const type = pick(TYPES, title, text);
  const form: Partial<JobForm> = {
    ...(title && { jobTitleInput: title.slice(0, 80) }),
    ...(prose[0] && { roleSummary: prose[0].slice(0, 400) }),
    ...(wants.length && { expectationsText: wants.slice(0, 10).join("\n") }),
    ...(level && { seniorityLevel: level }),
    ...(mode && { workMode: mode }),
    ...(type && { employmentType: type }),
    ...(stack.length && { jobStackInput: stack.join(", ") }),
  };
  return { stack, nice: ordered.filter(([, f]) => f.nice).map(([name]) => name), form };
}
