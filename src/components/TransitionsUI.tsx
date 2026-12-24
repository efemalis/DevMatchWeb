// src/components/TransitionsUI.tsx
import React, {
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";
import { X } from "lucide-react";
import { useT } from "../lib/prefs";

const __ALL_TRANSITION_STYLES = `
:root {
  /* 1. Input Shake */
  --shake-distance: 6px;
  --shake-overshoot: 4px;
  --shake-dur-a: 80ms;
  --shake-dur-b: 60ms;
  --shake-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --revert-hold: 3200ms;
  --revert-dur: 280ms;

  /* 2. Spinning Counter (Reel) */
  --reel-step-dur: 130ms;
  --reel-stagger: 90ms;
  --reel-ease: cubic-bezier(0.35, -0.02, 0.43, 1);
  --reel-cell: 1.2em;
  --reel-side-scale: 0.7;
  --reel-side-offset: 0.52em;
  --reel-side-blur: max(0.067em, 0.171em - 2.1px);
  --reel-side-opacity: 0.17;
  --reel-center-scale: 0.9;
  --reel-center-blur: 0.042em;
  --reel-land-dur: 740ms;
  --reel-land-peak: 1.03;

  /* 3. Thinking States */
  --think-hold: 1600ms;
  --think-swap: 150ms;
  --think-gap: 50ms;
  --think-distance: 8px;
  --think-blur: 2px;
  --think-shimmer: 2000ms;
  --think-base: #9a9a9a;
  --think-highlight: #f5f5f5;
  --think-ease: ease-in-out;

  /* 4. Streaming Text */
  --stream-gap: 45ms;
  --stream-fade: 350ms;
  --stream-blur: 1.5px;
  --stream-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* 5. Matrix Dot Loader */
  --matrix-cycle: 1200ms;
  --matrix-base: #3a3a3e;
  --matrix-active: #ffffff;
  --matrix-ease: ease-in-out;

  /* 6. Learn More Hover */
  --learn-shift: 2px;
  --learn-spread: 8deg;
  --learn-in: 350ms;
  --learn-out: 350ms;
  --learn-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* 7. Tooltip Open/Close */
  --tt-in-dur: 150ms;
  --tt-out-dur: 50ms;
  --tt-scale: 0.98;
  --tt-delay: 80ms;
  --tt-in-ease: ease-out;
  --tt-out-ease: ease-out;
  --tt-move-dur: 160ms;
  --tt-move-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --tt-bg: #1c1c1f;
  --tt-fg: #f0f0f0;

  /* 8. Input Clear with Dissolve */
  --clear-dur: 650ms;
  --clear-out-dur: 320ms;
  --clear-in-dur: 320ms;
  --clear-out-fly: 12px;
  --clear-in-fly: 12px;
  --clear-blur: 2px;

  /* 9. Notification Badge */
  --badge-slide-dur: 260ms;
  --badge-pop-dur: 500ms;
  --badge-pop-close-dur: 180ms;
  --badge-fade-dur: 400ms;
  --badge-fade-close-dur: 180ms;
  --badge-blur: 2px;
  --badge-offset-x: -8.2px;
  --badge-offset-y: 12.4px;
  --badge-slide-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --badge-pop-ease: cubic-bezier(0.34, 1.36, 0.64, 1);
  --badge-close-ease: cubic-bezier(0.4, 0, 0.2, 1);

  /* 10. Success Check */
  --check-opacity-dur: 500ms;
  --check-rotate-dur: 500ms;
  --check-rotate-from: 80deg;
  --check-bob-dur: 500ms;
  --check-y-amount: 24px;
  --check-blur-dur: 500ms;
  --check-blur-from: 10px;
  --check-path-dur: 500ms;
  --check-path-delay: 80ms;
  --check-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --check-ease-opacity: cubic-bezier(0.22, 1, 0.36, 1);
  --check-ease-rotate: cubic-bezier(0.22, 1, 0.36, 1);
  --check-ease-bob: cubic-bezier(0.34, 1.35, 0.64, 1);
  --check-ease-path: cubic-bezier(0.22, 1, 0.36, 1);

  /* 11. Tabs Sliding */
  --tabs-dur: 250ms;
  --tabs-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --tabs-text-muted: var(--muted);
  --tabs-text-active: var(--fg);
  --tabs-bar-bg: var(--code);
  --tabs-pill-bg: rgb(var(--tint) / 0.16);

  /* 12. Shimmer & Like */
  --shimmer-dur: 2000ms;
  --shimmer-base: #71717a;
  --shimmer-highlight: #ffffff;
  --shimmer-band: 400%;
  --shimmer-ease: linear;
  --like-color: var(--fg);
  --like-fill: 150ms;
  --like-pop: 350ms;
  --like-pop-ease: cubic-bezier(0.34, 1.96, 0.64, 1);
  --like-particle-dur: 600ms;
  --like-particle-dist: 20px;
  --like-particle-size: 2.5px;
  --like-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* 13. Skeleton Reveal */
  --pulse-dur: 1000ms;
  --pulse-count: infinite;
  --pulse-min: 0.45;
  --reveal-dur: 400ms;
  --reveal-blur: 2px;
  --reveal-ease: ease-in-out;
}

/* --- INPUT SHAKE --- */
.t-input {
  transition: border-color 150ms ease-out, background-color 150ms ease-out;
  will-change: transform;
  border-radius: 14px;
  border: 1px solid rgb(var(--tint) / 0.07);
  background: rgb(var(--tint) / 0.06);
}
.t-input:focus-within { border-color: rgb(var(--tint) / 0.35); }
.t-input.is-error {
  border-color: var(--danger) !important;
  background: color-mix(in srgb, var(--danger) 9%, transparent);
  transition: border-color var(--revert-dur, 280ms) ease-out;
}
.t-error-msg {
  opacity: 0; visibility: hidden;
  color: var(--danger); font-size: 12px; margin-top: 4px; min-height: 18px; font-weight: 500;
  transition: opacity var(--revert-dur, 280ms) ease-out, visibility 0s linear var(--revert-dur, 280ms);
}
.t-input-wrap.is-error .t-error-msg {
  opacity: 1; visibility: visible;
  transition: opacity var(--revert-dur, 280ms) ease-out, visibility 0s linear 0s;
}
.t-input.is-shaking {
  animation: t-input-shake calc(var(--shake-dur-a) * 2 + var(--shake-dur-b) * 2) linear;
}
@keyframes t-input-shake {
  0%     { transform: translateX(0); animation-timing-function: var(--shake-ease); }
  28.57% { transform: translateX(var(--shake-distance)); animation-timing-function: var(--shake-ease); }
  57.14% { transform: translateX(calc(var(--shake-distance) * -1)); animation-timing-function: var(--shake-ease); }
  78.57% { transform: translateX(var(--shake-overshoot)); animation-timing-function: var(--shake-ease); }
  100%   { transform: translateX(0); }
}

/* --- SPINNING COUNTER --- */
.t-reel { display: inline-flex; align-items: center; height: var(--reel-cell); font-variant-numeric: tabular-nums; overflow: hidden; user-select: none; }
.t-reel-col { position: relative; display: inline-block; height: var(--reel-cell); line-height: var(--reel-cell); width: 0.62em; }
.t-reel-sizer { visibility: hidden; }
.t-reel-digit { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; will-change: transform, filter, opacity; }
.t-reel-sep { display: inline-block; height: var(--reel-cell); line-height: var(--reel-cell); }

/* --- THINKING STATES --- */
.t-think { position: relative; display: inline-block; text-align: center; }
.t-think-sizer { display: block; visibility: hidden; white-space: nowrap; }
.t-think-text {
  position: absolute; top: 0; left: 0; right: 0; display: block;
  color: var(--think-base); white-space: nowrap;
  transform: translateY(0); filter: blur(0); opacity: 1;
  transition: transform var(--think-swap) var(--think-ease), filter var(--think-swap) var(--think-ease), opacity var(--think-swap) var(--think-ease);
  will-change: transform, filter, opacity;
}
.t-think-text::before {
  content: attr(data-text); position: absolute; inset: 0; pointer-events: none;
  background-image: linear-gradient(90deg, transparent 0%, transparent 40%, var(--think-highlight) 50%, transparent 60%, transparent 100%);
  background-size: 400% 100%; background-repeat: no-repeat;
  -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;
  animation: t-think-shimmer var(--think-shimmer) linear infinite;
}
@keyframes t-think-shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0% 0; } }
.t-think-text.is-exit { transform: translateY(calc(var(--think-distance) * -1)); filter: blur(var(--think-blur)); opacity: 0; }
.t-think-text.is-enter-start { transition: none; transform: translateY(var(--think-distance)); filter: blur(var(--think-blur)); opacity: 0; }

/* --- STREAMING TEXT --- */
.t-stream-w {
  display: inline-block; opacity: 0; filter: blur(var(--stream-blur));
  transition: opacity var(--stream-fade) var(--stream-ease), filter var(--stream-fade) var(--stream-ease);
}
.t-stream-w.is-in { opacity: 1; filter: blur(0); }

/* --- MATRIX DOT LOADER --- */
.t-matrix { display: grid; grid-template-columns: repeat(4, 2.5px); grid-auto-rows: 2.5px; gap: 2px; }
.t-matrix i {
  display: block; background: var(--matrix-base); border-radius: 0.5px;
  animation: t-matrix-pulse var(--matrix-cycle) var(--matrix-ease) infinite;
  animation-delay: calc(var(--d, 0) * 1ms);
}
.t-matrix i.is-gap { visibility: hidden; animation: none; }
@keyframes t-matrix-pulse {
  0%, 45%, 100% { background-color: var(--matrix-base); }
  15%            { background-color: var(--matrix-active); }
}

/* --- LEARN MORE HOVER --- */
.t-learn { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
.t-learn-chevron { display: inline-flex; transform: translateX(0); transition: transform var(--learn-out) var(--learn-ease); }
.t-learn-arm { transform-box: view-box; transform-origin: 10px 8px; vector-effect: non-scaling-stroke; transition: transform var(--learn-out) var(--learn-ease); }
.t-learn:hover .t-learn-chevron { transform: translateX(var(--learn-shift)); transition-duration: var(--learn-in); }
.t-learn:hover .t-learn-arm { transition-duration: var(--learn-in); }
.t-learn:hover .t-learn-arm-top { transform: rotate(var(--learn-spread)); }
.t-learn:hover .t-learn-arm-bot { transform: rotate(calc(var(--learn-spread) * -1)); }

/* --- TOOLTIP OPEN/CLOSE --- */
.t-tt-group { position: relative; display: inline-flex; align-items: center; }
.t-tt {
  position: absolute; top: calc(100% + 10px); left: 0; box-sizing: border-box;
  display: inline-flex; align-items: center; justify-content: center;
  width: 0; overflow: hidden;
  translate: var(--tt-x, 0px) 0; scale: var(--tt-scale); transform-origin: 50% 0%;
  padding: 6px 10px; border-radius: 8px;
  background: var(--tt-bg); color: var(--tt-fg); font-size: 11px; white-space: nowrap;
  border: 1px solid rgb(var(--tint) / 0.1);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
  opacity: 0; pointer-events: none; z-index: 60;
  transition:
    opacity   var(--tt-out-dur) var(--tt-out-ease),
    scale     var(--tt-out-dur) var(--tt-out-ease),
    translate var(--tt-move-dur) var(--tt-move-ease),
    width     var(--tt-move-dur) var(--tt-move-ease);
}
.t-tt[data-show="true"] {
  opacity: 1; scale: 1;
  transition:
    opacity   var(--tt-in-dur) var(--tt-in-ease) var(--tt-delay),
    scale     var(--tt-in-dur) var(--tt-in-ease) var(--tt-delay),
    translate var(--tt-move-dur) var(--tt-move-ease),
    width     var(--tt-move-dur) var(--tt-move-ease);
}
.t-tt-text { white-space: nowrap; }

/* --- INPUT CLEAR WITH DISSOLVE --- */
.t-clear { position: relative; overflow: hidden; display: flex; align-items: center; }
.t-clear-mirror, .t-clear-placeholder {
  position: absolute; inset: 0; padding: 0 36px 0 16px;
  display: flex; align-items: center; pointer-events: none;
  white-space: nowrap; overflow: hidden; z-index: 2; font-size: 14px;
}
.t-clear-mirror { opacity: 0; color: var(--fg); }
.t-clear-placeholder { color: var(--muted); }
.t-clear.has-value .t-clear-mirror, .t-clear.is-clearing .t-clear-mirror { opacity: 1; }
.t-clear.has-value > input, .t-clear.is-clearing > input { -webkit-text-fill-color: transparent; color: transparent; caret-color: var(--fg); }
.t-clear.has-value .t-clear-placeholder { opacity: 0; }
.t-clear-glow {
  position: absolute; inset: 0; pointer-events: none; opacity: 0; z-index: 3;
  mix-blend-mode: screen;
}

/* --- NOTIFICATION BADGE --- */
@keyframes t-badge-slide-in {
  from { transform: translate(var(--badge-offset-x), var(--badge-offset-y)); }
  to   { transform: translate(0, 0); }
}
.t-badge { position: absolute; top: -5px; right: -6px; pointer-events: none; will-change: transform; }
.t-badge[data-open="true"] { animation: t-badge-slide-in var(--badge-slide-dur) var(--badge-slide-ease); }
.t-badge-dot {
  display: flex; align-items: center; justify-content: center;
  min-width: 15px; height: 15px; padding: 0 4px; border-radius: 999px;
  background: #10b981; color: #000000; font-size: 9px; font-weight: 700;
  transform-origin: center; transform: scale(1); opacity: 1; filter: blur(0);
  transition: transform var(--badge-pop-dur) var(--badge-pop-ease), opacity var(--badge-fade-dur) var(--badge-pop-ease), filter var(--badge-pop-dur) var(--badge-pop-ease);
}
.t-badge[data-open="false"] .t-badge-dot {
  transform: scale(0); opacity: 0; filter: blur(var(--badge-blur));
  transition: transform var(--badge-pop-close-dur) var(--badge-close-ease), opacity var(--badge-fade-close-dur) var(--badge-close-ease), filter var(--badge-pop-close-dur) var(--badge-close-ease);
}

/* --- SUCCESS CHECK --- */
.t-success-check { display: inline-block; transform-origin: center; opacity: 0; will-change: transform, opacity, filter; }
.t-success-check svg { display: block; overflow: visible; }
.t-success-check svg path { stroke-dasharray: 28; stroke-dashoffset: 28; }
.t-success-check[data-state="in"] {
  animation:
    t-check-fade   var(--check-opacity-dur) var(--check-ease-opacity) forwards,
    t-check-rotate var(--check-rotate-dur)  var(--check-ease-rotate)  forwards,
    t-check-blur   var(--check-blur-dur)    var(--check-ease-out)     forwards,
    t-check-bob    var(--check-bob-dur)     var(--check-ease-bob)     forwards;
}
.t-success-check[data-state="in"] svg path {
  animation: t-check-draw var(--check-path-dur) var(--check-ease-path) var(--check-path-delay, 0ms) forwards;
}
@keyframes t-check-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes t-check-rotate { from { transform: rotate(var(--check-rotate-from)); } to { transform: rotate(0deg); } }
@keyframes t-check-blur { from { filter: blur(var(--check-blur-from)); } to { filter: blur(0); } }
@keyframes t-check-bob { from { translate: 0 var(--check-y-amount); } to { translate: 0 0; } }
@keyframes t-check-draw { to { stroke-dashoffset: 0; } }

/* --- TABS SLIDING --- */
.t-tabs {
  position: relative; display: flex; align-items: center; gap: 3px; overflow-x: auto; scrollbar-width: none;
  padding: 4px; border-radius: 48px; background: var(--tabs-bar-bg);
  border: 1px solid rgb(var(--tint) / 0.08);
}
.t-tab {
  position: relative; flex: 1; min-width: max-content; appearance: none; border: 0; background: transparent;
  height: 38px; padding: 4px 12px; color: var(--tabs-text-muted);
  cursor: pointer; border-radius: 48px; z-index: 1; font-size: 13px; font-weight: 500;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  transition: color var(--tabs-dur) var(--tabs-ease);
}
.t-tab:not([aria-selected="true"]):hover { color: var(--fg); }
.t-tab[aria-selected="true"] { color: var(--tabs-text-active); font-weight: 600; }
.t-tabs-pill {
  position: absolute; top: 4px; left: 0; height: 38px; width: 0;
  background: var(--tabs-pill-bg); border-radius: 48px;
  transform: translateX(0);
  transition: transform var(--tabs-dur) var(--tabs-ease), width var(--tabs-dur) var(--tabs-ease);
  will-change: transform, width; z-index: 0; pointer-events: none;
}

/* --- SHIMMER & LIKE & SKELETON --- */
.t-shimmer { position: relative; display: inline-block; color: var(--shimmer-base); }
.t-shimmer::before {
  content: attr(data-text); position: absolute; inset: 0; pointer-events: none;
  background-image: linear-gradient(90deg, transparent 0%, transparent 40%, var(--shimmer-highlight) 50%, transparent 60%, transparent 100%);
  background-size: var(--shimmer-band) 100%; background-repeat: no-repeat;
  -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;
  animation: t-shimmer var(--shimmer-dur) var(--shimmer-ease) infinite;
}
@keyframes t-shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0% 0; } }

.t-like-heart { color: currentColor; transition: color var(--like-fill) var(--like-ease); }
.t-like-heart path { fill: transparent; stroke: currentColor; transition: fill var(--like-fill) var(--like-ease), stroke var(--like-fill) var(--like-ease); }
.t-like[data-liked="true"] .t-like-heart { color: var(--like-color); }
.t-like[data-liked="true"] .t-like-heart path { fill: currentColor; }
.t-like[data-liked="true"] .t-like-icon { animation: t-like-pop var(--like-pop) var(--like-pop-ease); }
@keyframes t-like-pop { 0% { transform: scale(1); } 30% { transform: scale(0.82); } 100% { transform: scale(1); } }
.t-like-particles { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; color: var(--like-color); }
.t-like-particles i {
  position: absolute; left: calc(var(--like-particle-size) * var(--psize, 1) / -2); top: calc(var(--like-particle-size) * var(--psize, 1) / -2);
  width: calc(var(--like-particle-size) * var(--psize, 1)); height: calc(var(--like-particle-size) * var(--psize, 1));
  border-radius: 50%; background: currentColor; opacity: 0;
}
@keyframes t-like-burst {
  0%   { opacity: 0; transform: translate(0, 0) scale(0.4); }
  20%  { opacity: 1; transform: translate(calc(var(--px) * 0.25), calc(var(--py) * 0.25)) scale(1); }
  100% { opacity: 0; transform: translate(var(--px), var(--py)) scale(var(--p-end-scale, 0.6)); }
}
.t-like.is-bursting .t-like-particles i { animation: t-like-burst var(--pdur, var(--like-particle-dur)) ease-out var(--pdelay, 0ms) forwards; }

.t-skel { position: relative; }
.t-skel-skeleton { z-index: 1; opacity: 1; filter: blur(0); transition: opacity var(--reveal-dur) var(--reveal-ease), filter var(--reveal-dur) var(--reveal-ease); }
.t-skel-content { z-index: 2; opacity: 0; filter: blur(var(--reveal-blur)); transition: opacity var(--reveal-dur) var(--reveal-ease), filter var(--reveal-dur) var(--reveal-ease); }
.t-skel.is-revealed .t-skel-skeleton { opacity: 0; filter: blur(var(--reveal-blur)); pointer-events: none; position: absolute; inset: 0; }
.t-skel.is-revealed .t-skel-content { opacity: 1; filter: blur(0); position: relative; }
.t-skel-skeleton.is-pulsing > * { animation: t-skel-pulse var(--pulse-dur) ease-in-out var(--pulse-count); }
@keyframes t-skel-pulse { 0%, 100% { opacity: 1; } 50% { opacity: var(--pulse-min); } }
`;

if (typeof document !== "undefined" && !document.getElementById("transitions-master-suite")) {
  const __style = document.createElement("style");
  __style.id = "transitions-master-suite";
  __style.textContent = __ALL_TRANSITION_STYLES;
  document.head.appendChild(__style);
}

function readMs(name: string, fallback: number) {
  if (typeof document === "undefined") return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

// ============================================================================
// 1. INPUT SHAKE (E-Posta, Şifre ve Kod Hataları İçin)
// ============================================================================
export interface InputShakeHandle {
  trigger: () => void;
  cancel: () => void;
}

export const InputShake = forwardRef<
  InputShakeHandle,
  { children: React.ReactNode; message: string; onCancel?: () => void }
>(({ children, message, onCancel }, ref) => {
  const inputRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const [error, setError] = useState(false);

  const trigger = () => {
    if (!inputRef.current) return;
    setError(true);
    inputRef.current.classList.remove("is-shaking");
    void inputRef.current.offsetWidth;
    inputRef.current.classList.add("is-shaking");

    if (timerRef.current) window.clearTimeout(timerRef.current);
    const shakeMs = readMs("--shake-dur-a", 80) * 2 + readMs("--shake-dur-b", 60) * 2;
    const hold = readMs("--revert-hold", 3200);
    timerRef.current = window.setTimeout(() => {
      setError(false);
      timerRef.current = null;
    }, shakeMs + hold);
  };

  const cancel = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setError(false);
    onCancel?.();
  };

  useImperativeHandle(ref, () => ({ trigger, cancel }));

  return (
    <div className={"t-input-wrap" + (error ? " is-error" : "")}>
      <div
        ref={inputRef}
        className={"t-input" + (error ? " is-error" : "")}
        onInput={cancel}
      >
        {children}
      </div>
      <p className="t-error-msg">{message}</p>
    </div>
  );
});

// ============================================================================
// 2. INPUT CLEAR WITH DISSOLVE (.t-clear)
// ============================================================================
interface DissolveInputProps {
  type?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
}

export function DissolveInput({
  type = "text",
  value,
  onChange,
  placeholder,
}: DissolveInputProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const [clearing, setClearing] = useState(false);
  const [ snapshot, setSnapshot] = useState("");
  const { t } = useT();

  const handleClear = () => {
    if (!value || clearing) return;
    setSnapshot(value);
    setClearing(true);
    onChange("");

    const dur = readMs("--clear-dur", 650);
    const outDur = readMs("--clear-out-dur", 320);
    const outFly = 12;
    const start = performance.now();

    if (glowRef.current) {
      glowRef.current.style.background =
        "radial-gradient(circle at 30% 50%, rgb(var(--tint) / 0.35), transparent 65%), radial-gradient(circle at 70% 50%, rgba(56,189,248,0.28), transparent 60%)";
    }

    const frame = (now: number) => {
      const elapsed = now - start;
      const pOut = Math.min(1, elapsed / outDur);
      const pTotal = Math.min(1, elapsed / dur);

      if (mirrorRef.current) {
        mirrorRef.current.style.transform = `translateY(${-pOut * outFly}px)`;
        mirrorRef.current.style.opacity = `${1 - pOut}`;
        mirrorRef.current.style.filter = `blur(${pOut * 2}px)`;
      }
      if (placeholderRef.current) {
        placeholderRef.current.style.transform = `translateY(${(1 - pOut) * outFly}px)`;
        placeholderRef.current.style.opacity = `${pOut}`;
      }
      if (glowRef.current) {
        const glowEnv = pTotal < 0.2 ? pTotal / 0.2 : 1 - (pTotal - 0.2) / 0.8;
        glowRef.current.style.opacity = `${Math.max(0, glowEnv * 0.85)}`;
      }

      if (pTotal < 1) {
        requestAnimationFrame(frame);
      } else {
        if (mirrorRef.current) {
          mirrorRef.current.style.transform = "";
          mirrorRef.current.style.opacity = "";
          mirrorRef.current.style.filter = "";
        }
        if (placeholderRef.current) {
          placeholderRef.current.style.transform = "";
          placeholderRef.current.style.opacity = "";
        }
        if (glowRef.current) glowRef.current.style.opacity = "0";
        setClearing(false);
      }
    };
    requestAnimationFrame(frame);
  };

  const hasVal = value.length > 0;
  const displayMirror = clearing ? snapshot : type === "password" ? "•".repeat(value.length) : value;

  return (
    <div
      ref={wrapRef}
      className={`t-clear ${hasVal ? "has-value" : ""} ${clearing ? "is-clearing" : ""}`}
    >
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        className="w-full bg-transparent pl-4 pr-9 py-3 text-sm text-fg focus:outline-none relative z-10"
      />
      <div ref={mirrorRef} className="t-clear-mirror" aria-hidden="true">
        {displayMirror}
      </div>
      <div ref={placeholderRef} className="t-clear-placeholder" aria-hidden="true">
        {placeholder}
      </div>
      <div ref={glowRef} className="t-clear-glow" aria-hidden="true" />
      {hasVal && (
        <button
          type="button"
          onClick={handleClear}
          aria-label={t("common.clear")}
          className="absolute right-3 z-20 p-1 rounded-full text-faint hover:text-fg hover:bg-tint/10 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ============================================================================
// 3. TABS SLIDING (.t-tabs)
// ============================================================================
export interface SlidingTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export function SlidingTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
}: {
  tabs: SlidingTabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const firstMount = useRef(true);

  useEffect(() => {
    const updatePill = (instant: boolean) => {
      if (!barRef.current || !pillRef.current) return;
      const activeBtn = barRef.current.querySelector<HTMLElement>(
        `[data-tab-id="${activeTab}"]`
      );
      if (!activeBtn) return;

      const pill = pillRef.current;
      if (instant) {
        pill.style.transition = "none";
      }
      pill.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
      pill.style.width = `${activeBtn.offsetWidth}px`;
      // Sekmeler dar ekrana sığmayınca seçili olan görünür kalır.
      barRef.current.scrollLeft = activeBtn.offsetLeft - (barRef.current.clientWidth - activeBtn.offsetWidth) / 2;
      if (instant) {
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    };

    updatePill(firstMount.current);
    firstMount.current = false;

    const onResize = () => updatePill(true);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeTab]);

  return (
    <div ref={barRef} className="t-tabs w-full" role="tablist">
      <span ref={pillRef} className="t-tabs-pill" aria-hidden="true" />
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          data-tab-id={t.id}
          aria-selected={activeTab === t.id ? "true" : "false"}
          tabIndex={activeTab === t.id ? 0 : -1}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const next = tabs[(tabs.findIndex((x) => x.id === t.id) + step + tabs.length) % tabs.length];
            onChange(next.id);
            barRef.current?.querySelector<HTMLElement>(`[data-tab-id="${next.id}"]`)?.focus();
          }}
          onClick={() => onChange(t.id)}
          className="t-tab"
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );
}

// ============================================================================
// 4. THINKING STATES (.t-think)
// ============================================================================
export function ThinkingStates({ states }: { states: string[] }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"idle" | "exit" | "enter-start">("idle");
  const longest = states.reduce((a, b) => (a.length > b.length ? a : b), "");

  useEffect(() => {
    const hold = readMs("--think-hold", 1600);
    const swap = readMs("--think-swap", 150);
    const gap = readMs("--think-gap", 50);

    const interval = window.setInterval(() => {
      setPhase("exit");
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % states.length);
        setPhase("enter-start");
        window.setTimeout(() => {
          setPhase("idle");
        }, gap);
      }, swap);
    }, hold);

    return () => clearInterval(interval);
  }, [states]);

  const currentText = states[index] || states[0];

  return (
    <span className="t-think text-xs font-mono" role="status">
      <span className="t-think-sizer" aria-hidden="true">
        {longest}
      </span>
      <span
        className={`t-think-text ${
          phase === "exit"
            ? "is-exit"
            : phase === "enter-start"
            ? "is-enter-start"
            : ""
        }`}
        data-text={currentText}
      >
        {currentText}
      </span>
    </span>
  );
}

