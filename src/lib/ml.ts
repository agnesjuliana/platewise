import { HttpError } from "@/lib/http";

/**
 * Klien layanan ML (integration/app.py, FastAPI). Stateless:
 *   GET  /menu         daftar makanan dan varian
 *   POST /deteksi      foto (multipart, field "foto") -> lauk, kotak, gizi pratinjau
 *   POST /rekomendasi  {piring, akg_harian, varian} -> estimasi gizi dan saran
 */
const BASE = process.env.ML_API_URL ?? "http://localhost:8000";

export type GiziItem = {
  kelas: string; kode_tkpi: string; nama_tkpi: string; jumlah: number; satuan: string;
  berat_g: number; energi_kkal: number; protein_g: number; lemak_g: number; karbohidrat_g: number;
};
export type GiziTotal = { energi_kkal: number; protein_g: number; lemak_g: number; karbohidrat_g: number };

export type DeteksiResponse = {
  piring: Record<string, number>;
  lauk: { kelas: string; jumlah: number; satuan: string; jumlah_kotak: number; confidence_min: number; confidence_max: number }[];
  kotak: { kelas: string; confidence: number; xyxy: [number, number, number, number] }[];
  gizi_pratinjau: { items: GiziItem[]; total: GiziTotal };
  ambang_confidence: number;
  ada_lauk_terdeteksi: boolean;
  gambar_base64: string | null;
};

export type Saran = {
  aksi: string; kelas: string; kode_tkpi?: string; nama_tkpi?: string; jumlah: number; satuan?: string; teks: string;
};
export type RekomendasiResponse = {
  piring: Record<string, number>;
  varian: Record<string, string>;
  estimasi: { items: GiziItem[]; total: GiziTotal };
  rekomendasi: {
    saran: Saran[];
    gizi: Record<string, { target_g: number; awal_g: number; rekomendasi_g: number; selisih_awal_persen: number; selisih_rekomendasi_persen: number }>;
    jumlah_langkah: number;
    maksimal_langkah: number;
    fungsi_tujuan_awal?: number;
    fungsi_tujuan_rekomendasi?: number;
  };
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { ...init, signal: AbortSignal.timeout(60_000) });
  } catch {
    throw new HttpError(503, "Layanan ML tidak bisa dihubungi. Sudah jalankan `docker compose up -d ml`?");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = body?.detail;
    throw new HttpError(res.status === 400 || res.status === 422 ? 400 : 502, typeof detail === "string" ? detail : "Layanan ML menolak permintaan", detail);
  }
  return body as T;
}

export const ml = {
  menu: () => call<unknown>("/menu"),
  deteksi: (foto: Blob, filename: string) => {
    const form = new FormData();
    form.append("foto", foto, filename);
    return call<DeteksiResponse>("/deteksi", { method: "POST", body: form });
  },
  rekomendasi: (body: {
    piring: Record<string, number>;
    akg_harian: { protein: number; lemak: number; karbohidrat: number };
    varian?: Record<string, string>;
  }) =>
    call<RekomendasiResponse>("/rekomendasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
};
