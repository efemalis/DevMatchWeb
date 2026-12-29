import { ArrowDown } from "lucide-react";
import { CANDIDATES } from "../../data/candidates";
import { useT } from "../../lib/prefs";
import CodeView from "../evidence/CodeView";
import { StatusMark } from "../evidence/Status";

const claim = CANDIDATES.find((c) => c.id === "elif-soylu")!.claims[0];
const full = claim.snippets[0];
const snippet = { ...full, code: full.code.split("\n").slice(0, 3).join("\n") };

/** Giriş kartının yanındaki küçük örnek: CV'deki cümle ve onu kanıtlayan satırlar. */
export default function ProofExample({ className = "" }: { className?: string }) {
  const { t } = useT();
  return (
    <aside aria-label={t("ex.label")} className={`glass glass-frost rounded-[28px] p-5 ${className}`}>
      <p className="flex items-center justify-between text-[13px] text-muted">
        {t("ex.claim")}
        <span className="rounded-full bg-tint/10 px-2.5 py-0.5 text-soft">{t("ex.tag")}</span>
      </p>
      <p className="mt-2 text-[15px] leading-snug text-fg">“{claim.text}”</p>
      <p className="mb-3 mt-4 flex items-center gap-2 text-sm text-soft">
        <StatusMark status={claim.status} />
        <span><span className="font-medium text-fg">React:</span> {t(`ev.${claim.status}`)}</span>
      </p>
      <CodeView snippet={snippet} status={claim.status} />
      <a href="#kanit-ornegi" className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-muted transition hover:text-fg">
        {t("ex.more")}
        <ArrowDown className="h-3.5 w-3.5" />
      </a>
    </aside>
  );
}
