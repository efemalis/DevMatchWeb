import { useState, type ReactNode } from "react";
import { useT } from "../../lib/prefs";

/** Geri alınamayan işlem ikinci basışta çalışır; odak çıkınca vazgeçilmiş sayılır. */
export default function ConfirmButton({ onConfirm, className = "btn btn-ghost", children }: { onConfirm: () => void; className?: string; children: ReactNode }) {
  const { t } = useT();
  const [sure, setSure] = useState(false);
  return (
    <button
      type="button"
      onBlur={() => setSure(false)}
      onClick={() => {
        setSure(!sure);
        if (sure) onConfirm();
      }}
      className={className}
    >
      <span aria-live="polite">{sure ? t("common.sure") : children}</span>
    </button>
  );
}
