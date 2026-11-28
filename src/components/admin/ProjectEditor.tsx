"use client";
import "pannellum/build/pannellum.css";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleCheck, Crosshair, ExternalLink, Eye, ImagePlus, MapPin, Move, PencilLine, Spline, Star, Trash2, Undo2 } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { BUCKET, publicImageUrl } from "@/lib/supabase/config";
import { lotToRow, money, sceneToRow, slugify, toProject, toScenes } from "@/lib/mappers";
import { STATUS, type Lot, type LotRow, type LotStatus, type Project, type ProjectRow, type Scene, type SceneRow } from "@/lib/types";
import { PanoEngine, lotCenter, type Hit, type Mode } from "@/components/pano/engine";
import { LotCard } from "@/components/pano/LotCard";
import { Legend } from "@/components/pano/Legend";
import { FullscreenButton } from "@/components/pano/FullscreenButton";
import { AdminHeader } from "./AdminHeader";

type SaveState = "saved" | "dirty" | "saving" | "error";
type Tab = "editor" | "lotes" | "ajustes";

const uid = () => crypto.randomUUID();
const toNum = (v: string) => (v.trim() === "" || isNaN(+v) ? null : +v);

/* ---------- Pequeños componentes de interfaz ---------- */
function Section({ title, children, hint }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-white/10 px-4 py-4 first:border-t-0">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {hint && <p className="mt-1 text-xs leading-relaxed text-slate-400">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-3 block text-xs text-slate-400">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}
const inputCls =
  "w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-500 disabled:opacity-50";
const btn = "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40";
const btnGhost = `${btn} bg-white/5 text-slate-100 hover:bg-white/10`;
const btnPrimary = `${btn} bg-sky-500 text-white hover:bg-sky-400`;
const btnDanger = `${btn} bg-red-500/10 text-red-300 hover:bg-red-500/20`;

