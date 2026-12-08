import { db } from "@/lib/db";
import { handle, json, requireUser } from "@/lib/http";
import { getOwnedMeal } from "@/lib/meals";

type Ctx = RouteContext<"/api/meals/[id]">;

/** GET /api/meals/:id — detail piring dan rekomendasinya. */
export const GET = handle(async (_req: Request, ctx: Ctx) => {
  const { id: userId } = await requireUser();
  const { id } = await ctx.params;
  return json({ meal: await getOwnedMeal(id, userId) });
});

/** DELETE /api/meals/:id — hapus piring dari riwayat (piring lama tidak bisa diedit). */
export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { id: userId } = await requireUser();
  const { id } = await ctx.params;
  await getOwnedMeal(id, userId);
  await db.meal.delete({ where: { id } });
  return new Response(null, { status: 204 });
});
