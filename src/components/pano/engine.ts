/* Motor del visor 360: Pannellum + capa SVG con lotes, números y enlaces.
   Es el mismo funcionamiento del "Quemador 360", escrito en TypeScript. */
import type { Coord, Lot, Scene } from "@/lib/types";
import { STATUS } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Viewer = any;

export type Mode = "ver" | "dibujar" | "enlace" | "etiqueta";

export type Hit =
  | { type: "lot"; id: string; pts: [number, number][] }
  | { type: "mark"; id: string; x: number; y: number; r: number }
  | { type: "link"; id: string; target: string; x: number; y: number; r: number };

export interface EngineEvents {
  /** Toque corto sobre la foto (no se llama mientras se dibuja). */
  onTap?: (hit: Hit | null, coords: Coord | null) => void;
  /** Cambió la cantidad de puntos del lote que se está dibujando. */
  onDraft?: (count: number) => void;
  onSceneChange?: (id: string) => void;
}

const R = Math.PI / 180;

function vec(q: Coord) {
  return [Math.cos(q[0] * R) * Math.cos(q[1] * R), Math.cos(q[0] * R) * Math.sin(q[1] * R), Math.sin(q[0] * R)];
}

/** Interpola sobre la esfera, así las líneas rectas del terreno se ven rectas. */
function densify(poly: Coord[], closed: boolean): Coord[] {
  const out: Coord[] = [];
  const n = poly.length;
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = vec(poly[i]);
    const b = vec(poly[(i + 1) % n]);
    for (let k = 0; k < 14; k++) {
      const t = k / 14;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      const r = Math.hypot(x, y, z) || 1;
      out.push([Math.asin(z / r) / R, Math.atan2(y, x) / R]);
    }
  }
  if (!closed && n) out.push(poly[n - 1]);
  return out;
}

export function lotCenter(l: Lot): Coord {
  if (l.label) return l.label;
  let x = 0, y = 0, z = 0;
  for (const q of l.poly) {
    const v = vec(q);
    x += v[0]; y += v[1]; z += v[2];
  }
  const r = Math.hypot(x, y, z) || 1;
  return [Math.asin(z / r) / R, Math.atan2(y, x) / R];
}

function pathOf(pts: ([number, number] | null)[], closed: boolean) {
  let d = "";
  let pen = false;
  for (const p of pts) {
    if (!p) { pen = false; continue; }
    d += (pen ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1);
    pen = true;
  }
  return d + (closed ? "Z" : "");
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function inPoly(x: number, y: number, pts: [number, number][]) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins;
  }
  return ins;
}

let libPromise: Promise<void> | null = null;
function loadPannellum() {
  if (typeof window !== "undefined" && (window as any).pannellum) return Promise.resolve();
  if (!libPromise) libPromise = import("pannellum/build/pannellum.js").then(() => undefined);
  return libPromise;
}

export class PanoEngine {
  private root: HTMLElement;
  private pano: HTMLDivElement;
  private ov: SVGSVGElement;
  private viewer: Viewer = null;
  private raf = 0;
  private sig = "";
  private buildToken = 0;
  private down: { x: number; y: number; t: number } | null = null;
  private hits: Hit[] = [];
  private destroyed = false;
  private resizeObs: ResizeObserver | null = null;
  private portrait = false;

  scenes: Scene[] = [];
  cur: string | null = null;
  mode: Mode = "ver";
  draft: Coord[] = [];
  /** Lote que se está redibujando (se oculta mientras tanto). */
  hiddenLot: string | null = null;
  /** Lotes resaltados (seleccionado / ficha abierta). */
  highlight = new Set<string>();
  events: EngineEvents;

  constructor(root: HTMLElement, events: EngineEvents = {}) {
    this.root = root;
    this.events = events;
    this.pano = document.createElement("div");
    this.pano.style.cssText = "position:absolute;inset:0";
    this.ov = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this.ov.setAttribute("class", "pano-overlay");
    root.appendChild(this.pano);
    root.appendChild(this.ov);
    this.pano.addEventListener("pointerdown", this.onDown, true);
    this.pano.addEventListener("pointerup", this.onUp, true);
    this.raf = requestAnimationFrame(this.frame);
    this.portrait = this.isPortrait();
    this.resizeObs = new ResizeObserver(() => this.onResize());
    this.resizeObs.observe(root);
  }

