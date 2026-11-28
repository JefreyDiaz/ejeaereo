import { LoginForm } from "@/components/admin/LoginForm";
import { supabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <p className="text-center text-xs font-bold uppercase tracking-[0.3em] text-sky-400">Eje Aéreo</p>
        <h1 className="mt-2 text-center text-2xl font-bold text-white">Panel de administración</h1>
        {supabaseConfigured ? (
          <LoginForm />
        ) : (
          <div className="mt-8 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Falta configurar Supabase. Llena <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code> y reinicia <code>npm run dev</code>.
          </div>
        )}
      </div>
    </div>
  );
}
