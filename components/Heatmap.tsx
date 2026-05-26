"use client";

import type { MarkovModel } from "@/lib/types";
import { topTransitions } from "@/lib/markov";

interface Props {
  model: MarkovModel;
}

export default function Heatmap({ model }: Props) {
  const data = topTransitions(model, 10);
  if (data.length === 0) return <p className="text-slate-500 text-sm">no transitions yet — train on a corpus first.</p>;
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={i} className="space-y-1">
          <div className="text-xs font-mono text-teal-300">
            {d.prefix.join(" ")}
            <span className="text-slate-500"> → </span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {d.rows.map((r) => {
              const pct = r.pct;
              return (
                <div
                  key={r.token}
                  className="rounded text-[10px] font-mono px-1 py-1 text-center truncate"
                  style={{ background: `rgba(20,184,166,${0.18 + pct * 0.7})`, color: pct > 0.4 ? "#020617" : "#cbd5e1" }}
                  title={`${r.token} · ${(pct * 100).toFixed(0)}% (${r.count})`}
                >
                  {r.token}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
