"use client";

import { useState } from "react";
import { FOODS, analyze, SAMPLE_MENUS, type FoodId } from "@/lib/nutrition";
import { fmt } from "@/lib/format";

const MANUAL = FOODS.filter((f) => !f.detectable);
const BASE = analyze(SAMPLE_MENUS[0].items).total.kkal;

/** Tambah sayur yang tidak terdeteksi dari foto. */
export default function ManualDemo() {
  const [picked, setPicked] = useState<Set<FoodId>>(new Set(["sayur-bening"]));
  const total = BASE + MANUAL.filter((f) => picked.has(f.id)).reduce((s, f) => s + f.kkal, 0);

  const toggle = (id: FoodId) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="manual">
      <p className="card-title">Tambah manual</p>
      <div className="toggle-list">
        {MANUAL.map((f) => (
          <button key={f.id} type="button" aria-pressed={picked.has(f.id)} onClick={() => toggle(f.id)}>
            {f.name}
            <small>1 {f.unit} · {f.kkal} kkal</small>
          </button>
        ))}
      </div>
      <div className="manual-total">
        Total piring <strong key={total} className="bump">{fmt(total)}</strong> kkal
      </div>
    </div>
  );
}
