import type { CSSProperties } from "react";
import { ExternalLink, FileCode2 } from "lucide-react";
import { isBorrowed } from "../../lib/github";
import type { Authors, CodeSnippet, EvidenceStatus } from "../../types";
import { useT } from "../../lib/prefs";
import { markVar } from "./Status";

const TOKENS = /(\/\/.*$|--.*$|^\s*#.*$|<!--.*?-->)|("[^"]*"|'[^']*')/g;

/** Yalnızca yorum ve metin sabitlerini ayırır; kodun okunmasına yeter. */
function paint(line: string) {
  const out = [];
  let last = 0;
  for (const m of line.matchAll(TOKENS)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    out.push(
      <span key={m.index} className={m[1] ? "text-faint" : "text-muted"}>
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

/** Dosyanın değil, bulunduğu reponun commit payıdır. */
export function useAuthorship() {
  const { t } = useT();
  return (a: Authors) => {
    const total = a.own + a.others + a.unknown;
    const share = Math.round((a.own / total) * 100);
    if (isBorrowed(a)) return t("aut.borrowed", { n: Math.floor((a.others / total) * 100) });
    // Hesaba bağlanmamış commit'ler aleyhe yorumlanmaz ama gizlenmez.
    return [share || !a.unknown ? t("aut.share", { n: share, total }) : "", a.unknown ? t("aut.unknown", { n: a.unknown }) : ""].filter(Boolean).join(" ");
  };
}

export default function CodeView({ snippet, status, authors }: { snippet: CodeSnippet; status: EvidenceStatus; authors?: Authors }) {
  const authorship = useAuthorship();
  const { t } = useT();
  return (
    <figure className="keep code overflow-hidden rounded-[20px]" style={{ "--mark": markVar(status) } as CSSProperties}>
      <figcaption className="flex items-center gap-2.5 px-4 py-3 font-sans text-[13px] text-muted">
        <FileCode2 className="h-4 w-4 shrink-0" />
        <span className="min-w-0 break-all">
          {snippet.repo}/<span className="text-fg">{snippet.path}</span>
        </span>
        {snippet.url && (
          <a href={snippet.url} target="_blank" rel="noreferrer" className="no-print ml-auto flex shrink-0 items-center gap-1.5 text-muted transition hover:text-fg">
            {t("ev.openGithub")}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </figcaption>
      {authors && <p className="-mt-1.5 px-4 pb-3 pl-[42px] font-sans text-[13px] leading-relaxed text-muted">{authorship(authors)}</p>}
      <hr className="hairline" />
      <div className="scroll-thin overflow-x-auto py-3" tabIndex={0} role="group" aria-label={`${snippet.repo}/${snippet.path}`}>
        <div className="w-max min-w-full">
          {snippet.code.split("\n").map((line, i) => {
            const n = snippet.start + i;
            return (
              <div key={n} className="code-line pr-5 text-soft" data-hit={snippet.hits.includes(n)}>
                <span>{n}</span>
                <span>{paint(line) || " "}</span>
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
}
