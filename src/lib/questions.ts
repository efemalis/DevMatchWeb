import type { Candidate, EvidenceStatus, Job } from "../types";
import type { Lang } from "./i18n";
import { allClaims, matchCriteria, statusOf } from "./match";
import { canonical } from "./skills";

export interface Question {
  id: string;
  /** Sorunun dayandığı iddia; ilanda istenip CV'de hiç geçmeyen teknolojide boştur. */
  claimId?: string;
  claim: string;
  status: EvidenceStatus;
  inJob: boolean;
  text: string;
}

/** Teknolojiye özel sorular: ezberden değil, yapılan işten yanıtlanabilenler. */
const BANK: Record<string, [string, string]> = {
  "C#": ["Son projende async/await kullandığın bir yeri anlat. CancellationToken'ı nereye kadar taşıdın?", "Walk me through a place you used async/await. How far did you pass the CancellationToken?"],
  ".NET": ["Bir isteğin controller'a ulaşana kadar geçtiği middleware sırasını kendi projen üzerinden anlat.", "Using your own project, explain the middleware a request passes through before it reaches the controller."],
  SQL: ["Yavaş çalışan bir sorguyu nasıl buldun, hangi indeksi neden ekledin?", "How did you find a slow query, and which index did you add and why?"],
  PostgreSQL: ["PostgreSQL'i neden seçtin? Sorgu planına bakarak düzelttiğin bir örnek ver.", "Why PostgreSQL? Give an example you fixed by reading the query plan."],
  Docker: ["İmajının boyutunu küçültmek için ne yaptın? Çok aşamalı derlemeyi kendi Dockerfile'ın üzerinden anlat.", "How did you reduce your image size? Explain multi-stage builds with your own Dockerfile."],
  Kubernetes: ["Bir pod sürekli yeniden başlıyorsa hangi sırayla bakarsın? Yaşadığın bir örnek var mı?", "A pod keeps restarting. What do you check, in order? Do you have a real example?"],
  "CI/CD": ["Hattın hangi adımda durursa dağıtım yapılmıyor? Kesintisiz geçişi nasıl sağladın?", "Which failing step blocks your deployment? How did you achieve zero downtime?"],
  Redis: ["Önbellekteki veri eskidiğinde ne oluyor? Geçersiz kılmayı nasıl çözdün?", "What happens when cached data goes stale? How did you handle invalidation?"],
  RabbitMQ: ["Aynı mesaj iki kez gelirse servis ne yapıyor?", "What does your service do when the same message arrives twice?"],
  Kafka: ["Partition anahtarını neye göre seçtin? Sıralama nerede bozulabilir?", "How did you choose the partition key? Where could ordering break?"],
  React: ["Gereksiz yeniden çizimi fark ettiğin bir bileşeni anlat. Nasıl ölçtün, ne değiştirdin?", "Describe a component that re-rendered too often. How did you measure it and what changed?"],
  TypeScript: ["`any` kullanmadan tiplemekte zorlandığın bir yeri ve bulduğun çözümü anlat.", "Describe something that was hard to type without `any`, and how you solved it."],
  "Next.js": ["Hangi sayfayı sunucuda, hangisini statik ürettin? Kararı neye göre verdin?", "Which pages were server-rendered and which static? How did you decide?"],
  GraphQL: ["N+1 sorgu sorunuyla karşılaştın mı? Şemanda nerede çıkar, nasıl çözersin?", "Have you hit the N+1 problem? Where would it appear in your schema and how would you fix it?"],
  Flutter: ["Durum yönetimini nasıl kurdun? Bir ekran değişince hangi widget'lar yeniden çiziliyor?", "How did you set up state management? Which widgets rebuild when a screen changes?"],
  "Node.js": ["Olay döngüsünü kilitleyen bir iş nasıl anlaşılır? Böyle bir işi nereye taşırsın?", "How do you spot work that blocks the event loop, and where would you move it?"],
  Go: ["Bir goroutine sızıntısını nasıl fark edersin? context'i nerede kullandın?", "How would you notice a goroutine leak? Where did you use context?"],
  Python: ["Projende sanal ortamı ve bağımlılık sürümlerini nasıl sabitledin? Neden?", "How did you pin your environment and dependency versions, and why?"],
  JWT: ["Çalınan bir token'ı süresi dolmadan nasıl geçersiz kılarsın?", "How would you revoke a stolen token before it expires?"],
  Test: ["Yazdığın bir testin yakaladığı gerçek bir hatayı anlat.", "Tell me about a real bug one of your tests caught."],
};