  /* ---------- Ajuste para pantallas verticales (celular) ----------
     El zoom guardado (hfov) es el ancho de visión en grados. En un celular vertical
     ese mismo ancho estira mucho la imagen hacia arriba y abajo y hace que gire muy
     rápido, así que lo convertimos para que la altura de visión quede cómoda. */
  private isPortrait() {
    const W = this.root.clientWidth, H = this.root.clientHeight;
    return W > 0 && H > W * 1.05;
  }
  private fitHfov(base: number) {
    const W = this.root.clientWidth, H = this.root.clientHeight;
    if (!W || !H || H <= W) return base;
    const v = Math.min(base, 85) * R;
    return Math.max(35, (2 * Math.atan(Math.tan(v / 2) * (W / H))) / R);
  }
  /** Inverso de fitHfov: guarda la vista en el formato de escritorio. */
  private baseHfov(h: number) {
    const W = this.root.clientWidth, H = this.root.clientHeight;
    if (!W || !H || H <= W) return h;
    return Math.min(120, (2 * Math.atan(Math.tan((h * R) / 2) * (H / W))) / R);
  }
  private onResize() {
    const p = this.isPortrait();
    if (p === this.portrait || !this.viewer) return;
    this.portrait = p;
    const s = this.scene(this.cur);
    if (s) this.viewer.setHfov(this.fitHfov(s.view.hfov), false);
  }

  destroy() {
    this.destroyed = true;
    this.resizeObs?.disconnect();
    cancelAnimationFrame(this.raf);
    this.pano.removeEventListener("pointerdown", this.onDown, true);
    this.pano.removeEventListener("pointerup", this.onUp, true);
    try { this.viewer?.destroy(); } catch {}
    this.viewer = null;
    this.pano.remove();
    this.ov.remove();
  }

  /** Actualiza los datos. Solo recarga el visor si cambian las fotos. */
  setScenes(scenes: Scene[], preferred?: string | null) {
    this.scenes = scenes;
    const sig = scenes.map((s) => `${s.id}|${s.imageUrl}|${s.haov}|${s.vaov}`).join(";");
    if (sig !== this.sig) {
      this.sig = sig;
      void this.build(preferred ?? this.cur);
    } else if (preferred && preferred !== this.cur) {
      this.goScene(preferred);
    }
  }

  private scene(id: string | null) {
    return this.scenes.find((s) => s.id === id);
  }

  private async build(first: string | null) {
    const token = ++this.buildToken;
    await loadPannellum();
    if (this.destroyed || token !== this.buildToken) return;
    try { this.viewer?.destroy(); } catch {}
    this.viewer = null;
    this.pano.innerHTML = "";
    if (!this.scenes.length) { this.cur = null; return; }
    const start = this.scene(first) ? first! : this.scenes[0].id;
    const scenes: Record<string, unknown> = {};
    for (const s of this.scenes) {
      scenes[s.id] = {
        type: "equirectangular",
        panorama: s.imageUrl,
        haov: s.haov,
        vaov: s.vaov,
        vOffset: 0,
        pitch: s.view.pitch,
        yaw: s.view.yaw,
        hfov: this.fitHfov(s.view.hfov),
        minHfov: 30,
        maxHfov: 120,
        autoLoad: true,
        showFullscreenCtrl: false,
      };
    }
    const pannellum = (window as any).pannellum;
    this.viewer = pannellum.viewer(this.pano, {
      default: { firstScene: start, sceneFadeDuration: 700, autoLoad: true, crossOrigin: "anonymous", friction: 0.2 },
      scenes,
    });
    this.viewer.on("scenechange", (id: string) => {
      this.cur = id;
      this.events.onSceneChange?.(id);
    });
    this.cur = start;
    this.portrait = this.isPortrait();
    this.events.onSceneChange?.(start);
  }

  goScene(id: string) {
    if (this.viewer && id !== this.cur && this.scene(id)) this.viewer.loadScene(id);
  }

  lookAt(c: Coord) {
    this.viewer?.lookAt(c[0], c[1], this.viewer.getHfov(), 700);
  }

  getView() {
    if (!this.viewer) return null;
    return {
      pitch: +this.viewer.getPitch().toFixed(2),
      yaw: +this.viewer.getYaw().toFixed(2),
      hfov: +this.baseHfov(this.viewer.getHfov()).toFixed(1),
    };
  }

  setMode(m: Mode) {
    this.mode = m;
    if (m !== "dibujar") {
      this.draft = [];
      this.hiddenLot = null;
      this.events.onDraft?.(0);
    }
  }

  undoPoint() {
    this.draft.pop();
    this.events.onDraft?.(this.draft.length);
  }

  /* ---------- Proyección de pitch/yaw a pantalla (misma fórmula de Pannellum) ---------- */
  private proj(p: number, y: number): [number, number] | null {
    const W = this.pano.clientWidth, H = this.pano.clientHeight;
    const v = this.viewer;
    const cp = v.getPitch() * R, cy = v.getYaw() * R, t = Math.tan((v.getHfov() * R) / 2);
    const sp = Math.sin(p * R), pc = Math.cos(p * R), yc = Math.cos(cy - y * R), ys = Math.sin(cy - y * R);
    const z = sp * Math.sin(cp) + pc * yc * Math.cos(cp);
    if (z < 0.03) return null;
    return [W / 2 - ((W / t) * ys * pc) / z / 2, H / 2 - ((W / t) * (sp * Math.cos(cp) - pc * yc * Math.sin(cp))) / z / 2];
  }

