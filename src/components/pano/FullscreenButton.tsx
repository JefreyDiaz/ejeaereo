"use client";
import { useEffect, useState, type RefObject } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** Pantalla completa de TODO el visor (foto + lotes + leyenda + ficha). */
export function FullscreenButton({ target, className = "" }: { target: RefObject<HTMLElement | null>; className?: string }) {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const d = document as FsDoc;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(Boolean(document.fullscreenEnabled || d.webkitFullscreenEnabled));
    const h = () => setActive(Boolean(document.fullscreenElement || d.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", h);
    document.addEventListener("webkitfullscreenchange", h);
    return () => {
      document.removeEventListener("fullscreenchange", h);
      document.removeEventListener("webkitfullscreenchange", h);
    };
  }, []);

  if (!supported) return null;

  function toggle() {
    const d = document as FsDoc;
    const el = target.current as FsEl | null;
    if (document.fullscreenElement || d.webkitFullscreenElement) {
      if (document.exitFullscreen) void document.exitFullscreen();
      else d.webkitExitFullscreen?.();
    } else if (el) {
      if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else el.webkitRequestFullscreen?.();
    }
  }

  return (
    <button
      onClick={toggle}
      aria-label={active ? "Salir de pantalla completa" : "Pantalla completa"}
      className={`pointer-events-auto grid h-[26px] w-[26px] place-items-center rounded-[3px] border border-black/25 bg-white text-slate-900 shadow-sm hover:bg-slate-100 ${className}`}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {active ? (
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        ) : (
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        )}
      </svg>
    </button>
  );
}
