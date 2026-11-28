export type LotStatus = "disponible" | "reservado" | "vendido";
export type Coord = [number, number]; // [pitch, yaw] en grados

export interface Lot {
  id: string;
  sceneId: string;
  num: string;
  status: LotStatus;
  area: number | null;
  price: number | null;
  note: string;
  poly: Coord[];
  label: Coord | null;
}

export interface SceneLink {
  id: string;
  pitch: number;
  yaw: number;
  target: string;
}

export interface Scene {
  id: string;
  name: string;
  imagePath: string;
  imageUrl: string;
  haov: number;
  vaov: number;
  view: { pitch: number; yaw: number; hfov: number };
  links: SceneLink[];
  lots: Lot[];
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  whatsapp: string;
  published: boolean;
}

export const STATUS: Record<LotStatus, { label: string; color: string }> = {
  disponible: { label: "Disponible", color: "#22c55e" },
  reservado: { label: "Reservado", color: "#f59e0b" },
  vendido: { label: "Vendido", color: "#ef4444" },
};

/* ---- Filas de la base de datos ---- */
export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  whatsapp: string | null;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}
export interface SceneRow {
  id: string;
  project_id: string;
  name: string;
  image_path: string;
  haov: number;
  vaov: number;
  view_pitch: number;
  view_yaw: number;
  view_hfov: number;
  links: SceneLink[] | null;
  sort: number;
}
export interface LotRow {
  id: string;
  project_id: string;
  scene_id: string;
  num: string;
  status: LotStatus;
  area: number | null;
  price: number | null;
  note: string | null;
  poly: Coord[];
  label: Coord | null;
}
