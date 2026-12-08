"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import MealCard from "@/components/app/MealCard";
import { api } from "@/lib/client-api";
import type { MealListItem } from "@/lib/types";
import { fmtDate, num } from "@/lib/ui";

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("sv-SE");

/** Daftar piring dikelompokkan per hari, untuk `days` hari terakhir. */
export default function RiwayatList({ days }: { days: number }) {
  const [meals, setMeals] = useState<MealListItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (after?: string) => {
    setLoading(true);
    setError(null);
    const from = new Date();
    from.setDate(from.getDate() - (days - 1));
    const p = new URLSearchParams({ limit: "20", from: from.toLocaleDateString("sv-SE") });
    if (after) p.set("cursor", after);
    try {
      const res = await api<{ meals: MealListItem[]; nextCursor: string | null }>(`/api/meals?${p}`);
      setMeals((prev) => (after && prev ? [...prev, ...res.meals] : res.meals));
      setCursor(res.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat riwayat");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { setMeals(null); load(); }, [load]);

  const groups: { key: string; items: MealListItem[] }[] = [];
  for (const m of meals ?? []) {
    const k = dayKey(m.eatenAt);
    const g = groups.at(-1);
    if (g?.key === k) g.items.push(m);
    else groups.push({ key: k, items: [m] });
  }
  const todayKey = dayKey(new Date().toISOString());
  const yest = new Date(); yest.setDate(yest.getDate() - 1);

  return (
    <section className="section-block" id="riwayat">
      <h2 className="section-title">Riwayat makan</h2>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {!meals && !error && <p className="card-note">Memuat…</p>}
      {meals && meals.length === 0 && (
        <div className="empty card">
          <svg viewBox="0 0 320 320" aria-hidden="true"><use href="#plate-art" /></svg>
          <p>Belum ada piring di rentang ini.</p>
          <Link href="/catat" className="btn btn-primary">Catat makan</Link>
        </div>
      )}
      {groups.map((g) => {
        const total = g.items.reduce((s, m) => s + m.totalEnergiKkal, 0);
        const label = g.key === todayKey ? "Hari ini" : g.key === dayKey(yest.toISOString()) ? "Kemarin" : fmtDate(`${g.key}T00:00:00`);
        return (
          <div key={g.key} className="day-group">
            <h3 className="day-head"><span>{label}</span><small>{g.items.length} piring · {num(total)} kkal</small></h3>
            <div className="meal-list">{g.items.map((m) => <MealCard key={m.id} meal={m} />)}</div>
          </div>
        );
      })}
      {cursor && (
        <button className="btn btn-ghost btn-block" type="button" disabled={loading} onClick={() => load(cursor)}>
          {loading ? <><span className="spinner" /> Memuat…</> : "Muat lebih banyak"}
        </button>
      )}
    </section>
  );
}
