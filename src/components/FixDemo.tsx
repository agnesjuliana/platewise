"use client";

import { useState } from "react";
import { getFood } from "@/lib/nutrition";
import { fmt } from "@/lib/format";

const VARIANTS = ["tahu-goreng", "tempe-goreng"] as const;
const PORTIONS = [0.5, 1, 1.5, 2, 3];

/** Koreksi varian dan porsi satu lauk. */
export default function FixDemo() {
  const [variant, setVariant] = useState<(typeof VARIANTS)[number]>("tempe-goreng");
  const [idx, setIdx] = useState(1);
  const food = getFood(variant)!;
  const p = PORTIONS[idx];

  return (
    <div className="fix">
      <div className="fix-head">
        <span className="fix-label">Lauk</span>
        <div className="seg" role="radiogroup" aria-label="Varian lauk">
          {VARIANTS.map((v) => (
            <button key={v} type="button" role="radio" aria-checked={variant === v} onClick={() => setVariant(v)}>
              {getFood(v)!.name}
            </button>
          ))}
        </div>
      </div>
      <div className="fix-head">
        <span className="fix-label">Porsi</span>
        <div className="stepper">
          <button type="button" aria-label="Kurangi porsi" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>−</button>
          <output aria-live="polite">{fmt(p, p % 1 ? 1 : 0)} {food.unit}</output>
          <button type="button" aria-label="Tambah porsi" disabled={idx === PORTIONS.length - 1} onClick={() => setIdx(idx + 1)}>+</button>
        </div>
      </div>
      <div className="fix-result">
        <div key={`k-${variant}-${idx}`} className="bump">
          <strong>{fmt(Math.round(food.kkal * p))}</strong>
          <small>kkal</small>
        </div>
        <div key={`p-${variant}-${idx}`} className="bump">
          <strong>{fmt(food.protein * p, 1)}</strong>
          <small>g protein</small>
        </div>
      </div>
      <p className="card-note">Angka contoh per potong, bukan nilai resmi TKPI.</p>
    </div>
  );
}
