"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DayChart from "@/components/app/DayChart";
import { IconCamera } from "@/components/app/Icons";
import MealCard from "@/components/app/MealCard";
import NutrientBars from "@/components/app/NutrientBars";
import { api } from "@/lib/client-api";
import type { Dashboard, Me, MealListItem } from "@/lib/types";
import { num } from "@/lib/ui";

function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

export default function BerandaPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [meals, setMeals] = useState<MealListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api<{ user: Me }>("/api/me"),
      api<Dashboard>("/api/dashboard?days=7"),
      api<{ meals: MealListItem[] }>("/api/meals?limit=3"),
    ])
      .then(([m, d, l]) => { setMe(m.user); setDash(d); setMeals(l.meals); })
      .catch((e) => setError(e.message));
  }, []);

  const today = dash?.perHari.at(-1);
  const t = dash?.targetPerMakan;

  return (
    <div className="page">
      <p className="page-kicker">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1 className="page-title">{greeting()}{me ? `, ${me.name.split(" ")[0]}` : ""}!</h1>

      {error && <p className="auth-error" role="alert">{error}</p>}

      <Link href="/catat" className="cta-card">
        <span className="cta-ico"><IconCamera size={30} /></span>
        <span>
          <strong>Catat makan</strong>
          <small>Foto piringmu, PlateWise kenali lauknya dan hitung gizinya.</small>
        </span>
        <span className="cta-go" aria-hidden="true">→</span>
      </Link>

      <div className="home-grid">
        <section className="card">
          <p className="card-title">Hari ini</p>
          {!dash ? (
            <p className="card-note">Memuat…</p>
          ) : today && today.jumlahPiring && today.rataRataPerMakan && t ? (
            <>
              <div className="stat-row">
                <div className="stat"><strong>{today.jumlahPiring}</strong><small>piring tercatat</small></div>
                <div className="stat"><strong>{num(today.rataRataPerMakan.energiKkal)}</strong><small>kkal rata-rata per makan</small></div>
              </div>
              <p className="sub-title">Rata-rata per makan vs target</p>
              <NutrientBars
                value={{ protein: today.rataRataPerMakan.proteinG, lemak: today.rataRataPerMakan.lemakG, karbohidrat: today.rataRataPerMakan.karbohidratG, energi: today.rataRataPerMakan.energiKkal }}
                target={{ protein: t.proteinG, lemak: t.lemakG, karbohidrat: t.karbohidratG }}
              />
            </>
          ) : (
            <div className="empty">
              <svg viewBox="0 0 320 320" aria-hidden="true"><use href="#plate-art" /></svg>
              <p>Belum ada piring yang dicatat hari ini.</p>
            </div>
          )}
        </section>

        <section className="card chart-card">
          <div className="card-head">
            <p className="card-title">7 hari terakhir</p>
            <Link href="/dashboard" className="text-link">Lihat pola makan</Link>
          </div>
          {dash ? <DayChart data={dash} compact /> : <p className="card-note">Memuat…</p>}
          {dash && <p className="card-note">{dash.jumlahPiring} piring dalam 7 hari. Batang = rata-rata kkal per makan.</p>}
        </section>
      </div>

      <section className="section-block">
        <div className="card-head">
          <h2 className="section-title">Terakhir dicatat</h2>
          {meals && meals.length > 0 && <Link href="/dashboard#riwayat" className="text-link">Semua riwayat</Link>}
        </div>
        {!meals ? (
          <p className="card-note">Memuat…</p>
        ) : meals.length === 0 ? (
          <p className="card-note">Riwayatmu masih kosong. Mulai dari piring berikutnya, ya.</p>
        ) : (
          <div className="meal-list">{meals.map((m) => <MealCard key={m.id} meal={m} />)}</div>
        )}
      </section>
    </div>
  );
}
