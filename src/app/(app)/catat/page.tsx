"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import EnergyRing from "@/components/app/EnergyRing";
import NutrientBars, { energiOf } from "@/components/app/NutrientBars";
import { IconArrowLeft, IconCamera, IconMinus, IconPlus, IconSpark, IconTrash, IconUpload } from "@/components/app/Icons";
import { api, postJson } from "@/lib/client-api";
import type { Food, MealType, PlateAnalysis, ScanResult } from "@/lib/types";
import { cap, fmtJumlah, guessMealType, MEAL_TYPES, num, toLocalInput } from "@/lib/ui";

type Row = { kelas: string; jumlah: number; kodeTkpi?: string };
type Step = "foto" | "cek";

const makro = (t: { protein_g: number; lemak_g: number; karbohidrat_g: number; energi_kkal: number }) => ({
  protein: t.protein_g, lemak: t.lemak_g, karbohidrat: t.karbohidrat_g, energi: t.energi_kkal,
});

/** Catat makan: foto → deteksi → koreksi → gizi & saran → simpan. */
export default function CatatPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("foto");
  const [menu, setMenu] = useState<Food[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [analysis, setAnalysis] = useState<PlateAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [mealType, setMealType] = useState<MealType>(guessMealType());
  const [eatenAt, setEatenAt] = useState(toLocalInput());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    api<{ foods: Food[] }>("/api/menu").then((r) => setMenu(r.foods)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);

  const foodOf = useMemo(() => new Map(menu.map((f) => [f.kelas, f])), [menu]);
  const defaultVariant = (kelas: string) => foodOf.get(kelas)?.variants.find((v) => v.isDefault)?.kodeTkpi;

  function pick(f: File | undefined | null) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("File harus berupa foto (JPG, PNG, atau WebP).");
    setError(null);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function runScan() {
    if (!file) return;
    setScanning(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("foto", file);
      const res = await api<ScanResult>("/api/scan", { method: "POST", body: form });
      setScan(res);
      setRows(Object.entries(res.piring).map(([kelas, jumlah]) => ({ kelas, jumlah, kodeTkpi: defaultVariant(kelas) })));
      setStep("cek");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deteksi gagal");
    } finally {
      setScanning(false);
    }
  }

  function startManual() {
    setScan(null);
    setRows([]);
    setStep("cek");
  }

  function reset() {
    setStep("foto");
    setScan(null);
    setRows([]);
    setAnalysis(null);
    setFile(null);
    setPreview(null);
    setError(null);
  }

  // Hitung ulang gizi + saran setiap kali isi piring berubah (debounce)
  useEffect(() => {
    if (step !== "cek") return;
    if (rows.length === 0) { setAnalysis(null); return; }
    const id = ++reqId.current;
    setAnalyzing(true);
    const t = setTimeout(async () => {
      try {
        const a = await postJson<PlateAnalysis>("/api/plate/preview", { items: rows });
        if (id === reqId.current) { setAnalysis(a); setError(null); }
      } catch (e) {
        if (id === reqId.current) setError(e instanceof Error ? e.message : "Gagal menghitung gizi");
      } finally {
        if (id === reqId.current) setAnalyzing(false);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [rows, step]);

  const update = (kelas: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.kelas === kelas ? { ...r, ...patch } : r)));
  const remove = (kelas: string) => setRows((rs) => rs.filter((r) => r.kelas !== kelas));
  const add = (kelas: string) => {
    const f = foodOf.get(kelas);
    if (!f || rows.some((r) => r.kelas === kelas)) return;
    setRows((rs) => [...rs, { kelas, jumlah: f.langkah, kodeTkpi: defaultVariant(kelas) }]);
  };

  const sourceOf = (r: Row) => {
    const detected = scan?.piring[r.kelas];
    if (detected === undefined) return "MANUAL" as const;
    return detected === r.jumlah && (r.kodeTkpi ?? defaultVariant(r.kelas)) === defaultVariant(r.kelas) ? ("TERDETEKSI" as const) : ("DIKOREKSI" as const);
  };

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const { meal } = await postJson<{ meal: { id: string } }>("/api/meals", {
        items: rows.map((r) => ({ ...r, source: sourceOf(r) })),
        mealType,
        eatenAt: new Date(eatenAt).toISOString(),
        photoId: scan?.photoId,
      });
      router.push(`/riwayat/${meal.id}?baru=1`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  }

  const available = menu.filter((f) => !rows.some((r) => r.kelas === f.kelas));

  // ---------- Langkah 1: foto ----------
  if (step === "foto") {
    return (
      <div className="page page-narrow">
        <p className="eyebrow">Catat makan</p>
        <h1 className="page-title">Foto piringmu</h1>
        <p className="page-lead">Ambil foto dari atas supaya semua lauk terlihat. Kamu bisa mengoreksi hasilnya setelah ini.</p>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <label
          className={`dropzone${dragOver ? " over" : ""}${preview ? " has-file" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files[0]); }}
        >
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Pratinjau foto piring" />
          ) : (
            <div className="dz-empty">
              <span className="dz-ico"><IconCamera size={34} /></span>
              <strong>Ambil atau pilih foto</strong>
              <small>Seret foto ke sini, atau ketuk untuk membuka kamera. JPG, PNG, WebP, maks 8 MB.</small>
            </div>
          )}
          {scanning && (
            <div className="dz-scan" aria-live="polite">
              <span className="scanline" />
              <span className="scan-label"><span className="spinner" /> Mengenali lauk…</span>
            </div>
          )}
        </label>

        <div className="meal-type-pick" role="radiogroup" aria-label="Jenis makan">
          {MEAL_TYPES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={mealType === m.id} onClick={() => setMealType(m.id)}>{m.label}</button>
          ))}
        </div>

        <div className="stack-actions">
          <button className="btn btn-primary btn-block btn-lg" type="button" disabled={!file || scanning} onClick={runScan}>
            {scanning ? <><span className="spinner" /> Mendeteksi…</> : <><IconSpark size={20} /> Deteksi lauk</>}
          </button>
          {preview && !scanning && (
            <button className="btn btn-ghost btn-block" type="button" onClick={() => fileRef.current?.click()}><IconUpload size={18} /> Ganti foto</button>
          )}
          <button className="btn btn-link btn-block" type="button" onClick={startManual} disabled={scanning}>Isi manual tanpa foto</button>
        </div>
      </div>
    );
  }

  // ---------- Langkah 2: cek, koreksi, gizi & saran, simpan ----------
  const total = analysis?.estimasi.total;
  const rec = analysis?.piringRekomendasi.total;
  return (
    <div className="page">
      <button className="back-link" type="button" onClick={reset}><IconArrowLeft size={18} /> Foto ulang</button>
      <h1 className="page-title">Cek isi piringmu</h1>
      <p className="page-lead">
        {scan
          ? scan.ada_lauk_terdeteksi
            ? "Ini hasil deteksinya. Betulkan jumlah atau varian kalau ada yang meleset, dan tambahkan yang belum terdeteksi."
            : "Tidak ada lauk yang terdeteksi di foto ini. Tambahkan isi piringmu secara manual di bawah."
          : "Tambahkan isi piringmu satu per satu."}
      </p>

      <div className="catat-grid">
        <div className="catat-left">
          {(scan?.gambar_base64 || preview) && (
            <figure className="scan-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={scan?.gambar_base64 ? `data:image/jpeg;base64,${scan.gambar_base64}` : preview!} alt="Foto piring dengan kotak deteksi" />
              {scan && <figcaption>{scan.lauk.length} lauk terdeteksi</figcaption>}
            </figure>
          )}

          <section className="card plate-editor">
            <p className="card-title">Isi piring</p>
            {rows.length === 0 && <p className="card-note">Piring masih kosong.</p>}
            <ul>
              {rows.map((r) => {
                const f = foodOf.get(r.kelas);
                const step_ = f?.langkah ?? 1;
                const max = f?.batasAtas ?? 10;
                const src = sourceOf(r);
                return (
                  <li key={r.kelas} className="pe-row">
                    <div className="pe-main">
                      <p className="pe-name">
                        {cap(r.kelas)}
                        <span className={`pe-tag tag-${src.toLowerCase()}`}>
                          {src === "TERDETEKSI" ? "Terdeteksi" : src === "DIKOREKSI" ? "Dikoreksi" : "Manual"}
                        </span>
                      </p>
                      {f && f.variants.length > 1 ? (
                        <select value={r.kodeTkpi ?? ""} onChange={(e) => update(r.kelas, { kodeTkpi: e.target.value })} aria-label={`Varian ${r.kelas}`}>
                          {f.variants.map((v) => <option key={v.kodeTkpi} value={v.kodeTkpi}>{v.namaTkpi}</option>)}
                        </select>
                      ) : (
                        <p className="pe-variant">{f?.variants[0]?.namaTkpi}</p>
                      )}
                    </div>
                    <div className="stepper">
                      <button type="button" aria-label="Kurangi" disabled={r.jumlah <= step_} onClick={() => update(r.kelas, { jumlah: Math.round((r.jumlah - step_) * 10) / 10 })}><IconMinus size={16} /></button>
                      <output>{fmtJumlah(r.jumlah)} {f?.satuan}</output>
                      <button type="button" aria-label="Tambah" disabled={r.jumlah + step_ > max} onClick={() => update(r.kelas, { jumlah: Math.round((r.jumlah + step_) * 10) / 10 })}><IconPlus size={16} /></button>
                    </div>
                    <button className="icon-btn" type="button" aria-label={`Hapus ${r.kelas}`} onClick={() => remove(r.kelas)}><IconTrash size={18} /></button>
                  </li>
                );
              })}
            </ul>
            {available.length > 0 && (
              <div className="pe-add">
                <select value="" onChange={(e) => add(e.target.value)} aria-label="Tambah makanan">
                  <option value="" disabled>＋ Tambah makanan…</option>
                  <optgroup label="Lauk & makanan">
                    {available.filter((f) => f.bisaDideteksi).map((f) => <option key={f.kelas} value={f.kelas}>{cap(f.kelas)}</option>)}
                  </optgroup>
                  <optgroup label="Sayur & pelengkap (manual)">
                    {available.filter((f) => !f.bisaDideteksi).map((f) => <option key={f.kelas} value={f.kelas}>{cap(f.kelas)}</option>)}
                  </optgroup>
                </select>
              </div>
            )}
          </section>
        </div>

        <aside className="catat-right">
          <section className={`card analysis${analyzing ? " is-loading" : ""}`} aria-busy={analyzing}>
            <div className="analysis-head">
              <p className="card-title">Gizi piring ini</p>
              {analyzing && <span className="spinner" aria-label="Menghitung" />}
            </div>
            {!analysis && !analyzing && <p className="card-note">Tambahkan makanan untuk melihat gizinya.</p>}
            {analysis && total && (
              <>
                <EnergyRing kcal={total.energi_kkal} target={energiOf(analysis.target)} />
                <NutrientBars value={makro(total)} target={analysis.target} />
                <p className="card-note">Target sekali makan = ⅓ AKG harianmu. Estimasi dari TKPI.</p>
              </>
            )}
          </section>

          {analysis && (
            <section className="card reco">
              <p className="card-title"><IconSpark size={18} /> Rekomendasi</p>
              {analysis.rekomendasi.saran.length === 0 ? (
                <p className="card-note">Piringmu sudah paling dekat dengan target. Tidak ada saran perubahan.</p>
              ) : (
                <>
                  <ol className="reco-steps">
                    {analysis.rekomendasi.saran.map((s, i) => (
                      <li key={i} className={s.aksi === "kurangi" ? "minus" : "plus"}>
                        <span aria-hidden="true">{s.aksi === "kurangi" ? <IconMinus size={14} /> : <IconPlus size={14} />}</span>
                        {cap(s.teks)}
                      </li>
                    ))}
                  </ol>
                  {rec && total && (
                    <div className="reco-compare">
                      <div><small>Piringmu</small><strong>{num(total.energi_kkal)}</strong><small>kkal</small></div>
                      <span aria-hidden="true">→</span>
                      <div><small>Versi rekomendasi</small><strong>{num(rec.energi_kkal)}</strong><small>kkal</small></div>
                    </div>
                  )}
                  {rec && total && <NutrientBars value={makro(rec)} target={analysis.target} compare={makro(total)} compareLabel="Piringmu" />}
                  <p className="card-note">Saran disimpan terpisah sebagai referensi. Yang tercatat di riwayat tetap piringmu.</p>
                </>
              )}
            </section>
          )}

          <section className="card save-card">
            <p className="card-title">Simpan ke riwayat</p>
            <div className="meal-type-pick" role="radiogroup" aria-label="Jenis makan">
              {MEAL_TYPES.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={mealType === m.id} onClick={() => setMealType(m.id)}>{m.label}</button>
              ))}
            </div>
            <label className="field">
              <span>Waktu makan</span>
              <input type="datetime-local" value={eatenAt} onChange={(e) => setEatenAt(e.target.value)} max={toLocalInput()} />
            </label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-block btn-lg" type="button" disabled={saving || rows.length === 0 || analyzing || !analysis} onClick={save}>
              {saving ? <><span className="spinner" /> Menyimpan…</> : "Simpan piring"}
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
