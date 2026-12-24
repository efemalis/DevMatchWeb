import { X } from "lucide-react";
import { useRef, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { useT } from "../../lib/prefs";
import { useDialogKeys } from "../../lib/useDialogKeys";

/** Ortak pencere: karartma, cam panel, odak yönetimi ve kapatma düğmesi. */
export default function GlassDialog({
  title,
  subtitle,
  onClose,
  children,
  width = "max-w-2xl",
  canvasRef,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
  canvasRef?: Ref<HTMLCanvasElement>;
}) {
  const { t } = useT();
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogKeys(panelRef, onClose);

  return createPortal(
    <div onClick={onClose} className="fade fixed inset-0 z-50 flex items-center justify-center bg-(--scrim) p-3 sm:p-6">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`glass glass-deep rise flex max-h-full w-full flex-col overflow-hidden rounded-[32px] outline-none ${width}`}
      >
        {canvasRef && <canvas ref={canvasRef} className="t-confetti-canvas" aria-hidden="true" />}
        <header className="flex items-start justify-between gap-4 px-6 pb-5 pt-6 sm:px-8 sm:pt-7">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="btn btn-ghost btn-icon">
            <X className="h-4 w-4" />
          </button>
        </header>
        <hr className="hairline mx-6 shrink-0 sm:mx-8" />
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">{children}</div>
      </div>
    </div>,
    document.body
  );
}
