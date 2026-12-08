"use client";

import { useEffect, useState } from "react";

const PALETS = [
  { id: "daun", title: "Daun Hijau" },
  { id: "trendy", title: "Trendy" },
  { id: "earthy", title: "Earthy" },
] as const;
type PaletId = (typeof PALETS)[number]["id"];
const KEY = "platewise-palet";

/** Pengganti palet untuk membandingkan warna. Boleh dihapus saat rilis. */
export default function PaletSwitch() {
  const [palet, setPalet] = useState<PaletId>("daun");

  useEffect(() => {
    const saved = localStorage.getItem(KEY) as PaletId | null;
    if (saved && PALETS.some((p) => p.id === saved)) setPalet(saved);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.palet = palet;
    localStorage.setItem(KEY, palet);
  }, [palet]);

  return (
    <div className="palet-switch" role="radiogroup" aria-label="Pilih palet warna">
      <span>Palet</span>
      {PALETS.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          aria-checked={palet === p.id}
          data-set-palet={p.id}
          title={p.title}
          onClick={() => setPalet(p.id)}
        >
          <i />
        </button>
      ))}
    </div>
  );
}