/* ---------- Redimensiona la foto antes de subirla ---------- */
async function prepareImage(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(1, 8192 / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/jpeg", 0.88));
    return { blob, w: c.width, h: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProjectEditor({ id }: { id: string }) {
  const sb = getBrowserSupabase();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loadError, setLoadError] = useState("");
  const [cur, setCur] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [showCard, setShowCard] = useState(false);
  const [mode, setModeState] = useState<Mode>("ver");
  const [draftCount, setDraftCount] = useState(0);
  const [redrawId, setRedrawId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("editor");
  const [save, setSave] = useState<SaveState>("saved");
  const [saveMsg, setSaveMsg] = useState("");
  const [upload, setUpload] = useState("");
  const [haov, setHaov] = useState(360);
  const [linkTarget, setLinkTarget] = useState("");
  const [viewSaved, setViewSaved] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const engine = useRef<PanoEngine | null>(null);
  const goTo = useRef<string | null>(null);
  const ver = useRef(0);
  const savedVer = useRef(0);
  const saving = useRef(false);
  const projectRef = useRef<Project | null>(null);
  const scenesRef = useRef<Scene[]>([]);
  useLayoutEffect(() => {
    projectRef.current = project;
    scenesRef.current = scenes;
  });

  /* ---------- Cargar ---------- */
  useEffect(() => {
    (async () => {
      const { data: p, error } = await sb.from("projects").select("*").eq("id", id).maybeSingle();
      if (error || !p) return setLoadError(error?.message ?? "Proyecto no encontrado.");
      const [{ data: sc }, { data: lots }] = await Promise.all([
        sb.from("scenes").select("*").eq("project_id", id),
        sb.from("lots").select("*").eq("project_id", id),
      ]);
      setProject(toProject(p as ProjectRow));
      setScenes(toScenes((sc ?? []) as SceneRow[], (lots ?? []) as LotRow[]));
    })();
  }, [sb, id]);

  /* ---------- Cambios + guardado automático ---------- */
  const touch = () => {
    ver.current += 1;
    setSave("dirty");
  };
  const updateScenes = (fn: (s: Scene[]) => Scene[]) => {
    setScenes((s) => fn(s));
    touch();
  };
  const updateProject = (patch: Partial<Project>) => {
    setProject((p) => (p ? { ...p, ...patch } : p));
    touch();
  };
  const updateLot = (lotId: string, patch: Partial<Lot>) =>
    updateScenes((ss) => ss.map((s) => ({ ...s, lots: s.lots.map((l) => (l.id === lotId ? { ...l, ...patch } : l)) })));

  const saveAll = useCallback(async () => {
    if (saving.current) return;
    const p = projectRef.current;
    if (!p) return;
    saving.current = true;
    const target = ver.current;
    const sc = scenesRef.current;
    setSave("saving");
    try {
      const r1 = await sb
        .from("projects")
        .update({ title: p.title, slug: p.slug, description: p.description, whatsapp: p.whatsapp, published: p.published })
        .eq("id", id);
      if (r1.error) throw r1.error.code === "23505" ? new Error("Ese enlace ya lo usa otro proyecto.") : r1.error;
      const sceneIds = sc.map((s) => s.id);
      if (sc.length) {
        const r = await sb.from("scenes").upsert(sc.map((s, i) => sceneToRow(s, id, i)));
        if (r.error) throw r.error;
      }
      let del = sb.from("scenes").delete().eq("project_id", id);
      if (sceneIds.length) del = del.not("id", "in", `(${sceneIds.join(",")})`);
      const r2 = await del;
      if (r2.error) throw r2.error;
      const lots = sc.flatMap((s) => s.lots);
      if (lots.length) {
        const r = await sb.from("lots").upsert(lots.map((l) => lotToRow(l, id)));
        if (r.error) throw r.error;
      }
      let delL = sb.from("lots").delete().eq("project_id", id);
      if (lots.length) delL = delL.not("id", "in", `(${lots.map((l) => l.id).join(",")})`);
      const r3 = await delL;
      if (r3.error) throw r3.error;
      savedVer.current = target;
      setSaveMsg("");
      setSave(ver.current === target ? "saved" : "dirty");
    } catch (e) {
      setSave("error");
      setSaveMsg(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      saving.current = false;
    }
  }, [sb, id]);

  useEffect(() => {
    if (save !== "dirty") return;
    const t = setTimeout(() => void saveAll(), 1200);
    return () => clearTimeout(t);
  }, [save, project, scenes, saveAll]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (ver.current !== savedVer.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  /* ---------- Visor ---------- */
  const handlers = useRef<{ tap: (h: Hit | null, c: [number, number] | null) => void }>({ tap: () => {} });

  useEffect(() => {
    if (!project || !box.current) return;
    const e = new PanoEngine(box.current, {
      onSceneChange: (sid) => {
        setCur(sid);
        setSel(null);
        setShowCard(false);
        setModeState("ver");
        e.setMode("ver");
        setRedrawId(null);
      },
      onDraft: (n) => setDraftCount(n),
      onTap: (h, c) => handlers.current.tap(h, c),
    });
    engine.current = e;
    return () => {
      e.destroy();
      engine.current = null;
    };
  }, [project === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    e.setScenes(scenes, goTo.current);
    goTo.current = null;
  }, [scenes, project === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (engine.current) engine.current.highlight = new Set(sel ? [sel] : []);
  }, [sel]);

  const scene = scenes.find((s) => s.id === cur) ?? null;
  const selLot = scenes.flatMap((s) => s.lots).find((l) => l.id === sel) ?? null;
  const others = scenes.filter((s) => s.id !== cur);
  const linkDest = others.some((s) => s.id === linkTarget) ? linkTarget : (others[0]?.id ?? "");

  const setMode = (m: Mode) => {
    engine.current?.setMode(m);
    setModeState(m);
    if (m !== "dibujar") setRedrawId(null);
  };

  const onTap = (h: Hit | null, c: [number, number] | null) => {
    if (!scene) return;
    if (mode === "enlace") {
      if (c && linkDest) {
        const link = { id: uid(), pitch: c[0], yaw: c[1], target: linkDest };
        updateScenes((ss) => ss.map((s) => (s.id === scene.id ? { ...s, links: [...s.links, link] } : s)));
      }
      setMode("ver");
      return;
    }
    if (mode === "etiqueta") {
      if (c && sel) updateLot(sel, { label: c });
      setMode("ver");
      return;
    }
    if (!h) {
      setSel(null);
      setShowCard(false);
      return;
    }
    if (h.type === "link") return engine.current?.goScene(h.target);
    setSel(h.id);
    setShowCard(true);
  };
  useLayoutEffect(() => {
    handlers.current.tap = onTap;
  });

  /* ---------- Lotes ---------- */
  function startDraw() {
    setSel(null);
    setShowCard(false);
    setMode("dibujar");
  }
  function startRedraw(lotId: string) {
    setShowCard(false);
    setMode("dibujar");
    setRedrawId(lotId);
    if (engine.current) engine.current.hiddenLot = lotId;
  }
  function finishDraw() {
    const e = engine.current;
    if (!e || !scene) return;
    const pts = e.draft.slice();
    if (pts.length < 3) return;
    if (redrawId) {
      updateLot(redrawId, { poly: pts, label: null });
      setSel(redrawId);
    } else {
      const max = scenes.flatMap((s) => s.lots).reduce((m, l) => Math.max(m, parseInt(l.num, 10) || 0), 0);
      const lot: Lot = {
        id: uid(),
        sceneId: scene.id,
        num: String(max + 1),
        status: "disponible",
        area: null,
        price: null,
        note: "",
        poly: pts,
        label: null,
      };
      updateScenes((ss) => ss.map((s) => (s.id === scene.id ? { ...s, lots: [...s.lots, lot] } : s)));
      setSel(lot.id);
    }
    setShowCard(true);
    setMode("ver");
  }
  function cancelDraw() {
    const r = redrawId;
    setMode("ver");
    if (r) setSel(r);
  }
  function deleteLot(l: Lot) {
    if (!confirm(`¿Borrar el lote ${l.num}?`)) return;
    updateScenes((ss) => ss.map((s) => ({ ...s, lots: s.lots.filter((x) => x.id !== l.id) })));
    setSel(null);
    setShowCard(false);
  }
  function focusLot(l: Lot) {
    setSel(l.id);
    setShowCard(true);
    if (l.sceneId !== cur) {
      engine.current?.goScene(l.sceneId);
      setTimeout(() => {
        setSel(l.id);
        engine.current?.lookAt(lotCenter(l));
      }, 900);
    } else engine.current?.lookAt(lotCenter(l));
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;
      if (mode === "dibujar" && e.key === "Enter") finishDraw();
      if (mode !== "ver" && e.key === "Escape") cancelDraw();
      if (mode === "dibujar" && (e.key === "Backspace" || (e.key === "z" && (e.ctrlKey || e.metaKey)))) {
        e.preventDefault();
        engine.current?.undoPoint();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  /* ---------- Fotos 360 ---------- */
  async function addPhoto(file: File) {
    try {
      setUpload("Preparando foto…");
      const { blob, w, h } = await prepareImage(file);
      const sceneId = uid();
      const path = `${id}/${sceneId}-${Date.now()}.jpg`;
      setUpload(`Subiendo foto (${(blob.size / 1048576).toFixed(1)} MB)…`);
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw error;
      const ha = Math.min(360, Math.max(30, haov || 360));
      const va = Math.min(180, +((ha * h) / w).toFixed(2));
      const s: Scene = {
        id: sceneId,
        name: file.name.replace(/\.[^.]+$/, "").slice(0, 40) || `Foto ${scenes.length + 1}`,
        imagePath: path,
        imageUrl: publicImageUrl(path),
        haov: ha,
        vaov: va,
        view: { pitch: va >= 150 ? -35 : 0, yaw: 0, hfov: 100 },
        links: [],
        lots: [],
      };
      goTo.current = sceneId;
      updateScenes((ss) => [...ss, s]);
      setUpload("");
    } catch (e) {
      setUpload(`No se pudo subir: ${e instanceof Error ? e.message : "error"}`);
    }
  }
  function removeScene(s: Scene) {
    if (!confirm(`¿Quitar la foto "${s.name}" y todos sus lotes?`)) return;
    updateScenes((ss) =>
      ss.filter((x) => x.id !== s.id).map((x) => ({ ...x, links: x.links.filter((k) => k.target !== s.id) })),
    );
    void sb.storage.from(BUCKET).remove([s.imagePath]);
  }
  function makeFirst(s: Scene) {
    updateScenes((ss) => [s, ...ss.filter((x) => x.id !== s.id)]);
  }
  function saveView() {
    const v = engine.current?.getView();
    if (!v || !scene) return;
    updateScenes((ss) => ss.map((s) => (s.id === scene.id ? { ...s, view: v } : s)));
    setViewSaved(true);
    setTimeout(() => setViewSaved(false), 1500);
  }

  async function deleteProject() {
    if (!project) return;
    if (!confirm(`¿Borrar el proyecto "${project.title}" con todas sus fotos y lotes? No se puede deshacer.`)) return;
    const paths = scenes.map((s) => s.imagePath);
    if (paths.length) await sb.storage.from(BUCKET).remove(paths);
    const { error } = await sb.from("projects").delete().eq("id", id);
    if (error) return alert(error.message);
    ver.current = savedVer.current;
    router.push("/admin");
  }

  const allLots = useMemo(
    () =>
      scenes
        .flatMap((s) => s.lots.map((l) => ({ l, scene: s })))
        .sort((a, b) => a.l.num.localeCompare(b.l.num, "es", { numeric: true })),
    [scenes],
  );

  /* ---------- Render ---------- */
  if (loadError)
    return (
      <>
        <AdminHeader />
        <div className="p-8 text-red-300">
          {loadError}{" "}
          <Link href="/admin" className="text-sky-300 underline">
            Volver
          </Link>
        </div>
      </>
    );
  if (!project)
    return (
      <>
        <AdminHeader />
        <div className="p-8 text-slate-400">Cargando proyecto…</div>
      </>
    );

  const hint =
    mode === "dibujar"
      ? draftCount < 3
        ? `Toca las esquinas del lote (${draftCount} puntos)`
        : `${draftCount} puntos · Enter o "Terminar" para cerrar el lote`
      : mode === "enlace"
        ? "Toca donde quieres poner el enlace"
        : mode === "etiqueta"
          ? "Toca donde quieres el número del lote"
          : "";

  return (
    <div className="flex h-[100dvh] flex-col">
      <AdminHeader>
        <span className="hidden text-slate-600 sm:inline">/</span>
        <span className="truncate text-sm font-medium text-white">{project.title}</span>
        <SaveBadge state={save} msg={saveMsg} onRetry={() => void saveAll()} />
      </AdminHeader>

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        {/* Panel lateral */}
        <aside className="flex h-[52dvh] min-h-0 flex-col border-t border-white/10 bg-slate-950 md:h-auto md:w-[360px] md:border-r md:border-t-0">
          <div className="flex border-b border-white/10 text-sm">
            {(
              [
                ["editor", "Editor 360"],
                ["lotes", "Lotes"],
                ["ajustes", "Ajustes"],
              ] as [Tab, string][]
            ).map(([k, t]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex-1 py-3 font-medium ${tab === k ? "border-b-2 border-sky-400 text-white" : "text-slate-400 hover:text-white"}`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {tab === "editor" && (
              <>
                <Section title="Fotos 360" hint="La primera de la lista es con la que abre el tour.">
                  <div className="space-y-1.5">
                    {scenes.map((s, i) => (
                      <div
                        key={s.id}
                        className={`flex items-center gap-1.5 rounded-lg p-1.5 ${s.id === cur ? "bg-sky-500/10 ring-1 ring-sky-500/30" : ""}`}
                      >
                        <input
                          value={s.name}
                          onChange={(e) =>
                            updateScenes((ss) => ss.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))
                          }
                          className={`${inputCls} py-1.5`}
                        />
                        <button title="Ver" onClick={() => engine.current?.goScene(s.id)} className={`${btnGhost} px-2`}>
                          <Eye className="h-4 w-4" />
                        </button>
                        {i > 0 && (
                          <button title="Abrir el tour con esta foto" onClick={() => makeFirst(s)} className={`${btnGhost} px-2`}>
                            <Star className="h-4 w-4" />
                          </button>
                        )}
                        <button title="Quitar" onClick={() => removeScene(s)} className={`${btnGhost} px-2`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-end gap-2">
                    <label className={`${btnPrimary} cursor-pointer`}>
                      <ImagePlus className="h-4 w-4" /> Agregar foto 360
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) void addPhoto(f);
                        }}
                      />
                    </label>
                    <label className="text-[11px] text-slate-400">
                      Grados
                      <input
                        type="number"
                        min={30}
                        max={360}
                        value={haov}
                        onChange={(e) => setHaov(+e.target.value)}
                        className={`${inputCls} mt-0.5 w-20 py-1.5`}
                      />
                    </label>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Grados: 360 para fotos de Hugin o del dron; unos 240 para un panorama normal del celular.
                  </p>
                  {upload && <p className="mt-2 text-xs text-sky-300">{upload}</p>}
                  <button onClick={saveView} disabled={!scene} className={`${btnGhost} mt-3`}>
                    {viewSaved ? (
                      <>
                        <Check className="h-4 w-4" /> Vista guardada
                      </>
                    ) : (
                      <>
                        <Crosshair className="h-4 w-4" /> Usar esta vista como inicial
                      </>
                    )}
                  </button>
                </Section>

                <Section title="Lotes">
                  {mode === "dibujar" ? (
                    <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-3">
                      <p className="text-sm text-slate-200">
                        {redrawId ? "Redibujando el lote. " : ""}Toca cada esquina del lote, en orden. Puedes girar la foto arrastrando.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button onClick={finishDraw} disabled={draftCount < 3} className={btnPrimary}>
                          <Check className="h-4 w-4" /> Terminar
                        </button>
                        <button onClick={() => engine.current?.undoPoint()} disabled={!draftCount} className={btnGhost}>
                          <Undo2 className="h-4 w-4" /> Deshacer punto
                        </button>
                        <button onClick={cancelDraw} className={btnGhost}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={startDraw} disabled={!scene} className={btnPrimary}>
                      <PencilLine className="h-4 w-4" /> Dibujar lote nuevo
                    </button>
                  )}

                  {selLot && mode !== "dibujar" && (
                    <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <h3 className="mb-3 text-sm font-semibold text-white">Lote seleccionado</h3>
                      <LotFields lot={selLot} onChange={(p) => updateLot(selLot.id, p)} />
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => setMode("etiqueta")} className={btnGhost}>
                          <Move className="h-4 w-4" /> Mover número
                        </button>
                        <button onClick={() => startRedraw(selLot.id)} className={btnGhost}>
                          <Spline className="h-4 w-4" /> Redibujar
                        </button>
                        <button onClick={() => deleteLot(selLot)} className={btnDanger}>
                          <Trash2 className="h-4 w-4" /> Borrar
                        </button>
                        <button
                          onClick={() => {
                            setSel(null);
                            setShowCard(false);
                          }}
                          className={btnGhost}
                        >
                          <Check className="h-4 w-4" /> Listo
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 space-y-0.5">
                    {scene?.lots.length === 0 && <p className="text-xs text-slate-500">Aún no hay lotes en esta foto.</p>}
                    {scene?.lots
                      .slice()
                      .sort((a, b) => a.num.localeCompare(b.num, "es", { numeric: true }))
                      .map((l) => (
                        <button
                          key={l.id}
                          onClick={() => focusLot(l)}
                          className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
                            l.id === sel ? "bg-sky-500/15 text-white" : "text-slate-300 hover:bg-white/5"
                          }`}
                        >
                          <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STATUS[l.status].color }} />
                          <span className="truncate">
                            Lote {l.num} · {STATUS[l.status].label}
                            {l.area ? ` · ${l.area} m²` : ""}
                          </span>
                        </button>
                      ))}
                  </div>
                </Section>

                <Section title="Enlaces entre fotos" hint="Un punto que al tocarlo lleva a otra foto, por ejemplo del aire a la vista desde el suelo.">
                  {others.length ? (
                    <div className="flex gap-2">
                      <select value={linkDest} onChange={(e) => setLinkTarget(e.target.value)} className={inputCls}>
                        {others.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <button onClick={() => setMode("enlace")} disabled={!scene} className={`${btnGhost} shrink-0`}>
                        <MapPin className="h-4 w-4" /> Poner
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Agrega otra foto 360 para poder enlazarlas.</p>
                  )}
                  <div className="mt-2 space-y-1">
                    {scene?.links.map((k) => (
                      <div key={k.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2 py-1.5 text-sm text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-sky-400" /> Va a: {scenes.find((s) => s.id === k.target)?.name ?? "(foto borrada)"}
                        </span>
                        <button
                          onClick={() =>
                            updateScenes((ss) =>
                              ss.map((s) => (s.id === scene.id ? { ...s, links: s.links.filter((x) => x.id !== k.id) } : s)),
                            )
                          }
                          className="px-2 text-slate-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </Section>
              </>
            )}

            {tab === "lotes" && (
              <Section title="Cambios rápidos" hint="Cambia estado, área o precio. Se guarda solo.">
                {allLots.length === 0 && <p className="text-xs text-slate-500">Aún no hay lotes. Dibújalos en la pestaña Editor 360.</p>}
                <div className="space-y-2">
                  {allLots.map(({ l, scene: s }) => (
                    <div key={l.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <button onClick={() => focusLot(l)} className="text-sm font-semibold text-white hover:text-sky-300">
                          Lote {l.num}
                        </button>
                        {scenes.length > 1 && <span className="text-[11px] text-slate-500">{s.name}</span>}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={l.status}
                          onChange={(e) => updateLot(l.id, { status: e.target.value as LotStatus })}
                          className={`${inputCls} px-2`}
                          style={{ color: STATUS[l.status].color }}
                        >
                          {(Object.keys(STATUS) as LotStatus[]).map((k) => (
                            <option key={k} value={k}>
                              {STATUS[k].label}
                            </option>
                          ))}
                        </select>
                        <input
                          inputMode="decimal"
                          placeholder="m²"
                          value={l.area ?? ""}
                          onChange={(e) => updateLot(l.id, { area: toNum(e.target.value) })}
                          className={`${inputCls} px-2`}
                        />
                        <input
                          inputMode="numeric"
                          placeholder="Precio"
                          value={l.price ?? ""}
                          onChange={(e) => updateLot(l.id, { price: toNum(e.target.value) })}
                          className={`${inputCls} px-2`}
                        />
                      </div>
                      {l.price !== null && <p className="mt-1 text-right text-[11px] text-slate-500">{money(l.price)}</p>}
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {tab === "ajustes" && (
              <>
                <Section title="Proyecto">
                  <Field label="Nombre">
                    <input value={project.title} onChange={(e) => updateProject({ title: e.target.value })} className={inputCls} />
                  </Field>
                  <Field label="Enlace del tour">
                    <div className="flex items-center rounded-lg border border-white/10 bg-slate-900 pl-3 text-sm focus-within:border-sky-500">
                      <span className="text-slate-500">/tour/</span>
                      <input
                        value={project.slug}
                        onChange={(e) =>
                          updateProject({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-") })
                        }
                        onBlur={() => updateProject({ slug: slugify(project.slug) || "proyecto" })}
                        className="w-full bg-transparent py-2 pr-3 text-white outline-none"
                      />
                    </div>
                  </Field>
                  <Field label="WhatsApp para este proyecto (con 57 adelante)">
                    <input
                      inputMode="numeric"
                      placeholder="573001234567"
                      value={project.whatsapp}
                      onChange={(e) => updateProject({ whatsapp: e.target.value })}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Descripción corta (opcional)">
                    <textarea
                      rows={3}
                      value={project.description}
                      onChange={(e) => updateProject({ description: e.target.value })}
                      className={inputCls}
                    />
                  </Field>
                </Section>
                <Section title="Publicación" hint="Solo los proyectos publicados se ven en la página y en su enlace.">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={project.published}
                      onChange={(e) => updateProject({ published: e.target.checked })}
                      className="h-5 w-5 accent-sky-500"
                    />
                    <span className="text-sm text-white">{project.published ? "Publicado" : "Borrador (oculto)"}</span>
                  </label>
                  {project.published && (
                    <a href={`/tour/${project.slug}`} target="_blank" className={`${btnGhost} mt-3`}>
                      Ver tour publicado <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </Section>
                <Section title="Zona peligrosa">
                  <button onClick={deleteProject} className={btnDanger}>
                    <Trash2 className="h-4 w-4" /> Borrar proyecto
                  </button>
                </Section>
              </>
            )}
          </div>
        </aside>

        {/* Visor */}
        <div ref={shell} className="relative min-h-0 flex-1 bg-black">
          <div ref={box} className="pano-box absolute inset-0" />
          <div className="pointer-events-none absolute inset-0">
            {!scenes.length && (
              <div className="absolute inset-0 grid place-items-center p-8 text-center text-slate-400">
                <div>
                  <p className="text-lg text-white">Este proyecto aún no tiene fotos 360</p>
                  <p className="mt-1 text-sm">Agrégala con &quot;+ Agregar foto 360&quot; en el panel.</p>
                </div>
              </div>
            )}
            {hint && (
              <div className="absolute left-1/2 top-3 z-10 max-w-[90%] -translate-x-1/2 rounded-full bg-sky-500 px-4 py-2 text-center text-sm font-semibold text-white shadow-lg">
                {hint}
              </div>
            )}
            {scenes.length > 0 && <FullscreenButton target={shell} className="absolute left-3 top-[72px] z-10" />}
            <Legend scenes={scenes} />
            {showCard && selLot && mode === "ver" && (
              <LotCard
                lot={selLot}
                projectTitle={project.title}
                whatsapp={project.whatsapp}
                onClose={() => setShowCard(false)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LotFields({ lot, onChange }: { lot: Lot; onChange: (p: Partial<Lot>) => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Número o nombre">
          <input value={lot.num} onChange={(e) => onChange({ num: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Estado">
          <select value={lot.status} onChange={(e) => onChange({ status: e.target.value as LotStatus })} className={inputCls}>
            {(Object.keys(STATUS) as LotStatus[]).map((k) => (
              <option key={k} value={k}>
                {STATUS[k].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Área (m²)">
          <input inputMode="decimal" value={lot.area ?? ""} onChange={(e) => onChange({ area: toNum(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Precio (sin puntos)">
          <input inputMode="numeric" value={lot.price ?? ""} onChange={(e) => onChange({ price: toNum(e.target.value) })} className={inputCls} />
        </Field>
      </div>
      <Field label="Nota (opcional)">
        <input
          value={lot.note}
          placeholder="Esquinero, vista a la montaña…"
          onChange={(e) => onChange({ note: e.target.value })}
          className={inputCls}
        />
      </Field>
    </>
  );
}

function SaveBadge({ state, msg, onRetry }: { state: SaveState; msg: string; onRetry: () => void }) {
  const map: Record<SaveState, [string, string]> = {
    saved: ["Guardado", "text-emerald-400"],
    dirty: ["Cambios sin guardar…", "text-slate-400"],
    saving: ["Guardando…", "text-sky-300"],
    error: ["Error al guardar", "text-red-400"],
  };
  const [t, c] = map[state];
  return (
    <span className={`ml-2 shrink-0 text-xs ${c}`} title={msg}>
      {state === "saved" && <CircleCheck className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />}
      {t}
      {state === "error" && (
        <>
          {msg ? `: ${msg}` : ""}{" "}
          <button onClick={onRetry} className="underline">
            reintentar
          </button>
        </>
      )}
    </span>
  );
}
