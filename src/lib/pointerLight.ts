import type { PointerEvent } from "react";

/** Bölümün neresinde gezilirse gezilsin içindeki buzlu camların kenarı imlece bakan yerden parlar. */
export const frostLight = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    for (const el of e.currentTarget.querySelectorAll<HTMLElement>(".glass-frost")) {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    for (const el of e.currentTarget.querySelectorAll<HTMLElement>(".glass-frost")) {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    }
  },
};

/** İmlecin yerini cam yüzeye yazar; kenar ışığı onu takip eder. */
export const pointerLight = {
  onPointerMove(e: PointerEvent<HTMLElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  },
  onPointerLeave(e: PointerEvent<HTMLElement>) {
    e.currentTarget.style.removeProperty("--mx");
    e.currentTarget.style.removeProperty("--my");
  },
};
