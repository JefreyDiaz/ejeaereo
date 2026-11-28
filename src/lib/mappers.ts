import { publicImageUrl } from "./supabase/config";
import type { Lot, LotRow, Project, ProjectRow, Scene, SceneRow } from "./types";

export function toProject(r: ProjectRow): Project {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description ?? "",
    whatsapp: r.whatsapp ?? "",
    published: r.published,
  };
}

export function toLot(r: LotRow): Lot {
  return {
    id: r.id,
    sceneId: r.scene_id,
    num: r.num,
    status: r.status,
    area: r.area === null ? null : Number(r.area),
    price: r.price === null ? null : Number(r.price),
    note: r.note ?? "",
    poly: r.poly ?? [],
    label: r.label ?? null,
  };
}

export function toScenes(scenes: SceneRow[], lots: LotRow[]): Scene[] {
  return [...scenes]
    .sort((a, b) => a.sort - b.sort)
    .map((s) => ({
      id: s.id,
      name: s.name,
      imagePath: s.image_path,
      imageUrl: publicImageUrl(s.image_path),
      haov: Number(s.haov),
      vaov: Number(s.vaov),
      view: { pitch: Number(s.view_pitch), yaw: Number(s.view_yaw), hfov: Number(s.view_hfov) },
      links: s.links ?? [],
      lots: lots.filter((l) => l.scene_id === s.id).map(toLot),
    }));
}

export function sceneToRow(s: Scene, projectId: string, sort: number): SceneRow {
  return {
    id: s.id,
    project_id: projectId,
    name: s.name,
    image_path: s.imagePath,
    haov: s.haov,
    vaov: s.vaov,
    view_pitch: s.view.pitch,
    view_yaw: s.view.yaw,
    view_hfov: s.view.hfov,
    links: s.links,
    sort,
  };
}

export function lotToRow(l: Lot, projectId: string): LotRow {
  return {
    id: l.id,
    project_id: projectId,
    scene_id: l.sceneId,
    num: l.num,
    status: l.status,
    area: l.area,
    price: l.price,
    note: l.note,
    poly: l.poly,
    label: l.label,
  };
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function money(v: number | null) {
  if (v === null || isNaN(v)) return "—";
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(v);
}
export function num(v: number | null) {
  if (v === null || isNaN(v)) return "—";
  return new Intl.NumberFormat("es-CO").format(v);
}
