import "server-only";
import { getPublicSupabase } from "./supabase/public";
import { publicImageUrl } from "./supabase/config";
import { toProject, toScenes } from "./mappers";
import type { LotRow, Project, ProjectRow, Scene, SceneRow } from "./types";

export interface TourCard {
  project: Project;
  cover: string;
  available: number;
  total: number;
}

/** Tours publicados para la landing. */
export async function getPublishedTours(): Promise<TourCard[]> {
  const sb = getPublicSupabase();
  if (!sb) return [];
  const { data: projects, error } = await sb
    .from("projects")
    .select("*")
    .eq("published", true)
    .order("created_at", { ascending: false });
  if (error || !projects?.length) return [];
  const ids = projects.map((p) => p.id);
  const [{ data: scenes }, { data: lots }] = await Promise.all([
    sb.from("scenes").select("id,project_id,image_path,sort").in("project_id", ids),
    sb.from("lots").select("project_id,status").in("project_id", ids),
  ]);
  return (projects as ProjectRow[]).map((p) => {
    const first = (scenes ?? []).filter((s) => s.project_id === p.id).sort((a, b) => a.sort - b.sort)[0];
    const pl = (lots ?? []).filter((l) => l.project_id === p.id);
    return {
      project: toProject(p),
      cover: first ? publicImageUrl(first.image_path) : "",
      available: pl.filter((l) => l.status === "disponible").length,
      total: pl.length,
    };
  });
}

/** Un tour publicado por su enlace. */
export async function getPublishedTour(slug: string): Promise<{ project: Project; scenes: Scene[] } | null> {
  const sb = getPublicSupabase();
  if (!sb) return null;
  const { data: p } = await sb.from("projects").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (!p) return null;
  const [{ data: scenes }, { data: lots }] = await Promise.all([
    sb.from("scenes").select("*").eq("project_id", p.id),
    sb.from("lots").select("*").eq("project_id", p.id),
  ]);
  const sc = toScenes((scenes ?? []) as SceneRow[], (lots ?? []) as LotRow[]);
  if (!sc.length) return null;
  return { project: toProject(p as ProjectRow), scenes: sc };
}