// ============================================================================
// 5. MATRIX DOT LOADER (.t-matrix)
// ============================================================================
const TWINKLE_ORDER = [7, 2, 11, 5, 14, 9, 0, 12, 3, 15, 6, 10, 13, 1, 8, 4];
const ORBIT_RING = [1, 2, 7, 11, 14, 13, 8, 4];

export function MatrixLoader({
  variant = "scan",
  rounded = false,
}: {
  variant?: "scan" | "twinkle" | "orbit" | "pulse";
  rounded?: boolean;
}) {
  const cycle = 1200;
  const corners = [0, 3, 12, 15];

  const getDelay = (i: number) => {
    if (variant === "scan") return (i % 4) * (cycle / 10);
    if (variant === "twinkle") return TWINKLE_ORDER.indexOf(i) * (cycle / 16);
    if (variant === "orbit") {
      const idx = ORBIT_RING.indexOf(i);
      return idx !== -1 ? idx * (cycle / 8) : 0;
    }
    const inner = [5, 6, 9, 10];
    return inner.includes(i) ? 0 : cycle * 0.16;
  };

  return (
    <div className="t-matrix" data-variant={variant}>
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          className={rounded && corners.includes(i) ? "is-gap" : ""}
          style={{ "--d": Math.round(getDelay(i)) } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ============================================================================
// 6. STREAMING TEXT (.t-stream)
// ============================================================================
export function StreamingText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const words = text.split(" ");
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    setVisibleCount(0);
    const gap = readMs("--stream-gap", 45);
    const timer = window.setInterval(() => {
      setVisibleCount((c) => {
        if (c >= words.length) {
          clearInterval(timer);
          return c;
        }
        return c + 1;
      });
    }, gap);
    return () => clearInterval(timer);
  }, [text, words.length]);

  return (
    <p className={`t-stream ${className}`}>
      {words.map((word, idx) => (
        <React.Fragment key={idx}>
          <span className={`t-stream-w ${idx < visibleCount ? "is-in" : ""}`}>
            {word}
          </span>{" "}
        </React.Fragment>
      ))}
    </p>
  );
}

