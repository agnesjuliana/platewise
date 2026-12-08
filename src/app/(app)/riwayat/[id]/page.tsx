"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowLeft, IconMinus, IconPlus, IconSpark, IconTrash } from "@/components/app/Icons";
import EnergyRing from "@/components/app/EnergyRing";
import NutrientBars, { energiOf } from "@/components/app/NutrientBars";
import { api } from "@/lib/client-api";
import type { DbItem, Meal } from "@/lib/types";
import { cap, fmtDate, fmtJumlah, fmtTime, mealTypeLabel, num } from "@/lib/ui";

const SOURCE_TEXT = { TERDETEKSI: "Terdeteksi", DIKOREKSI: "Dikoreksi", MANUAL: "Manual" } as const;

function ItemList({ items, showSource }: { items: DbItem[]; showSource?: boolean }) {
  return (
    <ul className="item-list">
      {items.map((i) => (
        <li key={i.id}>
          <div>
            <p className="pe-name">
              {cap(i.kelas)}
              {showSource && i.source && <span className={`pe-tag tag-${i.source.toLowerCase()}`}>{SOURCE_TEXT[i.source]}</span>}
            </p>
            <p className="pe-variant">{i.namaTkpi}{i.beratG ? ` · ±${num(i.beratG)} g` : ""}</p>
          </div>
          <span className="il-qty">{fmtJumlah(i.jumlah)} {i.satuan}</span>
          <span className="il-kcal">{num(i.energiKkal)} <small>kkal</small></span>
        </li>
      ))}
    </ul>
  );
}

export default function MealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setFresh(new URLSearchParams(window.location.search).has("baru"));
    api<{ meal: Meal }>(`/api/meals/${id}`).then((r) => setMeal(r.meal)).catch((e) => setError(e.message));
  }, [id]);

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/meals/${id}`, { method: "DELETE" });
      router.replace("/dashboard#riwayat");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menghapus");
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (error && !meal) {
    return (
      <div className="page page-narrow">
        <Link className="back-link" href="/dashboard#riwayat"><IconArrowLeft size={18} /> Pola makan</Link>
        <p className="auth-error" role="alert">{error}</p>
      </div>
    );
  }
  if (!meal) return <div className="page"><p className="card-note">Memuat…</p></div>;

  const rec = meal.recommendation;
  const target = rec ? { protein: rec.akgProtein / 3, lemak: rec.akgLemak / 3, karbohidrat: rec.akgKarbohidrat / 3 } : null;
  const value = { protein: meal.totalProteinG, lemak: meal.totalLemakG, karbohidrat: meal.totalKarbohidratG, energi: meal.totalEnergiKkal };

  return (
    <div className="page">
      <Link className="back-link" href="/dashboard#riwayat"><IconArrowLeft size={18} /> Pola makan</Link>
      {fresh && <p className="success-note" role="status">✓ Piring tersimpan ke riwayat.</p>}

      <div className="detail-head">
        <div>
          <p className="page-kicker">{mealTypeLabel(meal.mealType)} · {fmtDate(meal.eatenAt)} · {fmtTime(meal.eatenAt)}</p>
          <h1 className="page-title">{num(meal.totalEnergiKkal)} <span className="unit">kkal</span></h1>
        </div>
      </div>

      <div className="catat-grid">
        <div className="catat-left">
          <figure className="scan-figure">
            {meal.photoPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/meals/${meal.id}/photo`} alt="Foto piring" />
            ) : (
              <svg className="plate-fallback" viewBox="0 0 320 320" aria-hidden="true"><use href="#plate-art" /></svg>
            )}
          </figure>
          <section className="card">
            <p className="card-title">Isi piring</p>
            <ItemList items={meal.items} showSource />
          </section>
        </div>

        <aside className="catat-right">
          {target && (
            <section className="card">
              <p className="card-title">Gizi vs target sekali makan</p>
              <EnergyRing kcal={meal.totalEnergiKkal} target={energiOf(target)} />
              <NutrientBars value={value} target={target} />
              <p className="card-note">Target = ⅓ AKG harianmu saat piring ini dicatat.</p>
            </section>
          )}

          {rec && target && (
            <section className="card reco">
              <p className="card-title"><IconSpark size={18} /> Rekomendasi</p>
              {rec.steps.length === 0 ? (
                <p className="card-note">Piring ini sudah paling dekat dengan target. Tidak ada saran perubahan.</p>
              ) : (
                <>
                  <ol className="reco-steps">
                    {rec.steps.map((s) => (
                      <li key={s.id} className={s.aksi === "kurangi" ? "minus" : "plus"}>
                        <span aria-hidden="true">{s.aksi === "kurangi" ? <IconMinus size={14} /> : <IconPlus size={14} />}</span>
                        {cap(s.teks)}
                      </li>
                    ))}
                  </ol>
                  <div className="reco-compare">
                    <div><small>Piringmu</small><strong>{num(meal.totalEnergiKkal)}</strong><small>kkal</small></div>
                    <span aria-hidden="true">→</span>
                    <div><small>Versi rekomendasi</small><strong>{num(rec.totalEnergiKkal)}</strong><small>kkal</small></div>
                  </div>
                  <p className="sub-title">Gizi versi rekomendasi</p>
                  <NutrientBars
                    value={{ protein: rec.totalProteinG, lemak: rec.totalLemakG, karbohidrat: rec.totalKarbohidratG, energi: rec.totalEnergiKkal }}
                    target={target}
                    compare={value}
                    compareLabel="Piringmu"
                  />
                  <details className="reco-items">
                    <summary>Isi piring versi rekomendasi</summary>
                    <ItemList items={rec.items} />
                  </details>
                </>
              )}
            </section>
          )}

          <section className="card danger-zone">
            {!confirming ? (
              <button className="btn btn-ghost btn-block danger-ghost" type="button" onClick={() => setConfirming(true)}>
                <IconTrash size={18} /> Hapus piring ini
              </button>
            ) : (
              <div className="confirm" role="alertdialog" aria-label="Konfirmasi hapus">
                <p>Hapus piring ini dari riwayat? Foto dan rekomendasinya ikut terhapus dan tidak bisa dikembalikan.</p>
                <div className="confirm-actions">
                  <button className="btn btn-ghost" type="button" onClick={() => setConfirming(false)} disabled={deleting}>Batal</button>
                  <button className="btn btn-danger" type="button" onClick={remove} disabled={deleting}>
                    {deleting ? <><span className="spinner" /> Menghapus…</> : "Ya, hapus"}
                  </button>
                </div>
              </div>
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}
