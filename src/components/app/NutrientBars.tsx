import { num, STATUS_TEXT, statusOf } from "@/lib/ui";
import type { Makro } from "@/lib/types";

const ROWS: { key: keyof Makro; label: string; unit: string }[] = [
  { key: "energi", label: "Energi", unit: "kkal" },
  { key: "protein", label: "Protein", unit: "g" },
  { key: "lemak", label: "Lemak", unit: "g" },
  { key: "karbohidrat", label: "Karbo", unit: "g" },
];

/** Target energi dari target makro (4/9/4 kkal per gram). */
export const energiOf = (m: Makro) => m.energi ?? m.protein * 4 + m.lemak * 9 + m.karbohidrat * 4;

/**
 * Batang energi + makronutrien vs target sekali makan (⅓ AKG). Garis tegak = target.
 * Status ditulis teks + ikon (✓ ↓ ↑), tidak hanya warna.
 */
export default function NutrientBars({ value, target, compare, compareLabel }: {
  value: Makro; target: Makro; compare?: Makro; compareLabel?: string;
}) {
  return (
    <ul className="nbars">
      {ROWS.map(({ key, label, unit }) => {
        const pick = (m: Makro) => (key === "energi" ? energiOf(m) : m[key]!);
        if (key === "energi" && value.energi === undefined) return null;
        const v = pick(value);
        const t = pick(target);
        const c = compare ? pick(compare) : undefined;
        const s = statusOf(v, t);
        const scale = Math.max(t * 1.6, v, c ?? 0) || 1;
        return (
          <li key={key} className={key === "energi" ? "nbar-energi" : undefined}>
            <div className="nbar-head">
              <span className="nbar-label">{label}</span>
              <span className="nbar-val">{num(v, key === "energi" ? 0 : 1)} <small>/ {num(t, key === "energi" ? 0 : 1)} {unit}</small></span>
              <em className={`st st-${s}`}>{STATUS_TEXT[s]}</em>
            </div>
            <div className="nbar">
              <i className={`nbar-fill ${s}`} style={{ width: `${(v / scale) * 100}%` }} />
              {c !== undefined && <i className="nbar-compare" style={{ width: `${(c / scale) * 100}%` }} title={compareLabel} />}
              <b className="nbar-target" style={{ left: `${(t / scale) * 100}%` }} aria-hidden="true" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
