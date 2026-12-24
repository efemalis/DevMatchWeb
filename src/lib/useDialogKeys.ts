import { useEffect, useRef, type RefObject } from "react";

const open: RefObject<HTMLElement | null>[] = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** Esc yalnızca en üstteki pencereyi kapatır, Tab pencerenin içinde kalır, kapanınca odak geri döner. */
export function useDialogKeys(panel: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(previous)) panel.current?.focus();
    open.push(panel);
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (open.at(-1) !== panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
      } else if (e.key === "Tab" && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent);
        const edge = e.shiftKey ? items[0] : items.at(-1);
        if (document.activeElement === edge || document.activeElement === panel.current && e.shiftKey) {
          e.preventDefault();
          (e.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(panel), 1);
      if (open.length === 0) document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, [panel]);
}
