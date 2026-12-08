import type { MealType } from "./types";

export const MEAL_TYPES: { id: MealType; label: string }[] = [
  { id: "SARAPAN", label: "Sarapan" },
  { id: "MAKAN_SIANG", label: "Makan siang" },
  { id: "MAKAN_MALAM", label: "Makan malam" },
  { id: "SELINGAN", label: "Selingan" },
];
export const mealTypeLabel = (t: MealType) => MEAL_TYPES.find((m) => m.id === t)?.label ?? t;

/** Tebak jenis makan dari jam sekarang. */
export function guessMealType(d = new Date()): MealType {
  const h = d.getHours();
  if (h >= 4 && h < 10) return "SARAPAN";
  if (h >= 10 && h < 15) return "MAKAN_SIANG";
  if (h >= 17 && h < 22) return "MAKAN_MALAM";
  return "SELINGAN";
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 0.5 → "½", 1.5 → "1½" */
export function fmtJumlah(n: number) {
  const whole = Math.floor(n);
  const frac = Math.round((n - whole) * 10) / 10;
  if (frac === 0.5) return whole ? `${whole}½` : "½";
  return n.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

export const num = (n: number | null | undefined, d = 0) =>
  (n ?? 0).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: d });

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) =>
  new Date(iso).toLocaleDateString("id-ID", opts);
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export type Status = "low" | "ok" | "high";
/** ±10% dari target dianggap pas. Status selalu ditulis dengan teks + ikon, bukan warna saja. */
export function statusOf(value: number, target: number): Status {
  if (!target) return "ok";
  const r = value / target;
  if (r < 0.9) return "low";
  if (r > 1.1) return "high";
  return "ok";
}
export const STATUS_TEXT: Record<Status, string> = { low: "↓ Kurang", ok: "✓ Pas", high: "↑ Lebih" };

/** "YYYY-MM-DDTHH:mm" lokal untuk input datetime-local */
export function toLocalInput(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
