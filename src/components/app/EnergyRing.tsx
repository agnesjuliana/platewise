import { num, statusOf } from "@/lib/ui";

const C = 2 * Math.PI * 92;

/** Cincin energi di sekeliling piring: terisi sesuai kkal dibanding target sekali makan. */
export default function EnergyRing({ kcal, target, size = 132 }: { kcal: number; target: number; size?: number }) {
  const ratio = target ? kcal / target : 0;
  const s = statusOf(kcal, target);
  const text = s === "high" ? "↑ Melebihi target" : s === "ok" ? "✓ Pas dengan target" : ratio > 0.7 ? "↓ Sedikit di bawah target" : "↓ Jauh di bawah target";
  return (
    <div className="ering">
      <div className="ering-plate" style={{ width: size, height: size }}>
        <svg className="ering-ring" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="92" className="ering-track" />
          <circle cx="100" cy="100" r="92" className={`ering-fill ${s}`}
            style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(ratio, 1)) }} />
        </svg>
        <svg className="ering-art" viewBox="0 0 320 320" aria-hidden="true"><use href="#plate-art" /></svg>
      </div>
      <div>
        <p className="ering-kcal"><strong>{num(kcal)}</strong> / {num(target)} kkal</p>
        <p className={`st st-${s}`}>{text}</p>
      </div>
    </div>
  );
}
