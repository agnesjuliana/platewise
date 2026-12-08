import { z } from "zod";
import { db } from "@/lib/db";
import { handle, json, requireUser } from "@/lib/http";

const query = z.object({ days: z.coerce.number().int().min(1).max(90).default(7) });

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * GET /api/dashboard?days=7 — ringkasan riwayat: rata-rata per makan, per hari,
 * dibandingkan target sekali makan (1/3 AKG harian dari profil).
 */
export const GET = handle(async (req: Request) => {
  const { id: userId } = await requireUser();
  const { days } = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const [profile, meals] = await Promise.all([
    db.profile.findUnique({ where: { userId } }),
    db.meal.findMany({
      where: { userId, eatenAt: { gte: since } },
      select: { eatenAt: true, totalEnergiKkal: true, totalProteinG: true, totalLemakG: true, totalKarbohidratG: true },
      orderBy: { eatenAt: "asc" },
    }),
  ]);

  const target = profile
    ? { proteinG: round(profile.akgProtein / 3), lemakG: round(profile.akgLemak / 3), karbohidratG: round(profile.akgKarbohidrat / 3) }
    : null;

  type Acc = { count: number; energiKkal: number; proteinG: number; lemakG: number; karbohidratG: number };
  const empty = (): Acc => ({ count: 0, energiKkal: 0, proteinG: 0, lemakG: 0, karbohidratG: 0 });
  const add = (a: Acc, m: (typeof meals)[number]) => {
    a.count++;
    a.energiKkal += m.totalEnergiKkal;
    a.proteinG += m.totalProteinG;
    a.lemakG += m.totalLemakG;
    a.karbohidratG += m.totalKarbohidratG;
  };
  const avg = (a: Acc) =>
    a.count
      ? { energiKkal: round(a.energiKkal / a.count), proteinG: round(a.proteinG / a.count), lemakG: round(a.lemakG / a.count), karbohidratG: round(a.karbohidratG / a.count) }
      : null;

  const byDay = new Map<string, Acc>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    byDay.set(d.toLocaleDateString("sv-SE"), empty());
  }
  const all = empty();
  for (const m of meals) {
    add(all, m);
    const key = m.eatenAt.toLocaleDateString("sv-SE");
    if (byDay.has(key)) add(byDay.get(key)!, m);
  }

  return json({
    days,
    targetPerMakan: target,
    jumlahPiring: all.count,
    rataRataPerMakan: avg(all),
    perHari: [...byDay].map(([tanggal, a]) => ({ tanggal, jumlahPiring: a.count, rataRataPerMakan: avg(a) })),
  });
});
