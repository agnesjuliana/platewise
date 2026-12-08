"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import DayChart, { kcalTarget } from "@/components/app/DayChart";
import NutrientBars from "@/components/app/NutrientBars";
import RiwayatList from "@/components/app/RiwayatList";
import { api } from "@/lib/client-api";
import type { Dashboard } from "@/lib/types";
import { num, STATUS_TEXT, statusOf } from "@/lib/ui";

type Mode = "harian" | "mingguan";
const MODES: { id: Mode; label: string; days: number }[] = [
  { id: "harian", label: "Harian · 7 hari", days: 7 },
  { id: "mingguan", label: "Mingguan · 8 minggu", days: 56 },
];

type Bucket = Dashboard["perHari"][number];

/** Gabungkan data harian jadi per minggu (7 hari, minggu terakhir berakhir hari ini), rata-rata berbobot jumlah piring. */
function toWeeks(perHari: Bucket[]): Bucket[] {
  const out: Bucket[] = [];
  for (let i = 0; i < perHari.length; i += 7) {
    const chunk = perHari.slice(i, i + 7);
    const n = chunk.reduce((s, d) => s + d.jumlahPiring, 0);
    const sum = (k: "energiKkal" | "proteinG" | "lemakG" | "karbohidratG") =>
      Math.round((chunk.reduce((s, d) => s + (d.rataRataPerMakan ? d.rataRataPerMakan[k] * d.jumlahPiring : 0), 0) / n) * 10) / 10;
    out.push({
      tanggal: chunk[0].tanggal,
      jumlahPiring: n,
      rataRataPerMakan: n ? { energiKkal: sum("energiKkal"), proteinG: sum("proteinG"), lemakG: sum("lemakG"), karbohidratG: sum("karbohidratG") } : null,
    });
  }
  return out;
}

const short = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const weekEnd = (iso: string) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + 6); return d.toLocaleDateString("sv-SE"); };

export default function DashboardPage() {
  const [mode, setMode] = useState<Mode>("harian");
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const days = MODES.find((m) => m.id === mode)!.days;

  useEffect(() => {
    setData(null);
    api<Dashboard>(`/api/dashboard?days=${days}`).then(setData).catch((e) => setError(e.message));
  }, [days]);

  const weekly = mode === "mingguan";
  const series = data ? (weekly ? { ...data, perHari: toWeeks(data.perHari) } : data) : null;
  const unit = weekly ? "minggu" : "hari";

  const t = data?.targetPerMakan;
  const avg = data?.rataRataPerMakan;
  const target = t ? { protein: t.proteinG, lemak: t.lemakG, karbohidrat: t.karbohidratG } : null;
  const active = series?.perHari.filter((d) => d.jumlahPiring > 0) ?? [];
  const okCount = target
    ? active.filter((d) => {
        const a = d.rataRataPerMakan!;
        return statusOf(a.proteinG, target.protein) === "ok" && statusOf(a.lemakG, target.lemak) === "ok" && statusOf(a.karbohidratG, target.karbohidrat) === "ok";
      }).length
    : 0;
  const kcalT = kcalTarget(t ?? null);
  // Hari/minggu paling pas: rata-rata kkal per makan paling dekat dengan target sekali makan
  const best = kcalT
    ? active.reduce<Bucket | null>((b, d) => {
        const gap = Math.abs(d.rataRataPerMakan!.energiKkal - kcalT);
        return !b || gap < Math.abs(b.rataRataPerMakan!.energiKkal - kcalT) ? d : b;
      }, null)
    : null;
  const bestName = best
    ? weekly
      ? `${short(best.tanggal)}–${short(weekEnd(best.tanggal))}`
      : new Date(`${best.tanggal}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long" })
    : null;
  const kcalStatus = avg ? statusOf(avg.energiKkal, kcalT) : "ok";
  const total = series?.perHari.length ?? 0;

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Pola makan</h1>
        <div className="seg" role="radiogroup" aria-label="Tampilan grafik">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>
          ))}
        </div>
      </div>

      {error && <p className="auth-error" role="alert">{error}</p>}
      {!data && !error && <p className="card-note">Memuat…</p>}

      {data && series && (
        <>
          <div className="stat-tiles">
            <div className="card stat"><strong>{data.jumlahPiring}</strong><small>piring tercatat</small></div>
            <div className="card stat"><strong>{active.length}<span>/{total}</span></strong><small>{unit} dengan catatan</small></div>
            <div className="card stat"><strong className="stat-word">{bestName ?? "–"}</strong><small>{best ? `${unit} paling pas · ${num(best.rataRataPerMakan!.energiKkal)} kkal` : `${unit} paling pas dengan target`}</small></div>
            <div className="card stat">
              <strong>{avg ? num(avg.energiKkal) : "–"}</strong>
              <small>kkal rata-rata per makan{avg && kcalT ? <> · <em className={`st st-${kcalStatus}`}>{STATUS_TEXT[kcalStatus]}</em></> : null}</small>
            </div>
            <div className="card stat"><strong>{okCount}</strong><small>{unit} makronya pas semua</small></div>
          </div>

          <div className="home-grid">
            <section className="card chart-card">
              <p className="card-title">Rata-rata kkal per makan, per {unit}</p>
              <DayChart
                data={series}
                best={best?.tanggal}
                showAll={weekly}
                labelOf={weekly ? (d, i) => (i === total - 1 ? "Minggu ini" : short(d)) : undefined}
                titleOf={weekly ? (d) => `${short(d)}–${short(weekEnd(d))}` : undefined}
              />
              <p className="card-note">Garis putus = target sekali makan ({num(kcalT)} kkal dari ⅓ AKG). {weekly ? "Minggu" : "Hari"} tanpa catatan ditandai titik, ★ = paling pas.</p>
            </section>

            <section className="card">
              <p className="card-title">Makro rata-rata per makan</p>
              {avg && target ? (
                <>
                  <NutrientBars value={{ protein: avg.proteinG, lemak: avg.lemakG, karbohidrat: avg.karbohidratG, energi: avg.energiKkal }} target={target} />
                  <p className="card-note">Dihitung dari {data.jumlahPiring} piring dalam {weekly ? "8 minggu" : "7 hari"} terakhir.</p>
                </>
              ) : (
                <div className="empty">
                  <p>Belum ada data di rentang ini.</p>
                  <Link href="/catat" className="btn btn-primary">Catat makan</Link>
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <RiwayatList days={days} />
    </div>
  );
}
