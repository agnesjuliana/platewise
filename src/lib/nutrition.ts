/**
 * Dummy data gizi dan logika analisis PlateWise (dihitung di klien, belum ada API).
 *
 * PERHATIAN: angka gizi di bawah adalah CONTOH untuk landing page,
 * bukan nilai resmi TKPI. Ganti dengan data TKPI sebelum dipakai sungguhan.
 */

export type FoodId =
  | "ayam-goreng"
  | "mi-ayam"
  | "nasi-putih"
  | "pempek"
  | "rendang"
  | "sambal"
  | "sate"
  | "soto"
  | "tahu-goreng"
  | "tempe-goreng"
  | "sayur-bening"
  | "tumis-kangkung"
  | "sayur-lodeh"
  | "mentimun";

export type Nutrients = { kkal: number; protein: number; karbo: number; lemak: number };

export type Food = Nutrients & {
  id: FoodId;
  name: string;
  /** satuan porsi, misalnya "centong" atau "potong" */
  unit: string;
  /** true = dikenali model YOLOv8s dari foto; false = ditambah manual */
  detectable: boolean;
  vegetable?: boolean;
  fried?: boolean;
};

export const FOODS: Food[] = [
  { id: "ayam-goreng", name: "Ayam goreng", unit: "potong", kkal: 245, protein: 22, karbo: 6, lemak: 15, detectable: true, fried: true },
  { id: "mi-ayam", name: "Mi ayam", unit: "mangkuk", kkal: 420, protein: 18, karbo: 58, lemak: 13, detectable: true },
  { id: "nasi-putih", name: "Nasi putih", unit: "centong", kkal: 180, protein: 3, karbo: 40, lemak: 0.3, detectable: true },
  { id: "pempek", name: "Pempek", unit: "potong", kkal: 150, protein: 6, karbo: 24, lemak: 3.5, detectable: true, fried: true },
  { id: "rendang", name: "Rendang", unit: "potong", kkal: 145, protein: 11, karbo: 4, lemak: 10, detectable: true },
  { id: "sambal", name: "Sambal", unit: "sdm", kkal: 25, protein: 0.4, karbo: 2.5, lemak: 1.8, detectable: true },
  { id: "sate", name: "Sate", unit: "tusuk", kkal: 40, protein: 3.5, karbo: 1.5, lemak: 2.3, detectable: true },
  { id: "soto", name: "Soto", unit: "mangkuk", kkal: 150, protein: 10, karbo: 8, lemak: 8, detectable: true },
  { id: "tahu-goreng", name: "Tahu goreng", unit: "potong", kkal: 46, protein: 3.9, karbo: 1.6, lemak: 3.1, detectable: true, fried: true },
  { id: "tempe-goreng", name: "Tempe goreng", unit: "potong", kkal: 88, protein: 5.2, karbo: 3.5, lemak: 6.5, detectable: true, fried: true },
  { id: "sayur-bening", name: "Sayur bening", unit: "mangkuk", kkal: 30, protein: 1.5, karbo: 5, lemak: 0.3, detectable: false, vegetable: true },
  { id: "tumis-kangkung", name: "Tumis kangkung", unit: "porsi", kkal: 45, protein: 2, karbo: 4, lemak: 3, detectable: false, vegetable: true },
  { id: "sayur-lodeh", name: "Sayur lodeh", unit: "mangkuk", kkal: 110, protein: 4, karbo: 8, lemak: 7, detectable: false, vegetable: true },
  { id: "mentimun", name: "Mentimun", unit: "5 iris", kkal: 8, protein: 0.3, karbo: 1.6, lemak: 0, detectable: false, vegetable: true },
];

const FOOD_MAP = new Map(FOODS.map((f) => [f.id, f]));
export const getFood = (id: string) => FOOD_MAP.get(id as FoodId);

/**
 * Target sekali makan = 1/3 AKG.
 * Contoh: perempuan 19–29 tahun, AKG 2019 (2250 kkal, protein 60 g, karbo 360 g, lemak 65 g).
 */
export const TARGET: Nutrients = { kkal: 750, protein: 20, karbo: 120, lemak: 22 };

export type StatusCode = "low" | "ok" | "high";
/** Dalam ±5% dari target dianggap pas. */
export function statusOf(value: number, target: number): StatusCode {
  const r = value / target;
  if (r < 0.95) return "low";
  if (r > 1.05) return "high";
  return "ok";
}
export const STATUS_LABEL: Record<StatusCode, string> = { low: "↓ Kurang", ok: "✓ Pas", high: "↑ Lebih" };

export type PlateItem = { id: FoodId; portion: number };

export type Suggestion = {
  id: string;
  text: string;
  change: PlateItem; // porsi baru untuk lauk ini (0 = dihapus)
  deltaKcal: number;
};