// ============================================================================
// 7. LEARN MORE HOVER BUTTON (.t-learn)
// ============================================================================
export function LearnMoreButton({
  label = "Detayları İncele",
  onClick,
}: {
  label?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="t-learn text-xs font-medium text-soft hover:text-fg transition"
    >
      <span>{label}</span>
      <span className="t-learn-chevron">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            className="t-learn-arm t-learn-arm-top"
            d="M6 4L10 8"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            className="t-learn-arm t-learn-arm-bot"
            d="M10 8L6 12"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </button>
  );
}

// ============================================================================
// 8. TOOLTIP GROUP (.t-tt-group) & NOTIFICATION BADGE (.t-badge)
// ============================================================================
export function TooltipNavGroup({
  items,
}: {
  items: { href: string; label: string; tooltip: string; badge?: string }[];
}) {
  const groupRef = useRef<HTMLSpanElement>(null);
  const ttRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [show, setShow] = useState(false);

  const handleEnter = (e: React.MouseEvent<HTMLAnchorElement>, tip: string) => {
    if (!groupRef.current || !ttRef.current || !textRef.current) return;
    const target = e.currentTarget;
    textRef.current.textContent = tip;

    // Ölçüm için geçici genişlik hesabı
    const textWidth = textRef.current.scrollWidth + 22;
    const x =
      target.offsetLeft + target.offsetWidth / 2 - textWidth / 2;

    if (!show) {
      ttRef.current.style.transition = "none";
      ttRef.current.style.setProperty("--tt-x", `${x}px`);
      ttRef.current.style.width = `${textWidth}px`;
      void ttRef.current.offsetWidth;
      ttRef.current.style.transition = "";
      setShow(true);
    } else {
      ttRef.current.style.setProperty("--tt-x", `${x}px`);
      ttRef.current.style.width = `${textWidth}px`;
    }
  };

  return (
    <span
      ref={groupRef}
      onMouseLeave={() => setShow(false)}
      className="t-tt-group hidden sm:inline-flex items-center gap-6 text-xs font-medium text-muted"
    >
      {items.map((item) => (
        <a
          key={item.label}
          href={item.href}
          onMouseEnter={(e) => handleEnter(e, item.tooltip)}
          className="t-tt-trigger relative hover:text-fg transition py-1"
        >
          {item.label}
          {item.badge && (
            <span className="t-badge" data-open="true">
              <span className="t-badge-dot">{item.badge}</span>
            </span>
          )}
        </a>
      ))}
      <span
        ref={ttRef}
        className="t-tt"
        role="tooltip"
        aria-hidden={!show}
        data-show={show ? "true" : "false"}
      >
        <span ref={textRef} className="t-tt-text" />
      </span>
    </span>
  );
}

