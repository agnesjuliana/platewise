"use client";

import { useEffect, useRef, useState } from "react";
import { analyze, SAMPLE_MENUS, STATUS_LABEL } from "@/lib/nutrition";
import { fmt } from "@/lib/format";

const ANALYSES = SAMPLE_MENUS.map((m) => analyze(m.items));

const C = 2 * Math.PI * 92;
const MACROS = [
  { key: "protein", label: "Protein" },
  { key: "karbo", label: "Karbo" },
  { key: "lemak", label: "Lemak" },
] as const;

/** Cincin kalori per contoh menu, dihitung dari dummy data. */
export default function PlateRing() {
  const [menu, setMenu] = useState(0);
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(0);

  // Mulai saat bagian ini terlihat
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setVisible(true), io.disconnect()), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const data = visible ? ANALYSES[menu] : null;

  // Animasi angka kkal
  useEffect(() => {
    if (!data) return;
    const from = shownRef.current;
    const to = Math.round(data.total.kkal);
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  const ratio = data ? data.total.kkal / data.target.kkal : 0;
  const st = data?.status.kkal;
  const statusText =
    st === "high" ? "↑ Melebihi target sekali makan" : st === "ok" ? "✓ Pas dengan target" : ratio > 0.7 ? "↓ Sedikit di bawah target" : "↓ Jauh di bawah target";

  return (
    <>
      <div className="menu-pick" role="radiogroup" aria-label="Contoh menu">
        {SAMPLE_MENUS.map((m, i) => (
          <button key={m.id} type="button" role="radio" aria-checked={menu === i} onClick={() => setMenu(i)}>
            {m.name}
          </button>
        ))}
      </div>

      <div className="ring-stage" ref={stageRef}>
        <div className="ring-plate">
          <svg className="ring" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="92" className="ring-track" />
            <circle
              cx="100" cy="100" r="92"
              className={`ring-fill${st === "high" ? " over" : ""}`}
              style={{ strokeDasharray: C, strokeDashoffset: C * (1 - Math.min(ratio, 1)) }}
            />
          </svg>
          <svg className="ring-art" viewBox="0 0 320 320" aria-hidden="true" style={{ transform: `rotate(${menu * 120}deg)` }}>
            <use href="#plate-art" />
          </svg>
        </div>
        <div className="ring-info" aria-live="polite">
          <p className="ring-kcal">
            <strong>{fmt(shown)}</strong> / {data?.target.kkal ?? 750} kkal
          </p>
          {data && <p className="ring-status">{statusText}</p>}
          {data && (
            <ul className="macro-list">
              {MACROS.map(({ key, label }) => {
                const v = data.total[key];
                const s = data.status[key];
                return (
                  <li key={key}>
                    <span>{label}</span>
                    <div className={`bar${s === "high" ? " over" : ""}`}>
                      <i style={{ width: `${Math.min(100, (v / data.target[key]) * 100)}%` }} />
                    </div>
                    <em>{fmt(Math.round(v))} g · {STATUS_LABEL[s]}</em>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