  private frame = () => {
    this.raf = requestAnimationFrame(this.frame);
    const s = this.scene(this.cur);
    const v = this.viewer;
    if (!v || !s || !v.isLoaded()) {
      if (this.ov.innerHTML) this.ov.innerHTML = "";
      this.hits = [];
      return;
    }
    const W = this.pano.clientWidth, H = this.pano.clientHeight;
    this.ov.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let h = "";
    const hs: Hit[] = [];

    for (const l of s.lots) {
      if (l.poly.length < 3 || l.id === this.hiddenLot) continue;
      const c = STATUS[l.status]?.color ?? STATUS.disponible.color;
      const on = this.highlight.has(l.id);
      const pts = densify(l.poly, true).map((q) => this.proj(q[0], q[1]));
      const full = pts.every(Boolean);
      h += `<path d="${pathOf(pts, full)}" fill="${full ? c : "none"}" fill-opacity="${on ? 0.45 : 0.26}" stroke="${on ? "#fff" : c}" stroke-width="${on ? 3 : 2}" stroke-linejoin="round"/>`;
      if (full) hs.push({ type: "lot", id: l.id, pts: pts as [number, number][] });
    }
    for (const l of s.lots) {
      if (l.poly.length < 3 || l.id === this.hiddenLot) continue;
      const cc = lotCenter(l);
      const m = this.proj(cc[0], cc[1]);
      if (!m) continue;
      const c = STATUS[l.status]?.color ?? STATUS.disponible.color;
      const label = String(l.num);
      const r = Math.max(13, 5 + label.length * 4.5);
      h += `<circle cx="${m[0]}" cy="${m[1]}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2.5"/>`;
      h += `<text x="${m[0]}" y="${m[1] + 4.5}" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width="2">${esc(label)}</text>`;
      hs.unshift({ type: "mark", id: l.id, x: m[0], y: m[1], r: r + 6 });
    }
    for (const k of s.links) {
      const m = this.proj(k.pitch, k.yaw);
      const d = this.scene(k.target);
      if (!m || !d) continue;
      const w = 16 + d.name.length * 7.2;
      h += `<circle cx="${m[0]}" cy="${m[1]}" r="17" fill="rgba(15,17,21,.8)" stroke="#fff" stroke-width="2.5"/>`;
      h += `<path d="M${m[0] - 6},${m[1] + 3}L${m[0]},${m[1] - 5}L${m[0] + 6},${m[1] + 3}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      h += `<rect x="${m[0] - w / 2}" y="${m[1] + 22}" width="${w}" height="22" rx="11" fill="rgba(15,17,21,.8)"/>`;
      h += `<text x="${m[0]}" y="${m[1] + 37}" text-anchor="middle" fill="#fff" style="font-weight:600;font-size:12px">${esc(d.name)}</text>`;
      hs.unshift({ type: "link", id: k.id, target: k.target, x: m[0], y: m[1], r: 24 });
    }
    if (this.mode === "dibujar" && this.draft.length) {
      const dp = densify(this.draft, false).map((q) => this.proj(q[0], q[1]));
      h += `<path d="${pathOf(dp, false)}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 5"/>`;
      this.draft.forEach((q, i) => {
        const p = this.proj(q[0], q[1]);
        if (p) h += `<circle cx="${p[0]}" cy="${p[1]}" r="${i ? 5 : 7}" fill="${i ? "#38bdf8" : "#fff"}" stroke="#fff" stroke-width="2"/>`;
      });
    }
    this.ov.innerHTML = h;
    this.hits = hs;
  };

  private hitTest(x: number, y: number): Hit | null {
    for (const h of this.hits) {
      if (h.type === "lot") { if (inPoly(x, y, h.pts)) return h; }
      else if (Math.hypot(x - h.x, y - h.y) <= h.r) return h;
    }
    return null;
  }

  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY, t: Date.now() };
  };

  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d || !this.viewer) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || Date.now() - d.t > 700) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest?.(".pnlm-controls-container, .pnlm-control")) return;
    let coords: Coord | null = null;
    try {
      const c = this.viewer.mouseEventToCoords(e);
      coords = [+c[0].toFixed(3), +c[1].toFixed(3)];
    } catch {}
    if (this.mode === "dibujar") {
      if (coords) {
        this.draft.push(coords);
        this.events.onDraft?.(this.draft.length);
      }
      return;
    }
    const rc = this.pano.getBoundingClientRect();
    this.events.onTap?.(this.hitTest(e.clientX - rc.left, e.clientY - rc.top), coords);
  };
}
