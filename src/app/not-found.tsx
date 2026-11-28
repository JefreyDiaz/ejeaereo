"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Cualquier dirección que no existe lleva a la página principal. */
export default function NotFound() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">Redirigiendo…</div>;
}
