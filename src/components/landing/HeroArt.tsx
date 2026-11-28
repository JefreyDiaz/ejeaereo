/** Ilustración de la portada: vista aérea con lotes marcados. */
export function HeroArt() {
  const lots = [
    { d: "M60 250 L170 215 L205 300 L90 340 Z", c: "#22c55e", n: "1", x: 132, y: 278 },
    { d: "M170 215 L280 182 L318 266 L205 300 Z", c: "#ef4444", n: "2", x: 244, y: 241 },
    { d: "M280 182 L390 150 L430 232 L318 266 Z", c: "#22c55e", n: "3", x: 355, y: 208 },
    { d: "M90 340 L205 300 L240 385 L122 428 Z", c: "#f59e0b", n: "4", x: 165, y: 364 },
    { d: "M205 300 L318 266 L352 350 L240 385 Z", c: "#22c55e", n: "5", x: 279, y: 326 },
    { d: "M318 266 L430 232 L466 316 L352 350 Z", c: "#ef4444", n: "6", x: 392, y: 291 },
  ];
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2rem] bg-sky-500/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-sky-950 via-slate-900 to-emerald-950 shadow-2xl">
        <svg viewBox="0 0 520 460" className="block h-auto w-full">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0c4a6e" />
              <stop offset="1" stopColor="#7dd3fc" stopOpacity=".55" />
            </linearGradient>
            <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3f6b2f" />
              <stop offset="1" stopColor="#1f3d1a" />
            </linearGradient>
          </defs>
          <rect width="520" height="140" fill="url(#sky)" />
          <path d="M0 132 Q70 98 140 120 T280 108 T420 116 T520 104 V160 H0Z" fill="#334155" opacity=".75" />
          <path d="M0 140 Q260 118 520 140 V460 H0Z" fill="url(#land)" />
          <path d="M20 225 Q260 140 500 150" stroke="#c8a977" strokeWidth="14" fill="none" opacity=".75" />
          <path d="M40 460 Q120 330 60 250" stroke="#c8a977" strokeWidth="12" fill="none" opacity=".6" />
          {lots.map((l) => (
            <g key={l.n}>
              <path d={l.d} fill={l.c} fillOpacity=".28" stroke={l.c} strokeWidth="2.5" strokeLinejoin="round" />
              <circle cx={l.x} cy={l.y} r="14" fill={l.c} stroke="#fff" strokeWidth="2.5" />
              <text x={l.x} y={l.y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{l.n}</text>
            </g>
          ))}
        </svg>
        <div className="absolute right-4 top-4 w-44 rounded-xl bg-white p-3 text-slate-900 shadow-xl">
          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">Disponible</span>
          <p className="mt-1.5 text-base font-bold">Lote 3</p>
          <p className="text-[11px] text-slate-500">250 m² · $ 45.000.000</p>
        </div>
        <div className="absolute bottom-3 left-3 flex gap-3 rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-[10px] text-white">
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" />Disponible</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-500" />Reservado</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-red-500" />Vendido</span>
        </div>
      </div>
    </div>
  );
}
