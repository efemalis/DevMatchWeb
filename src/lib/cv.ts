import type { CvClaim } from "../types";
import { SKILLS } from "./skills";

/** PDF bu tarayıcıda açılır; dosya veya metni hiçbir yere gönderilmez. */
export async function readPdf(file: Blob): Promise<string> {
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    let text = "";
    for (let n = 1; n <= Math.min(doc.numPages, 12); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      let y: number | null = null;
      for (const item of items) {
        if (!("str" in item)) continue;
        const at = item.transform[5] as number;
        // Bazı PDF'ler satır sonunu bildirmez; dikey konum değişince satır biter.
        if (y !== null && Math.abs(at - y) > 3 && !text.endsWith("\n")) text += "\n";
        text += item.str;
        if (item.hasEOL) text += "\n";
        y = at;
      }
      text += "\n";
    }
    return text;
  } finally {
    void task.destroy();
  }
}

const BULLET = /^\s*(?:[•●▪■◦‣·*–—-]|\d+[.)])\s+/;
/** İletişim bilgisi iddia metnine ve rapora hiç girmez. */
const CONTACT = /\S+@\S+|(?:https?:\/\/|www\.)\S+|\b(?:github|linkedin|gitlab)\.com\S*|\+?\d[\d\s().-]{8,}\d/gi;
const PERIOD = /\b(?:19|20)\d{2}\s*[-–—/]\s*(?:(?:19|20)\d{2}|\p{L}+)/u;
const PRIVATE = /kapalı kaynak|gizlilik|\bNDA\b|private|proprietary|closed[- ]source/i;
const MEASURE = /%\s?\d|\d\s?%|\d[\d.,]*\s*\+?\s*(?:bin|milyon|k\b|kişi|kullanıcı|müşteri|işlem|proje|users?|customers?|people|requests?|million)/iu;
const LEAD = /liderlik|yönettim|yönetti\b|ekip lideri|mentorluk|\bled\b|\bmanaged\b|\bmentored\b|team lead/iu;

/** Alt satıra taşan maddeleri birleştirir. */
function toItems(text: string): string[] {
  const items: string[] = [];
  const rows = text.split(/\r?\n/).map((r) => r.replace(/\s+/g, " ").trim());
  const widest = Math.max(...rows.map((r) => r.length));
  let above = "";
  for (const line of rows) {
    // Sayfa genişliğine yakın biten satır, alt satırda sürüyor demektir.
    const wrapped = above.length > widest * 0.85 && !/^[^:]{1,30}:/.test(line);
    above = line;
    if (!line) {
      items.push("");
      continue;
    }
    const previous = items.at(-1);
    const continues = previous && !BULLET.test(line) && (/[,;&/]$/.test(previous) || /^[\p{Ll}(]/u.test(line) || wrapped) && !/[.!?:]$/.test(previous);
    if (continues) items[items.length - 1] = `${previous} ${line}`;
    else items.push(line);
  }
  return items
    .map((i) => i.replace(BULLET, "").replace(CONTACT, " ").replace(/\s+/g, " ").replace(/^[\s|·,;:–—-]+|[\s|·,;:–—-]+$/g, ""))
    .flatMap((i) => (i.length > 180 ? i.split(/(?<=[.;!])\s+(?=[\p{Lu}])/u) : [i]))
    .filter(Boolean);
}

const skillsIn = (text: string) => SKILLS.filter((s) => s.cv.test(text)).map((s) => s.name);

/** "C#, .NET, React" gibi satırlar: her parça en çok üç kelime. */
function isList(text: string, count: number) {
  const parts = text.replace(/^[^:]{1,40}:\s*/, "").split(/[,|•·;/]| {2,}/).map((p) => p.trim()).filter(Boolean);
  return text.split(" ").length <= 3 || (count >= 2 && parts.length >= count && parts.every((p) => p.split(" ").length <= 4));
}

const clip = (text: string, max = 170) => (text.length <= max ? text : `${text.slice(0, text.lastIndexOf(" ", max))}…`);

/**
 * CV metninden denetlenebilir iddialar çıkarır. Cümleler adayın kendi
 * sözleriyle kalır; teknoloji listeleri tek tek iddialara ayrılır.
 */
export function claimsFromText(text: string): CvClaim[] {
  const prose: CvClaim[] = [];
  const personal: CvClaim[] = [];
  const listed = new Set<string>();
  const seen = new Set<string>();

  for (const item of toItems(text)) {
    const skills = skillsIn(item);
    if (skills.length === 0) {
      if (!PERIOD.test(item) && item.split(" ").length >= 3 && (MEASURE.test(item) || LEAD.test(item)) && !seen.has(item)) {
        seen.add(item);
        personal.push({ text: clip(item), skills: [] });
      }
    } else if (PERIOD.test(item) || isList(item, skills.length)) {
      for (const s of skills) listed.add(s);
    } else if (!seen.has(item)) {
      seen.add(item);
      prose.push({ text: clip(item), skills, ...(PRIVATE.test(item) ? { closed: true } : {}) });
    }
  }

  const sentences = prose.slice(0, 12);
  const covered = new Set(sentences.flatMap((c) => c.skills));
  for (const c of prose.slice(12)) for (const s of c.skills) listed.add(s);
  const singles = [...listed].filter((s) => !covered.has(s)).map((s) => ({ text: s, skills: [s] }));
  return [...sentences, ...singles.slice(0, 24), ...personal.slice(0, 4)];
}

export const skillsOf = (claims: CvClaim[]) => [...new Set(claims.flatMap((c) => c.skills))];
