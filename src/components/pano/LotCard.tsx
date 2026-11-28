"use client";
import type { Lot } from "@/lib/types";
import { STATUS } from "@/lib/types";
import { money, num } from "@/lib/mappers";

export function LotCard({
  lot,
  projectTitle,
  whatsapp,
  onClose,
}: {
  lot: Lot;
  projectTitle: string;
  whatsapp: string;
  onClose: () => void;
}) {
  const st = STATUS[lot.status];
  const wa = whatsapp.replace(/\D/g, "");
  const msg = `Hola, me interesa el lote ${lot.num}${projectTitle ? ` de ${projectTitle}` : ""}. ¿Me das más información?`;
  return (
    <div className="pointer-events-auto absolute inset-x-3 bottom-3 z-20 rounded-2xl bg-white p-5 text-slate-900 shadow-2xl sm:inset-x-auto sm:right-4 sm:top-20 sm:bottom-auto sm:w-80">
      <button
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute right-3 top-3 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <span className="inline-block rounded-full px-3 py-0.5 text-xs font-bold text-white" style={{ background: st.color }}>
        {st.label}
      </span>
      <h3 className="mt-2 text-2xl font-bold tracking-tight">Lote {lot.num}</h3>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-slate-500">Área</dt>
        <dd className="font-semibold">{num(lot.area)} m²</dd>
        <dt className="text-slate-500">Precio</dt>
        <dd className="font-semibold">{lot.status === "vendido" ? "Vendido" : money(lot.price)}</dd>
      </dl>
      {lot.note && <p className="mt-3 text-sm text-slate-600">{lot.note}</p>}
      {wa && lot.status !== "vendido" && (
        <a
          href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#25d366] px-4 py-3 text-sm font-bold text-white hover:brightness-95"
        >
          <WhatsIcon /> Me interesa este lote
        </a>
      )}
    </div>
  );
}

export function WhatsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.16c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.93-4.66-4.11-.13-.18-1.11-1.48-1.11-2.82 0-1.34.7-2 .95-2.27.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.61.47.24.55.79 1.89.86 2.03.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.36-.41.48-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.89 1.04.93 1.92 1.22 2.19 1.35.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.34z" />
    </svg>
  );
}