// ============================================================================
// 9. SUCCESS CHECK (.t-success-check)
// ============================================================================
export function SuccessCheck({ show }: { show: boolean }) {
  return (
    <span
      className="t-success-check"
      data-state={show ? "in" : "out"}
      aria-hidden="true"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 13l4 4L19 7"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

// ============================================================================
// 10. SPINNING COUNTER (.t-reel)
// ============================================================================
function SpinningReelColumn({ target, index }: { target: number; index: number }) {
  const colRef = useRef<HTMLDivElement>(null);
  const currentPosRef = useRef<number>(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const col = colRef.current;
    if (!col) return;
    const cells = col.querySelectorAll<HTMLElement>(".t-reel-digit");
    const startVal = currentPosRef.current;
    let delta = target - (startVal % 10);
    if (delta < 0) delta += 10;
    const totalSteps = delta === 0 ? 10 : delta + 10;
    const staggerDelay = index * 90;
    const duration = 680 + index * 60;
    const startTime = performance.now() + staggerDelay;

    const renderDigits = (pos: number, velocity: number) => {
      const wrappedPos = ((pos % 10) + 10) % 10;
      cells.forEach((cell, d) => {
        let dist = d - wrappedPos;
        if (dist > 5) dist -= 10;
        if (dist < -5) dist += 10;
        const absDist = Math.abs(dist);
        if (absDist > 0.85) {
          cell.style.opacity = "0";
          return;
        }
        const yEm = dist * 0.52;
        const scale = 1 - Math.min(absDist, 1) * 0.3;
        const opacity = Math.max(0, 1 - absDist * 0.83);
        const blurPx = (absDist * 1.8 + velocity * 1.4).toFixed(2);
        cell.style.opacity = opacity.toFixed(3);
        cell.style.transform = `translateY(${yEm.toFixed(3)}em) scale(${scale.toFixed(3)})`;
        cell.style.filter = Number(blurPx) > 0.15 ? `blur(${blurPx}px)` : "none";
      });
    };

    const tick = (now: number) => {
      if (now < startTime) {
        renderDigits(startVal, 0);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startTime) / duration);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const eased = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      const currentPos = startVal + totalSteps * eased;
      const velocity = Math.sin(t * Math.PI);
      currentPosRef.current = currentPos;
      renderDigits(currentPos, t < 1 ? velocity : 0);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else {
        currentPosRef.current = target;
        renderDigits(target, 0);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, index]);

  return (
    <span ref={colRef} className="t-reel-col">
      <span className="t-reel-sizer">0</span>
      {Array.from({ length: 10 }, (_, d) => (
        <span key={d} className="t-reel-digit">
          {d}
        </span>
      ))}
    </span>
  );
}

export function SpinningCounter({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  return (
    <div className={`t-reel tabular-nums ${className}`}>
      {value.split("").map((ch, idx) =>
        /\d/.test(ch) ? (
          <SpinningReelColumn key={idx} index={idx} target={parseInt(ch, 10)} />
        ) : (
          <span key={idx} className="t-reel-sep">
            {ch}
          </span>
        )
      )}
    </div>
  );
}
// ============================================================================
// 11. LIKE / SHORTLIST BUTTON (.t-like) — 8-Dot Particle Burst
// ============================================================================
export function LikeButton({
  liked,
  onToggle,
  label,
}: {
  liked: boolean;
  onToggle: (e: React.MouseEvent) => void;
  label?: string;
}) {
  const { t } = useT();
  const btnRef = useRef<HTMLButtonElement>(null);
  const DIST = 20;

  const seedParticles = () => {
    if (!btnRef.current) return;
    const dots = btnRef.current.querySelectorAll<HTMLElement>(".t-like-particles i");
    dots.forEach((dot, i) => {
      const angle = (360 / dots.length) * i + (Math.random() * 2 - 1) * 16;
      const mag = DIST * (0.68 + Math.random() * 0.5);
      const rad = (angle * Math.PI) / 180;
      dot.style.setProperty("--px", `${(Math.cos(rad) * mag).toFixed(2)}px`);
      dot.style.setProperty("--py", `${(Math.sin(rad) * mag).toFixed(2)}px`);
      dot.style.setProperty(
        "--pdur",
        `calc(var(--like-particle-dur) * ${(0.78 + Math.random() * 0.44).toFixed(3)})`
      );
      dot.style.setProperty("--pdelay", `${Math.round(Math.random() * 70)}ms`);
      dot.style.setProperty("--p-end-scale", (0.35 + Math.random() * 0.4).toFixed(2));
      dot.style.setProperty("--psize", (0.6 + Math.random() * 0.8).toFixed(2));
    });
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = btnRef.current;
    if (el) {
      if (!liked) {
        el.classList.remove("is-bursting");
        seedParticles();
        void el.offsetWidth;
        el.classList.add("is-bursting");
      } else {
        el.classList.remove("is-bursting");
      }
    }
    onToggle(e);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      data-liked={liked ? "true" : "false"}
      aria-pressed={liked}
      aria-label={t(liked ? "common.unsave" : "common.save")}
      onClick={handleClick}
      className="t-like relative inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 px-2.5 rounded-full bg-tint/[0.07] hover:bg-tint/[0.14] text-xs text-soft transition cursor-pointer"
    >
      <span className="t-like-icon inline-flex">
        <svg className="t-like-heart" width="15" height="15" viewBox="0 0 16 16" fill="none">
          <path
            d="M7.99511 3.42388C6.66221 1.8656 4.4395 1.44643 2.76947 2.87334C1.09944 4.30026 0.86432 6.68598 2.17581 8.3736C3.26622 9.77674 6.56619 12.7361 7.64774 13.6939C7.76874 13.801 7.82925 13.8546 7.89982 13.8757C7.96141 13.8941 8.02881 13.8941 8.0904 13.8757C8.16097 13.8546 8.22147 13.801 8.34248 13.6939C9.42403 12.7361 12.724 9.77674 13.8144 8.3736C15.1259 6.68598 14.9195 4.28525 13.2207 2.87334C11.522 1.46144 9.32801 1.8656 7.99511 3.42388Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="t-like-particles" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      {label && <span className="text-[13px] font-medium">{label}</span>}
    </button>
  );
}

// ============================================================================
// 12. SKELETON LOADER & REVEAL (.t-skel)
// ============================================================================
export function SkeletonReveal({
  revealed,
  skeleton,
  children,
}: {
  revealed: boolean;
  skeleton: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={`t-skel ${revealed ? "is-revealed" : ""}`}>
      <div className="t-skel-skeleton is-pulsing">{skeleton}</div>
      <div className="t-skel-content">{children}</div>
    </div>
  );
}

// src/components/TransitionsUI.tsx dosyasının EN ALTINA eklenecek kısım:

// ============================================================================
// 13. CONFETTI BURST STAGE + MORPHING CTA + UPLOAD MODAL STYLES
// ============================================================================
const __CONFETTI_AND_UPLOAD_STYLES = `
:root {
  --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
  --press-scale: 0.98;
  --press-dur: 150ms;
  --icon-swap-dur: 280ms;
  --icon-swap-ease: cubic-bezier(0.2, 0, 0, 1);
  --icon-swap-scale: 0.25;
  --icon-swap-blur: 4px;
  --label-morph-dur: 300ms;
  --label-morph-blur: 4px;
  --swap-dur: 200ms;
  --swap-distance: 6px;
  --swap-blur: 3px;
  --spin-dur: 700ms;
  --cta-state-dur: 250ms;

  --confetti-count: 120;
  --confetti-gravity: 1300;
  --confetti-size: 5.6px;
  --confetti-sway: 16;
  --confetti-bounce: 0.3;
  --confetti-hold: 1600ms;
  --confetti-fade: 600ms;

  --modal-open-dur: 250ms;
  --modal-close-dur: 150ms;
  --modal-scale: 0.96;
  --modal-scale-close: 0.96;
  --modal-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --text-swap-dur: 160ms;
  --text-swap-translate-y: 5px;
  --text-swap-blur: 2px;
  --text-swap-ease: ease-in-out;
  --progress-dur: 150ms;
}

/* Confetti Stage */
.t-confetti-stage {
  position: relative;
  overflow: hidden;
}
.t-confetti-stage button {
  position: relative;
  z-index: 1;
}
.t-confetti-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 20;
  pointer-events: none;
}

/* Pay / Offer CTA Button */
.pay-cta {
  height: 40px;
  width: 100%;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 40px;
  background-color: var(--solid);
  color: var(--on-solid);
  font-size: 13px;
  white-space: nowrap;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform var(--press-dur) var(--ease-smooth-out),
    background-color var(--cta-state-dur) var(--ease-smooth-out),
    color var(--cta-state-dur) var(--ease-smooth-out),
    box-shadow var(--cta-state-dur) var(--ease-smooth-out);
}
.pay-cta:not([aria-disabled="true"]):hover {
  background-color: var(--solid);
}
.pay-cta:not([aria-disabled="true"]):active {
  transform: scale(var(--press-scale));
}
.pay-cta[aria-disabled="true"] {
  cursor: default;
  background-color: color-mix(in srgb, var(--tone-strong) 12%, transparent);
  color: var(--tone-strong);
}
/* Kart içindeki eylem geri planda durur, kartın üstüne gelince öne çıkar */
.match-card .pay-cta { height: 36px; }
.match-card .pay-cta[data-state="idle"] { background-color: rgb(var(--tint) / 0.1); color: var(--fg); }
.match-card:hover .pay-cta[data-state="idle"],
.match-card .pay-cta[data-state="idle"]:focus-visible { background-color: var(--solid); color: var(--on-solid); }

/* Icon Swap Inside CTA */
.pay-icon {
  position: relative;
  width: 16px;
  height: 16px;
  flex: none;
}
.pay-icon .ic {
  position: absolute;
  inset: 0;
  margin: auto;
  opacity: 0;
  scale: var(--icon-swap-scale);
  filter: blur(var(--icon-swap-blur));
  transition:
    opacity var(--icon-swap-dur) var(--icon-swap-ease),
    scale var(--icon-swap-dur) var(--icon-swap-ease),
    filter var(--icon-swap-dur) var(--icon-swap-ease);
}
.pay-cta[data-state="idle"] .ic-send,
.pay-cta[data-state="loading"] .ic-spin,
.pay-cta[data-state="done"] .ic-check {
  opacity: 1;
  scale: 1;
  filter: blur(0);
}
.ic-spin { width: 14px; height: 14px; }
.ic-spin::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(0, 0, 0, 0.2);
  border-top-color: currentColor;
  box-sizing: border-box;
  animation: pay-spin var(--spin-dur) linear infinite;
}
@keyframes pay-spin { to { transform: rotate(360deg); } }

/* Label Morph & Status Swap */
.t-label-morph { display: inline-flex; white-space: nowrap; }
.t-label-tail {
  display: inline-grid;
  justify-items: center;
  transition: width var(--label-morph-dur) var(--ease-smooth-out);
}
.t-label-part {
  grid-area: 1 / 1;
  opacity: 0;
  filter: blur(var(--label-morph-blur));
  transition:
    opacity var(--label-morph-dur) var(--ease-smooth-out),
    filter var(--label-morph-dur) var(--ease-smooth-out);
}
.t-label-part.is-on { opacity: 1; filter: blur(0); }

.t-swap {
  display: inline-block;
  transition:
    opacity var(--swap-dur) var(--ease-smooth-out),
    transform var(--swap-dur) var(--ease-smooth-out),
    filter var(--swap-dur) var(--ease-smooth-out);
}
.t-swap.is-exit {
  opacity: 0;
  transform: translateY(calc(var(--swap-distance) * -1));
  filter: blur(var(--swap-blur));
}
.t-swap.is-enter-start {
  transition: none;
  opacity: 0;
  transform: translateY(var(--swap-distance));
  filter: blur(var(--swap-blur));
}

/* Upload Modal (.up, .zone, .t-icon-swap, .t-text-swap) */
.up-zone {
  display: grid;
  border-radius: 18px;
  background: rgb(var(--tint) / 0.03);
  border: 1px dashed rgb(var(--tint) / 0.14);
  overflow: hidden;
}
.up-zone > * {
  grid-area: 1 / 1;
  transition:
    opacity var(--icon-swap-dur) var(--icon-swap-ease),
    filter var(--icon-swap-dur) var(--icon-swap-ease);
}
.up-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 140px;
  text-align: center;
  color: #a1a1aa;
  cursor: pointer;
}
.up-file {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 0 20px;
  height: 140px;
  opacity: 0;
  filter: blur(var(--icon-swap-blur));
  pointer-events: none;
}
.up-zone[data-phase="idle"] .up-drop { opacity: 1; filter: blur(0); }
.up-zone:not([data-phase="idle"]) .up-drop { opacity: 0; filter: blur(var(--icon-swap-blur)); pointer-events: none; }
.up-zone:not([data-phase="idle"]) .up-file { opacity: 1; filter: blur(0); pointer-events: auto; }

.up-bar {
  height: 5px;
  border-radius: 99px;
  background: rgb(var(--tint) / 0.08);
  overflow: hidden;
}
.up-fill {
  height: 100%;
  width: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, rgb(var(--tint) / 0.3), #ffffff);
  transform-origin: left;
  transform: scaleX(0);
  transition: transform var(--progress-dur) var(--ease-smooth-out);
}

.t-icon-swap { position: relative; display: inline-grid; }
.t-icon-swap .t-icon {
  grid-area: 1 / 1;
  display: grid;
  place-items: center;
  transition:
    opacity var(--icon-swap-dur) var(--icon-swap-ease),
    filter var(--icon-swap-dur) var(--icon-swap-ease),
    transform var(--icon-swap-dur) var(--icon-swap-ease);
}
.t-icon-swap[data-state="a"] .t-icon[data-icon="a"],
.t-icon-swap[data-state="b"] .t-icon[data-icon="b"] {
  opacity: 1;
  filter: blur(0);
  transform: scale(1);
}
.t-icon-swap[data-state="a"] .t-icon[data-icon="b"],
.t-icon-swap[data-state="b"] .t-icon[data-icon="a"] {
  opacity: 0;
  filter: blur(2px);
  transform: scale(0.25);
}

.t-text-swap {
  display: inline-block;
  transform: translateY(0);
  filter: blur(0);
  opacity: 1;
  transition:
    transform var(--text-swap-dur) var(--text-swap-ease),
    filter var(--text-swap-dur) var(--text-swap-ease),
    opacity var(--text-swap-dur) var(--text-swap-ease);
}
.t-text-swap.is-exit {
  transform: translateY(calc(var(--text-swap-translate-y) * -1));
  filter: blur(var(--text-swap-blur));
  opacity: 0;
}
.t-text-swap.is-enter-start {
  transform: translateY(var(--text-swap-translate-y));
  filter: blur(var(--text-swap-blur));
  opacity: 0;
  transition: none;
}
`;

if (typeof document !== "undefined" && !document.getElementById("transitions-confetti-upload")) {
  const __style2 = document.createElement("style");
  __style2.id = "transitions-confetti-upload";
  __style2.textContent = __CONFETTI_AND_UPLOAD_STYLES;
  document.head.appendChild(__style2);
}

// ============================================================================
// 14. FİZİK MOTORLU CONFETTI BURST + MORPHING ACTION BUTTON
//     (Konfetiler doğrudan butonun üst yüzeyine çarpıp seker!)
// ============================================================================
interface ConfettiFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  swayPhase: number;
  swaySpeed: number;
  landed: boolean;
}

const CONFETTI_COLORS = [
  "#FFFFFF",
  "#DCE6FA",
  "#AEBBD3",
  "#A9E8C8",
  "#EFD6A0",
];

export function fireStageConfetti(
  canvas: HTMLCanvasElement,
  landingButton: HTMLElement | null
) {
  const stageEl = canvas.parentElement || canvas;
  const rect = stageEl.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const isLargeModal = rect.width > 520;

  let btnLeft = rect.width * 0.2;
  let btnRight = rect.width * 0.8;
  let btnTopY = rect.height - 28;

  if (landingButton) {
    const bRect = landingButton.getBoundingClientRect();
    btnLeft = bRect.left - rect.left;
    btnRight = bRect.right - rect.left;
    btnTopY = bRect.top - rect.top + 3;
  }

  const count = isLargeModal ? 150 : 90;
  const gravity = isLargeModal ? 820 : 1100;
  const baseSize = isLargeModal ? 6 : 5.2;
  const swayAmp = 24;
  const bounce = 0.28;
  const holdMs = 2200;
  const fadeMs = 700;

  const flakes: ConfettiFlake[] = Array.from({ length: count }, () => {
    // SADECE EN ÜSTTEN (TAVANDAN) TÜM KART GENİŞLİĞİ BOYUNCA PATLASIN
    const startX = rect.width * (0.05 + Math.random() * 0.9);
    const startY = -12 + Math.random() * 30;

    // Aşağı ve hafif yanlara doğru doğal saçılım açısı
    const vx = (Math.random() - 0.5) * 220;
    const vy = 40 + Math.random() * 240;

    return {
      x: startX,
      y: startY,
      vx,
      vy,
      size: baseSize * (0.75 + Math.random() * 0.6),
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 11,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 2.5 + Math.random() * 3.5,
      landed: false,
    };
  });

  let lastTime = performance.now();
  const startTime = lastTime;

  const step = (now: number) => {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now - startTime;

    ctx.clearRect(0, 0, rect.width, rect.height);

    let alpha = 1;
    if (elapsed > holdMs) {
      alpha = Math.max(0, 1 - (elapsed - holdMs) / fadeMs);
    }
    ctx.globalAlpha = alpha;

    const bottomFloorY = rect.height - 8;

    flakes.forEach((f) => {
      if (!f.landed) {
        f.vy += gravity * dt;
        f.vx *= 0.99;
        f.swayPhase += f.swaySpeed * dt;
        f.x += (f.vx + Math.sin(f.swayPhase) * swayAmp) * dt;
        f.y += f.vy * dt;
        f.rotation += f.vRot * dt;

        // Küçük kartta butonun üstüne, büyük modalda ise en alt tabana inip seksin
        if (
          !isLargeModal &&
          landingButton &&
          f.y >= btnTopY &&
          f.y <= btnTopY + 14 &&
          f.vy > 0 &&
          f.x >= btnLeft &&
          f.x <= btnRight
        ) {
          if (Math.abs(f.vy) > 90) {
            f.y = btnTopY;
            f.vy = -f.vy * bounce;
            f.vx *= 0.65;
          } else {
            f.y = btnTopY;
            f.vy = 0;
            f.vx = 0;
            f.landed = true;
          }
        } else if (f.y >= bottomFloorY) {
          if (Math.abs(f.vy) > 105) {
            f.y = bottomFloorY;
            f.vy = -f.vy * bounce;
            f.vx *= 0.6;
          } else {
            f.y = bottomFloorY;
            f.vy = 0;
            f.vx = 0;
            f.landed = true;
          }
        }
      }

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.fillStyle = f.color;
      ctx.fillRect(-f.size / 2, -f.size / 3, f.size, f.size * 0.66);
      ctx.restore();
    });

    if (elapsed < holdMs + fadeMs) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, rect.width, rect.height);
    }
  };

  requestAnimationFrame(step);
}

