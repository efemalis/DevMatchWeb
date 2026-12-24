import type { Candidate } from "../types";
import type { Lang } from "./i18n";
import { skillsWith } from "./match";

export const BADGE_FILE = "devmatch-rozet.svg";
const WIDTH = 440;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Satıra sığdığı kadar teknoloji, kalanı "+3". */
function fit(skills: string[], max: number) {
  let line = "";
  for (const [i, s] of skills.entries()) {
    const next = line ? `${line}  ·  ${s}` : s;
    if (line && next.length > max) return `${line}  +${skills.length - i}`;
    line = next;
  }
  return line;
}

/** Rozet yalnızca gerçek taramada ve en az bir doğrulanmış teknolojide verilir. */
export const canBadge = (candidate: Candidate) => !!candidate.live && skillsWith(candidate, "verified").length > 0;

/** Kendi içinde tam bir SVG: dış yazı tipi, bağlantı veya betik içermez; GitHub README'sinde de aynı görünür. */
export function badgeSvg(candidate: Candidate, lang: Lang) {
  const skills = skillsWith(candidate, "verified");
  const tr = lang === "tr";
  const day = new Intl.DateTimeFormat(tr ? "tr-TR" : "en-GB", { dateStyle: "medium" }).format(candidate.live!.at);
  const title = tr ? `${skills.length} teknoloji kodla doğrulandı` : `${skills.length} ${skills.length === 1 ? "technology" : "technologies"} verified in code`;
  const foot = `DevMatch  ·  ${candidate.github}  ·  ${day}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="112" viewBox="0 0 ${WIDTH} 112" role="img" aria-label="${esc(`DevMatch: ${title}. ${skills.join(", ")}`)}">
  <defs>
    <linearGradient id="a" x2="1" y2="1"><stop stop-color="#262b34"/><stop offset=".5" stop-color="#14171c"/><stop offset="1" stop-color="#1b1f26"/></linearGradient>
    <linearGradient id="b" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>
  </defs>
  <rect x=".5" y=".5" width="${WIDTH - 1}" height="111" rx="22" fill="url(#a)" stroke="url(#b)"/>
  <circle cx="46" cy="56" r="20" fill="#2fae7a" fill-opacity=".2"/>
  <path d="M38 56.5l5.500 5.500 11-11.500" fill="none" stroke="#a9e8c8" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>
  <g font-family="'Segoe UI',Helvetica,Arial,sans-serif">
    <text x="84" y="38" font-size="17" font-weight="600" fill="#f4f6fa">${esc(title)}</text>
    <text x="84" y="63" font-size="13" fill="#c9cfda">${esc(fit(skills, 42))}</text>
    <text x="84" y="88" font-size="11.500" fill="#98a0b0">${esc(foot)}</text>
  </g>
</svg>
`;
}

export const badgeMarkdown = (lang: Lang) => `![${lang === "tr" ? "DevMatch ile doğrulandı" : "Verified by DevMatch"}](./${BADGE_FILE})`;
