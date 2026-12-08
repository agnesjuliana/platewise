import { db } from "@/lib/db";
import type { Sex } from "@/generated/prisma/enums";

const GROUPS: [number, number, string][] = [
  [10, 12, "10-12"], [13, 15, "13-15"], [16, 18, "16-18"], [19, 29, "19-29"],
  [30, 49, "30-49"], [50, 64, "50-64"], [65, 80, "65-80"],
];

export function ageOn(birthDate: Date, now = new Date()) {
  let age = now.getFullYear() - birthDate.getFullYear();
  const m = now.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birthDate.getDate())) age--;
  return age;
}

/** Kelompok umur tabel AKG 2019. Di bawah 10 tahun belum didukung. */
export function ageGroupOf(age: number): string | null {
  if (age > 80) return "80+";
  return GROUPS.find(([lo, hi]) => age >= lo && age <= hi)?.[2] ?? null;
}

export async function akgFromTable(sex: Sex, ageGroup: string) {
  return db.akgReference.findUnique({ where: { sex_ageGroup: { sex, ageGroup } } });
}
