"use client";
import "pannellum/build/pannellum.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Project, Scene } from "@/lib/types";
import { PanoEngine } from "./engine";
import { LotCard } from "./LotCard";
import { Legend } from "./Legend";
import { FullscreenButton } from "./FullscreenButton";

/** Visor público de un proyecto (lo que ve el cliente). */
export function TourViewer({ project, scenes }: { project: Project; scenes: Scene[] }) {
  const box = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const engine = useRef<PanoEngine | null>(null);
  const [cur, setCur] = useState<string | null>(null);
  const [card, setCard] = useState<string | null>(null);

  useEffect(() => {
    const e = new PanoEngine(box.current!, {
      onSceneChange: (id) => {
        setCur(id);
        setCard(null);
      },
      onTap: (hit) => {
        if (!hit) return setCard(null);
        if (hit.type === "link") return e.goScene(hit.target);
        setCard(hit.id);
      },
    });
    engine.current = e;
    return () => e.destroy();
  }, []);

  useEffect(() => {
    engine.current?.setScenes(scenes);
  }, [scenes]);

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    e.highlight = new Set(card ? [card] : []);
  }, [card]);

  const lot = useMemo(() => scenes.flatMap((s) => s.lots).find((l) => l.id === card) ?? null, [scenes, card]);

  return (
    <div ref={shell} className="fixed inset-0 bg-black text-white">
      <div ref={box} className="pano-box absolute inset-0" />
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto absolute left-14 top-3 z-10 max-w-[calc(100%-7rem)] rounded-xl bg-slate-950/75 px-4 py-2 backdrop-blur">
          <h1 className="truncate text-base font-bold sm:text-lg">{project.title}</h1>
        </div>
        <FullscreenButton target={shell} className="absolute left-3 top-[72px] z-10" />
        <Link
          href="/"
          className="pointer-events-auto absolute right-3 top-3 z-10 rounded-full bg-slate-950/75 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/90 backdrop-blur hover:text-white"
        >
          Eje Aéreo
        </Link>
        {scenes.length > 1 && (
          <div className="pointer-events-auto absolute bottom-16 left-1/2 z-10 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap justify-center gap-2">
            {scenes.map((s) => (
              <button
                key={s.id}
                onClick={() => engine.current?.goScene(s.id)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium backdrop-blur ${
                  s.id === cur ? "bg-sky-500 text-white" : "bg-slate-950/75 text-white/90 hover:bg-slate-900"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
        <Legend scenes={scenes} />
        {lot && <LotCard lot={lot} projectTitle={project.title} whatsapp={project.whatsapp} onClose={() => setCard(null)} />}
      </div>
    </div>
  );
}
