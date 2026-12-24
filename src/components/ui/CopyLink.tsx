import { Link2 } from "lucide-react";
import { useState } from "react";
import { useT } from "../../lib/prefs";

export default function CopyLink({ path }: { path: string }) {
  const { t } = useT();
  const [state, setState] = useState<"copy" | "copied" | "copyFail">("copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      setState("copied");
    } catch {
      setState("copyFail");
    }
    window.setTimeout(() => setState("copy"), 2000);
  };
  return (
    <button type="button" onClick={copy} aria-live="polite" className="btn btn-ghost">
      <Link2 className="h-4 w-4" />
      {t(`rep.${state}`)}
    </button>
  );
}