export function ConfettiActionButton({
  idleLabel,
  loadingLabel,
  doneLabel,
  statusIdle,
  statusDone,
  initialDone = false,
  onSuccess,
  stageCanvasRef,
}: {
  idleLabel: string;
  loadingLabel: string;
  doneLabel: string;
  statusIdle?: string;
  statusDone?: string;
  initialDone?: boolean;
  onSuccess?: () => void;
  stageCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const [state, setState] = useState<"idle" | "loading" | "done">(
    initialDone ? "done" : "idle"
  );
  const [swapPhase, setSwapPhase] = useState<"rest" | "exit" | "enter">("rest");
  const [statusText, setStatusText] = useState(
    initialDone ? statusDone : statusIdle
  );

  const btnRef = useRef<HTMLButtonElement>(null);
  const localCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setState(initialDone ? "done" : "idle");
    setStatusText(initialDone ? statusDone : statusIdle);
  }, [initialDone, statusIdle, statusDone]);

  const swapCaption = (nextText?: string) => {
    if (!nextText) return;
    setSwapPhase("exit");
    window.setTimeout(() => {
      setStatusText(nextText);
      setSwapPhase("enter");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setSwapPhase("rest"));
      });
    }, 180);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (state !== "idle") return;
    setState("loading");

    window.setTimeout(() => {
      setState("done");
      swapCaption(statusDone);
      onSuccess?.();

      const targetCanvas = stageCanvasRef?.current || localCanvasRef.current;
      if (targetCanvas) {
        fireStageConfetti(targetCanvas, btnRef.current);
      }
    }, 600);
  };

  const currentLabel =
    state === "idle" ? idleLabel : state === "loading" ? loadingLabel : doneLabel;

  return (
    <div className="relative space-y-2">
      {!stageCanvasRef && (
        <canvas
          ref={localCanvasRef}
          className="t-confetti-canvas"
          aria-hidden="true"
        />
      )}

      {statusText && (
        <div className="text-[13px] text-muted">
          <span
            className={`t-swap ${
              swapPhase === "exit"
                ? "is-exit"
                : swapPhase === "enter"
                ? "is-enter-start"
                : ""
            }`}
          >
            {statusText}
          </span>
        </div>
      )}

      <button
        ref={btnRef}
        type="button"
        data-state={state}
        aria-disabled={state !== "idle" ? "true" : "false"}
        onClick={handleClick}
        className="pay-cta"
      >
        <span className="pay-icon" aria-hidden="true">
          <svg
            className="ic ic-send"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
            />
          </svg>
          <span className="ic ic-spin" />
          <svg
            className="ic ic-check"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
        </span>

        {/* Net, sıfır bulanıklıklı etiket gösterimi */}
        <span className="font-semibold tracking-tight">{currentLabel}</span>
      </button>
    </div>
  );
}

