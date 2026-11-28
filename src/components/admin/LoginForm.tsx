"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const sb = getBrowserSupabase();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      setBusy(false);
      setError("Correo o contraseña incorrectos.");
      return;
    }
    const { data: admin } = await sb.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (!admin) {
      await sb.auth.signOut();
      setBusy(false);
      setError("Este usuario no es administrador. Agrégalo a la tabla admins en Supabase.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <label className="block text-sm">
        <span className="text-slate-400">Correo</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-white outline-none focus:border-sky-500"
        />
      </label>
      <label className="block text-sm">
        <span className="text-slate-400">Contraseña</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-white outline-none focus:border-sky-500"
        />
      </label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        disabled={busy}
        className="w-full rounded-lg bg-sky-500 py-2.5 font-semibold text-white hover:bg-sky-400 disabled:opacity-60"
      >
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
