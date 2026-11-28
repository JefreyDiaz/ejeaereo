"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function AdminHeader({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  async function logout() {
    await getBrowserSupabase().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4">
        <Link href="/admin" className="text-xs font-bold uppercase tracking-[0.25em] text-white">
          Eje Aéreo <span className="text-sky-400">admin</span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
        <Link href="/" target="_blank" className="hidden text-sm text-slate-400 hover:text-white sm:block">
          Ver sitio
        </Link>
        <button onClick={logout} className="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          Salir
        </button>
      </div>
    </header>
  );
}