export type Analysis = {
  items: (PlateItem & { name: string; unit: string } & Nutrients)[];
  total: Nutrients;
  target: Nutrients;
  status: Record<keyof Nutrients, StatusCode>;
  suggestions: Suggestion[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const fmtPortion = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export function validateItems(input: unknown): PlateItem[] | string {
  if (!Array.isArray(input)) return "items harus berupa array";
  if (input.length > 20) return "maksimal 20 lauk per piring";
  const out: PlateItem[] = [];
  for (const raw of input) {
    const id = (raw as PlateItem)?.id;
    const portion = Number((raw as PlateItem)?.portion);
    if (!getFood(id)) return `lauk tidak dikenal: ${String(id)}`;
    if (!Number.isFinite(portion) || portion < 0 || portion > 10) return `porsi tidak valid untuk ${id}`;
    if (portion > 0) out.push({ id, portion });
  }
  return out;
}

export function analyze(items: PlateItem[]): Analysis {
  const rows = items.map(({ id, portion }) => {
    const f = getFood(id)!;
    return {
      id,
      portion,
      name: f.name,
      unit: f.unit,
      kkal: round1(f.kkal * portion),
      protein: round1(f.protein * portion),
      karbo: round1(f.karbo * portion),
      lemak: round1(f.lemak * portion),
    };
  });
  const total = rows.reduce<Nutrients>(
    (t, r) => ({ kkal: t.kkal + r.kkal, protein: t.protein + r.protein, karbo: t.karbo + r.karbo, lemak: t.lemak + r.lemak }),
    { kkal: 0, protein: 0, karbo: 0, lemak: 0 }
  );
  (Object.keys(total) as (keyof Nutrients)[]).forEach((k) => (total[k] = round1(total[k])));
  const status = {
    kkal: statusOf(total.kkal, TARGET.kkal),
    protein: statusOf(total.protein, TARGET.protein),
    karbo: statusOf(total.karbo, TARGET.karbo),
    lemak: statusOf(total.lemak, TARGET.lemak),
  };
  return { items: rows, total, target: TARGET, status, suggestions: suggest(items, total, status) };
}

/** Saran berbasis aturan sederhana, paling banyak 5. */
function suggest(items: PlateItem[], total: Nutrients, status: Analysis["status"]): Suggestion[] {
  const out: Suggestion[] = [];
  const has = (id: FoodId) => items.find((i) => i.id === id);
  const kcal = (id: FoodId, portionDelta: number) => Math.round(getFood(id)!.kkal * portionDelta);

  if (status.kkal === "high" || status.karbo === "high") {
    const nasi = has("nasi-putih");
    if (nasi && nasi.portion > 1) {
      const next = Math.max(1, nasi.portion - 1);
      out.push({ id: "kurangi-nasi", text: `Nasi jadi ${fmtPortion(next)} centong`, change: { id: "nasi-putih", portion: next }, deltaKcal: kcal("nasi-putih", next - nasi.portion) });
    }
    for (const f of FOODS.filter((f) => f.fried)) {
      const it = has(f.id);
      if (it && it.portion > 1) {
        const next = it.portion - 1;
        out.push({ id: `kurangi-${f.id}`, text: `${f.name} cukup ${fmtPortion(next)} ${f.unit}`, change: { id: f.id, portion: next }, deltaKcal: kcal(f.id, -1) });
      }
    }
  }
  if (status.lemak === "high") {
    const sambal = has("sambal");
    if (sambal && sambal.portion >= 1) {
      const next = sambal.portion / 2;
      out.push({ id: "kurangi-sambal", text: `Sambal ${fmtPortion(next)} sdm saja`, change: { id: "sambal", portion: next }, deltaKcal: kcal("sambal", next - sambal.portion) });
    }
  }
  if (!items.some((i) => getFood(i.id)?.vegetable)) {
    out.push({ id: "tambah-sayur", text: "Tambah sayur bening", change: { id: "sayur-bening", portion: 1 }, deltaKcal: kcal("sayur-bening", 1) });
  }
  if (status.protein === "low") {
    const cur = has("tempe-goreng")?.portion ?? 0;
    out.push({ id: "tambah-tempe", text: "Tambah 1 potong tempe", change: { id: "tempe-goreng", portion: cur + 1 }, deltaKcal: kcal("tempe-goreng", 1) });
  }
  if (status.kkal === "low" && total.kkal < TARGET.kkal * 0.7) {
    const cur = has("nasi-putih")?.portion ?? 0;
    out.push({ id: "tambah-nasi", text: "Tambah setengah centong nasi", change: { id: "nasi-putih", portion: cur + 0.5 }, deltaKcal: kcal("nasi-putih", 0.5) });
  }
  return out.slice(0, 5);
}

/** Terapkan sejumlah saran ke daftar lauk. */
export function applySuggestions(items: PlateItem[], picked: Suggestion[]): PlateItem[] {
  const map = new Map(items.map((i) => [i.id, i.portion]));
  for (const s of picked) map.set(s.change.id, s.change.portion);
  return [...map].map(([id, portion]) => ({ id, portion }));
}

/** Contoh menu untuk landing page. */
export const SAMPLE_MENUS: { id: string; name: string; items: PlateItem[] }[] = [
  { id: "nasi-rendang", name: "Nasi rendang", items: [{ id: "nasi-putih", portion: 1.5 }, { id: "rendang", portion: 2 }, { id: "sambal", portion: 1 }] },
  { id: "ayam-komplit", name: "Ayam goreng komplit", items: [{ id: "ayam-goreng", portion: 1 }, { id: "nasi-putih", portion: 2 }, { id: "tempe-goreng", portion: 2 }, { id: "sambal", portion: 1 }] },
  { id: "soto-nasi", name: "Soto + nasi", items: [{ id: "soto", portion: 1 }, { id: "nasi-putih", portion: 1 }] },
];