// ============================================================================
// 15. ANIMATED CV UPLOAD & GITHUB SYNC MODAL (.zone + .t-icon-swap + .t-text-swap)
// ============================================================================
export function CvUploadZone({
  fileName,
  onComplete,
}: {
  fileName: string;
  onComplete?: (parsedSkills: string[]) => void;
}) {
  const [phase, setPhase] = useState<"idle" | "uploading" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [selectedName, setSelectedName] = useState(fileName);
  const [btnLabel, setBtnLabel] = useState("PDF CV Seç & Yükle");
  const [textSwapState, setTextSwapState] = useState<"rest" | "exit" | "enter">(
    "rest"
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const swapButtonText = (next: string) => {
    setTextSwapState("exit");
    window.setTimeout(() => {
      setBtnLabel(next);
      setTextSwapState("enter");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setTextSwapState("rest"));
      });
    }, 150);
  };

  const startUploadSimulation = (name: string) => {
    setSelectedName(name);
    setPhase("uploading");
    setProgress(0);
    swapButtonText("CV & GitHub Taranıyor…");

    const start = performance.now();
    const duration = 1600;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(Math.round(p * 100));
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        setPhase("done");
        swapButtonText("✓ CV Doğrulandı & Eşleşti");
        onComplete?.(["C#", "ASP.NET Core", "PostgreSQL", "React", "TypeScript"]);
      }
    };
    requestAnimationFrame(tick);
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          startUploadSimulation(f ? f.name : "Ali_Efe_Malis_CV_2026.pdf");
        }}
      />

      <div className="up-zone" data-phase={phase}>
        {/* IDLE DROP STATE */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="up-drop hover:bg-tint/[0.02] transition"
        >
          <div className="w-10 h-10 rounded-xl bg-tint/[0.06] border border-tint/10 flex items-center justify-center text-fg">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
              />
            </svg>
          </div>
          <div className="text-xs font-medium text-soft">
            PDF Özgeçmişinizi (CV) buraya bırakın veya tıklayın
          </div>
          <div className="text-[13px] text-faint">
            C# PdfPig motoru CV iddialarınızı GitHub repolarınızla çapraz doğrular
          </div>
        </div>

        {/* UPLOADING / DONE FILE STATE */}
        <div className="up-file">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-tint/[0.07] border border-tint/10 grid place-items-center">
              <span
                className="t-icon-swap"
                data-state={phase === "done" ? "b" : "a"}
              >
                {/* Icon A: File */}
                <span className="t-icon text-soft" data-icon="a">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </span>

                {/* Icon B: Check */}
                <span className="t-icon text-fg" data-icon="b">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                </span>
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-fg truncate">
                {selectedName}
              </div>
              <div className="text-[13px] text-muted">
                {phase === "done"
                  ? "14 GitHub reposu ile eşleştirildi • 0 Tutarsızlık"
                  : "PDF katmanları ayrıştırılıyor…"}
              </div>
            </div>

            <span className="text-sm font-medium tabular-nums text-fg pct">
              {progress}%
            </span>
          </div>

          <div className="up-bar">
            <div
              className="up-fill"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* Alt Aksiyon Butonları (t-text-swap entegreli) */}
      <div className="flex items-center justify-between pt-1">
        {phase !== "idle" ? (
          <button
            type="button"
            onClick={() => {
              setPhase("idle");
              setProgress(0);
              swapButtonText("PDF CV Seç & Yükle");
            }}
            className="px-3.5 py-2 rounded-full bg-tint/[0.06] hover:bg-tint/10 text-xs text-soft cursor-pointer"
          >
            Farklı Dosya Seç
          </button>
        ) : (
          <span className="text-[13px] text-faint">Maksimum boyut: 10 MB (PDF)</span>
        )}

        <button
          type="button"
          onClick={() => {
            if (phase === "idle") {
              startUploadSimulation(fileName);
            }
          }}
          className={`px-5 py-2.5 rounded-full text-xs font-semibold transition cursor-pointer ${
            phase === "done"
              ? "btn-solid"
              : "btn-solid"
          }`}
        >
          <span
            className={`t-text-swap ${
              textSwapState === "exit"
                ? "is-exit"
                : textSwapState === "enter"
                ? "is-enter-start"
                : ""
            }`}
          >
            {btnLabel}
          </span>
        </button>
      </div>
    </div>
  );
}