const GENERIC: Record<EvidenceStatus, [string, string]> = {
  verified: ["{skill} ile verdiğin bir teknik kararı ve elediğin seçeneği anlat.", "Describe a technical decision you made with {skill} and the option you rejected."],
  partial: ["{skill} kısmında sen tam olarak neyi yaptın? Bir dosya veya commit gösterebilir misin?", "What exactly did you do with {skill}? Can you show a file or commit?"],
  missing: ["{skill} kullandığın işi anlat: ekipte senin payın neydi, en zor kısmı neydi?", "Tell me about the work where you used {skill}: what was your part, and what was hardest?"],
  unverifiable: ["Bunu nasıl ölçtün? Öncesi ve sonrası neydi, başka kimler çalıştı?", "How did you measure this? What was it before and after, and who else worked on it?"],
};
const CLOSED: [string, string] = [
  "Gizli ayrıntıya girmeden anlat: {skill} ile hangi sorunu çözdün, hangi kararı sen verdin?",
  "Without confidential details: what problem did you solve with {skill}, and which decision was yours?",
];
const PERSONAL: [string, string] = [
  "Bu işte senin payın neydi? En zor anını ve nasıl çözdüğünü anlat.",
  "What was your part in this? Describe the hardest moment and how you handled it.",
];
const UNKNOWN: [string, string] = [
  "İlanda {skill} var ama CV'nde geçmiyor. Kullandın mı? Kullanmadıysan ilk haftanda nasıl öğrenirsin?",
  "The job asks for {skill} but your CV doesn't mention it. Have you used it? If not, how would you learn it in your first week?",
];

const RANK: Record<EvidenceStatus, number> = { partial: 0, missing: 1, unverifiable: 2, verified: 3 };

/** Kanıtın zayıf kaldığı yerlerden soru çıkarır; ilandaki teknolojiler önce gelir. */
export function questionsFor(candidate: Candidate, job: Job, lang: Lang): Question[] {
  const i = lang === "tr" ? 0 : 1;
  const stack = new Set(job.stack.map(canonical));
  const used = new Set<string>();
  const out: Question[] = [];

  for (const claim of candidate.claims) {
    if (claim.status === "verified") continue;
    if (claim.skills.length === 0 || claim.status === "unverifiable") {
      // Sayı içeren iddianın ölçümü, kapalı kaynaklı işin kararı, diğerlerinde kişinin payı sorulur.
      const [skill] = claim.skills;
      const ask = skill ? CLOSED : /\d|yarı|half/i.test(claim.text) ? GENERIC.unverifiable : PERSONAL;
      out.push({ id: claim.id, claimId: claim.id, claim: claim.text, status: "unverifiable", inJob: false, text: ask[i].replace("{skill}", skill) });
      continue;
    }
    // Birleşik iddiada yalnızca kanıtı eksik kalan teknoloji sorulur; ilanda olan önceliklidir.
    const open = claim.skills
      .filter((s) => statusOf(claim, s) !== "verified" && !used.has(canonical(s)))
      .sort((a, b) => Number(stack.has(canonical(b))) - Number(stack.has(canonical(a))));
    const skill = open[0];
    if (!skill) continue;
    for (const s of claim.skills) used.add(canonical(s));
    const status = statusOf(claim, skill);
    const text = (BANK[canonical(skill)] ?? GENERIC[status])[i].replace("{skill}", skill);
    out.push({ id: claim.id, claimId: claim.id, claim: claim.text, status, inJob: claim.skills.some((s) => stack.has(canonical(s))), text });
  }
  const mentioned = new Set(allClaims(candidate).flatMap((c) => c.skills.map(canonical)));
  for (const c of matchCriteria(candidate, job.stack)) {
    if (c.status !== "missing" || mentioned.has(canonical(c.skill))) continue;
    out.push({ id: `job-${c.skill}`, claim: c.skill, status: "missing", inJob: true, text: UNKNOWN[i].replace("{skill}", c.skill) });
  }
  return out.sort((a, b) => Number(b.inJob) - Number(a.inJob) || RANK[a.status] - RANK[b.status]).slice(0, 10);
}
