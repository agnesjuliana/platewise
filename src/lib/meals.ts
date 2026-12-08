import { db } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { ml, type GiziItem, type GiziTotal, type RekomendasiResponse } from "@/lib/ml";
import type { ItemSource, MealType } from "@/generated/prisma/enums";

export const mealInclude = {
  items: { orderBy: { id: "asc" } },
  recommendation: { include: { steps: { orderBy: { urutan: "asc" } }, items: { orderBy: { id: "asc" } } } },
} as const;

export async function getOwnedMeal(id: string, userId: string) {
  const meal = await db.meal.findUnique({ where: { id }, include: mealInclude });
  if (!meal || meal.userId !== userId) throw new HttpError(404, "Piring tidak ditemukan");
  return meal;
}

export type PlateInput = { kelas: string; jumlah: number; kodeTkpi?: string; source?: ItemSource };

export type PlateAnalysis = {
  akgHarian: { protein: number; lemak: number; karbohidrat: number };
  target: { protein: number; lemak: number; karbohidrat: number };
  estimasi: { items: GiziItem[]; total: GiziTotal };
  rekomendasi: RekomendasiResponse["rekomendasi"];
  /** Piring versi rekomendasi = piring final + langkah saran, dengan estimasi gizinya. */
  piringRekomendasi: { items: GiziItem[]; total: GiziTotal };
};

const ZERO: GiziTotal = { energi_kkal: 0, protein_g: 0, lemak_g: 0, karbohidrat_g: 0 };
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Hitung estimasi gizi + rekomendasi untuk piring final, memakai AKG dari profil pengguna. */
export async function analyzePlate(userId: string, plate: PlateInput[]): Promise<PlateAnalysis> {
  const profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) throw new HttpError(409, "Lengkapi profil dulu supaya AKG bisa dihitung");
  const akg = { protein: profile.akgProtein, lemak: profile.akgLemak, karbohidrat: profile.akgKarbohidrat };

  const defaults = new Map(
    (await db.foodVariant.findMany({ where: { isDefault: true }, include: { food: true } })).map((v) => [v.food.kelas, v.kodeTkpi])
  );

  const piring: Record<string, number> = {};
  const varian: Record<string, string> = {};
  for (const p of plate) {
    piring[p.kelas] = p.jumlah;
    if (p.kodeTkpi && p.kodeTkpi !== defaults.get(p.kelas)) varian[p.kelas] = p.kodeTkpi;
  }

  const hasil = await ml.rekomendasi({ piring, akg_harian: akg, varian });

  // Terapkan langkah saran ke piring untuk mendapatkan piring versi rekomendasi
  const recPiring: Record<string, number> = { ...piring };
  const recVarian: Record<string, string> = { ...varian };
  for (const s of hasil.rekomendasi.saran) {
    const isNew = !(s.kelas in recPiring);
    recPiring[s.kelas] = r1((recPiring[s.kelas] ?? 0) + (s.aksi === "kurangi" ? -s.jumlah : s.jumlah));
    if (isNew && s.kode_tkpi && s.kode_tkpi !== defaults.get(s.kelas)) recVarian[s.kelas] = s.kode_tkpi;
  }
  for (const k of Object.keys(recPiring)) {
    if (recPiring[k] <= 0) {
      delete recPiring[k];
      delete recVarian[k];
    }
  }
  const piringRekomendasi = hasil.rekomendasi.saran.length === 0
    ? hasil.estimasi
    : Object.keys(recPiring).length
      ? (await ml.rekomendasi({ piring: recPiring, akg_harian: akg, varian: recVarian })).estimasi
      : { items: [], total: ZERO };

  return {
    akgHarian: akg,
    target: { protein: r1(akg.protein / 3), lemak: r1(akg.lemak / 3), karbohidrat: r1(akg.karbohidrat / 3) },
    estimasi: hasil.estimasi,
    rekomendasi: hasil.rekomendasi,
    piringRekomendasi,
  };
}

const giziFields = (g: GiziItem) => ({
  kelas: g.kelas, kodeTkpi: g.kode_tkpi, namaTkpi: g.nama_tkpi, jumlah: g.jumlah, satuan: g.satuan,
  beratG: g.berat_g, energiKkal: g.energi_kkal, proteinG: g.protein_g, lemakG: g.lemak_g, karbohidratG: g.karbohidrat_g,
});
const totals = (t: GiziTotal) => ({
  totalEnergiKkal: t.energi_kkal, totalProteinG: t.protein_g, totalLemakG: t.lemak_g, totalKarbohidratG: t.karbohidrat_g,
});

/** Simpan piring final + rekomendasinya ke riwayat. */
export async function createMeal(
  userId: string,
  input: { items: PlateInput[]; mealType: MealType; eatenAt?: Date; photoPath?: string | null }
) {
  const a = await analyzePlate(userId, input.items);
  const sourceOf = new Map(input.items.map((i) => [i.kelas, i.source ?? "MANUAL"]));
  const r = a.rekomendasi;
  return db.meal.create({
    data: {
      userId,
      mealType: input.mealType,
      eatenAt: input.eatenAt ?? new Date(),
      photoPath: input.photoPath ?? null,
      ...totals(a.estimasi.total),
      items: { create: a.estimasi.items.map((g) => ({ ...giziFields(g), source: (sourceOf.get(g.kelas) ?? "MANUAL") as ItemSource })) },
      recommendation: {
        create: {
          akgProtein: a.akgHarian.protein, akgLemak: a.akgHarian.lemak, akgKarbohidrat: a.akgHarian.karbohidrat,
          gizi: r.gizi, jumlahLangkah: r.jumlah_langkah, maksimalLangkah: r.maksimal_langkah,
          fungsiTujuanAwal: r.fungsi_tujuan_awal ?? null, fungsiTujuanRekomendasi: r.fungsi_tujuan_rekomendasi ?? null,
          ...totals(a.piringRekomendasi.total),
          steps: {
            create: r.saran.map((s, i) => ({
              urutan: i + 1, aksi: s.aksi, kelas: s.kelas, kodeTkpi: s.kode_tkpi ?? null, namaTkpi: s.nama_tkpi ?? null,
              jumlah: s.jumlah, satuan: s.satuan ?? null, teks: s.teks,
            })),
          },
          items: { create: a.piringRekomendasi.items.map(giziFields) },
        },
      },
    },
    include: mealInclude,
  });
}
