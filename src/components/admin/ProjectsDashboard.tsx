"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { slugify } from "@/lib/mappers";
import { publicImageUrl } from "@/lib/supabase/config";
import { STATUS, type LotStatus, type ProjectRow } from "@/lib/types";
import { AdminHeader } from "./AdminHeader";

interface Row extends ProjectRow {
  cover: string;
  counts: Record<LotStatus, number>;
}

export function ProjectsDashboard() {
  const sb = getBrowserSupabase();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: projects, error } = await sb.from("projects").select("*").order("created_at", { ascending: false });
    if (error) {
      setError(error.message);
      setRows([]);
      return;
    }
    const ids = (projects ?? []).map((p) => p.id);
    const [{ data: scenes }, { data: lots }] = ids.length
      ? await Promise.all([
          sb.from("scenes").select("project_id,image_path,sort").in("project_id", ids),
          sb.from("lots").select("project_id,status").in("project_id", ids),
        ])
      : [{ data: [] }, { data: [] }];
    setRows(
      (projects as ProjectRow[]).map((p) => {
        const first = (scenes ?? []).filter((s) => s.project_id === p.id).sort((a, b) => a.sort - b.sort)[0];
        const counts = { disponible: 0, reservado: 0, vendido: 0 } as Record<LotStatus, number>;
        (lots ?? []).filter((l) => l.project_id === p.id).forEach((l) => (counts[l.status as LotStatus] += 1));
        return { ...p, cover: first ? publicImageUrl(first.image_path) : "", counts };
      }),
    );
  }, [sb]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError("");
    let slug = slugify(title) || "proyecto";
    const { data: exists } = await sb.from("projects").select("id").eq("slug", slug).maybeSingle();
    if (exists) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await sb.from("projects").insert({ title: title.trim(), slug }).select("id").single();
    setBusy(false);
    if (error) return setError(error.message);
    router.push(`/admin/proyectos/${data.id}`);
  }

  return (
    <>
      <AdminHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Proyectos</h1>
            <p className="mt-1 text-sm text-slate-400">Cada proyecto es un tour 360 con sus lotes y su propio enlace.</p>
          </div>
          <button onClick={() => setCreating(true)} className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400">
            <Plus className="mr-1 inline h-4 w-4 align-[-3px]" /> Nuevo proyecto
          </button>
        </div>

        {creating && (
          <form onSubmit={create} className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nombre del proyecto, ej: Lotes La Colina"
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white outline-none focus:border-sky-500"
            />
            <button disabled={busy} className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? "Creando…" : "Crear"}
            </button>
            <button type="button" onClick={() => setCreating(false)} className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5">
              Cancelar
            </button>
          </form>
        )}

        {error && <p className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

        {rows === null ? (
          <p className="mt-10 text-slate-400">Cargando…</p>
        ) : rows.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-white/10 p-12 text-center text-slate-400">
            Aún no tienes proyectos. Crea el primero con <b className="text-white">+ Nuevo proyecto</b>.
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function ProjectCard({ p }: { p: Row }) {
  const total = p.counts.disponible + p.counts.reservado + p.counts.vendido;
  const pct = (k: LotStatus) => (total ? (p.counts[k] / total) * 100 : 0);
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60 transition hover:border-sky-500/40">
      <Link href={`/admin/proyectos/${p.id}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-800">
        {p.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.cover}
            alt=""
            className="h-full w-full scale-150 object-cover object-[50%_70%] transition duration-500 group-hover:scale-[1.6]"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-slate-500">Sin foto 360</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/10 to-transparent" />
        <span
          className={`absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${
            p.published ? "bg-emerald-500/90 text-white" : "bg-slate-950/70 text-slate-200 ring-1 ring-white/15"
          }`}
        >
          <i className={`h-1.5 w-1.5 rounded-full ${p.published ? "bg-white" : "bg-slate-400"}`} />
          {p.published ? "Publicado" : "Borrador"}
        </span>
        <div className="absolute inset-x-4 bottom-3">
          <h3 className="truncate text-lg font-semibold text-white drop-shadow">{p.title}</h3>
          <p className="truncate font-mono text-[11px] text-slate-300/90">/tour/{p.slug}</p>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Lotes</span>
          <span className="text-sm font-semibold text-white">{total}</span>
        </div>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/10">
          {(Object.keys(STATUS) as LotStatus[]).map((k) => (
            <div key={k} style={{ width: `${pct(k)}%`, background: STATUS[k].color }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(Object.keys(STATUS) as LotStatus[]).map((k) => (
            <div key={k} className="rounded-lg bg-white/[0.04] px-2 py-2 text-center">
              <div className="text-lg font-bold leading-none" style={{ color: STATUS[k].color }}>
                {p.counts[k]}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">{STATUS[k].label}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4">
          <Link
            href={`/admin/proyectos/${p.id}`}
            className="flex-1 rounded-lg bg-sky-500 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-sky-400"
          >
            Editar
          </Link>
          {p.published ? (
            <a
              href={`/tour/${p.slug}`}
              target="_blank"
              className="flex-1 rounded-lg bg-white/5 px-3 py-2 text-center text-sm font-medium text-white hover:bg-white/10"
            >
              Ver tour <ExternalLink className="ml-1 inline h-3.5 w-3.5 align-[-2px]" />
            </a>
          ) : (
            <span className="flex-1 text-center text-xs text-slate-500">Publícalo en Ajustes</span>
          )}
        </div>
      </div>
    </div>
  );
}
