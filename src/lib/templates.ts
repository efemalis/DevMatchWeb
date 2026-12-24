import type { MessageTemplate } from "../types";
import type { Lang } from "./i18n";

export type Blanks = { name: string; job: string; company: string };

const TOKENS: Record<keyof Blanks, [tr: string, en: string]> = { name: ["{aday}", "{candidate}"], job: ["{ilan}", "{job}"], company: ["{şirket}", "{company}"] };

/** Boşlukları doldurur; şablon hangi dilde yazılmış olursa olsun. */
export const fill = (text: string, blanks: Blanks) =>
  (Object.keys(TOKENS) as (keyof Blanks)[]).reduce((s, k) => TOKENS[k].reduce((x, token) => x.replaceAll(token, blanks[k]), s), text);

/** Yazılmış mesajdaki ad, ilan ve şirketi yeniden boşluğa çevirir ki şablon başka adayda da işe yarasın. */
export const unfill = (text: string, blanks: Blanks, lang: Lang) =>
  (Object.keys(TOKENS) as (keyof Blanks)[])
    .filter((k) => blanks[k].length > 2)
    .sort((a, b) => blanks[b].length - blanks[a].length)
    .reduce((s, k) => s.replaceAll(blanks[k], TOKENS[k][lang === "tr" ? 0 : 1]), text);

type Ready = { id: string; kind: MessageTemplate["kind"]; name: [string, string]; text: [string, string] };
const READY: Ready[] = [
  { id: "hazir-1", kind: "reject", name: ["Kısa ve nazik", "Short and kind"], text: ["Merhaba {aday}, {ilan} başvurun ve ayırdığın zaman için teşekkür ederiz. Bu pozisyonda başka bir adayla devam etme kararı aldık. Yolun açık olsun.", "Hello {candidate}, thank you for applying to {job} and for your time. We've decided to move forward with another candidate. We wish you the best."] },
  { id: "hazir-2", kind: "reject", name: ["İleride görüşelim", "Stay in touch"], text: ["Merhaba {aday}, {ilan} için bu kez başka bir adayla ilerliyoruz. Profilini beğendik, uygun yeni bir ilan açılınca sana yazmak isteriz. {şirket}", "Hello {candidate}, we're moving forward with someone else for {job} this time. We liked your profile and would like to contact you when a suitable role opens. {company}"] },
  { id: "hazir-3", kind: "reject", name: ["Pozisyon kapandı", "Position closed"], text: ["Merhaba {aday}, {ilan} pozisyonunu şimdilik kapattık, bu yüzden başvuruna devam edemiyoruz. İlgin için teşekkür ederiz.", "Hello {candidate}, we've closed the {job} position for now, so we can't take your application further. Thank you for your interest."] },
  { id: "hazir-4", kind: "invite", name: ["Teknik görüşme", "Technical interview"], text: ["Merhaba {aday}, {ilan} için 45 dakikalık çevrim içi bir teknik görüşme yapmak isteriz. Kendi projelerinden birini anlatman yeterli.", "Hello {candidate}, we'd like a 45-minute online technical interview for {job}. Just be ready to walk us through one of your projects."] },
  { id: "hazir-5", kind: "invite", name: ["Tanışma", "Introduction"], text: ["Merhaba {aday}, {şirket} ekibini ve {ilan} pozisyonunu anlatmak için 20 dakikalık kısa bir görüşme yapalım. Hazırlık gerekmiyor.", "Hello {candidate}, let's have a short 20-minute call about the {company} team and the {job} role. No preparation needed."] },
];

export const readyTemplates = (kind: MessageTemplate["kind"], lang: Lang): MessageTemplate[] =>
  READY.filter((r) => r.kind === kind).map((r) => ({ id: r.id, kind, name: r.name[lang === "tr" ? 0 : 1], text: r.text[lang === "tr" ? 0 : 1] }));
