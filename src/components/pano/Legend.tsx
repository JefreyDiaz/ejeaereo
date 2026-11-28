import type { Scene } from "@/lib/types";
import { STATUS, type LotStatus } from "@/lib/types";

export function Legend({ scenes }: { scenes: Scene[] }) {
  const all = scenes.flatMap((s) => s.lots);
  if (!all.length) return null;
  const count = (k: LotStatus) => all.filter((l) => l.status === k).length;
  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex flex-wrap gap-3 rounded-xl bg-slate-950/75 px-3 py-2 text-xs text-white backdrop-blur">
      {(Object.keys(STATUS) as LotStatus[]).map((k) => (
        <span key={k} className="flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: STATUS[k].color }} />
          {STATUS[k].label} ({count(k)})
        </span>
      ))}
    </div>
  );
}
