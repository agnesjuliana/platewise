"use client";

import { useState } from "react";
import { analyze, getFood, SAMPLE_MENUS, STATUS_LABEL, type PlateItem } from "@/lib/nutrition";
import { fmt } from "@/lib/format";
import { IconMinus, IconPlus } from "@/components/app/Icons";

/*
 * Demo saran (dummy data). Sama seperti di aplikasi: saran tidak dicentang satu per satu.
 * Semua saran digabung jadi satu "versi rekomendasi" yang bisa dibandingkan dengan piring aslinya,
 * dan isi piring ikut berubah saat tombolnya diganti.
 */
const MENU = SAMPLE_MENUS[1].items; // Ayam goreng komplit: nasi 2, ayam 1, tempe 2, sambal 1
const SARAN: { text: string; change: PlateItem }[] = [
  { text: "Tempe goreng cukup 1 potong", change: { id: "tempe-goreng", portion: 1 } },
  { text: "Sambal ½ sdm saja", change: { id: "sambal", portion: 0.5 } },
  { text: "Tambah 1 mangkuk sayur bening", change: { id: "sayur-bening", portion: 1 } },
];
const RECO_ITEMS: PlateItem[] = (() => {
  const map = new Map(MENU.map((i) => [i.id, i.portion]));
  for (const s of SARAN) map.set(s.change.id, s.change.portion);
  return [...map].map(([id, portion]) => ({ id, portion }));
})();
const BASE = analyze(MENU);
const RECO = analyze(RECO_ITEMS);
const WORDS = { low: "Di bawah", ok: "Pas dengan", high: "Lebih dari" } as const;
const qty = (n: number) => (n === 0.5 ? "½" : fmt(n));

export default function AdviceDemo() {
  const [view, setView] = useState<"asli" | "reko">("asli");
  const result = view === "reko" ? RECO : BASE;
  const st = result.status.kkal;

  return (
    <div className="advice">
      <p className="card-title">Saran untuk piring ini</p>
      <ol className="advice-list">
        {SARAN.map((s) => {
          const before = MENU.find((i) => i.id === s.change.id)?.portion ?? 0;
          const plus = s.change.portion > before;
          return (
            <li key={s.text} className={plus ? "plus" : "minus"}>
              <span aria-hidden="true">{plus ? <IconPlus size={14} /> : <IconMinus size={14} />}</span> {s.text}
            </li>
          );
        })}
      </ol>

      <div className="seg" role="radiogroup" aria-label="Bandingkan piring">
        <button type="button" role="radio" aria-checked={view === "asli"} onClick={() => setView("asli")}>Piringmu</button>
        <button type="button" role="radio" aria-checked={view === "reko"} onClick={() => setView("reko")}>Versi rekomendasi</button>
      </div>

      <ul className="advice-plate" aria-live="polite">
        {RECO_ITEMS.map(({ id, portion }) => {
          const f = getFood(id)!;
          const before = MENU.find((i) => i.id === id)?.portion ?? 0;
          const now = view === "reko" ? portion : before;
          const changed = view === "reko" && before !== portion;
          if (view === "asli" && before === 0) return null;
          return (
            <li key={id} className={changed ? "changed" : undefined}>
              <span>{f.name}</span>
              <span className="ap-qty">
                {changed && before > 0 && <s>{qty(before)}</s>}
                {changed && before > 0 && " → "}
                {qty(now)} {f.unit}
                {changed && before === 0 && <em> baru</em>}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="advice-total">
        <span>
          <span key={result.total.kkal} className="bump" style={{ display: "inline-block" }}>
            {fmt(Math.round(result.total.kkal))}
          </span>{" "}
          kkal
        </span>
        <span className={`advice-target st st-${st}`}>
          {STATUS_LABEL[st].split(" ")[0]} {WORDS[st]} target {result.target.kkal}
        </span>
      </div>
    </div>
  );
}
