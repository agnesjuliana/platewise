import { handle, HttpError, requireUser } from "@/lib/http";
import { getOwnedMeal } from "@/lib/meals";
import { contentTypeOf, readPhoto } from "@/lib/uploads";

/** GET /api/meals/:id/photo — foto asli piring (hanya pemiliknya). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/meals/[id]/photo">) => {
  const { id: userId } = await requireUser();
  const { id } = await ctx.params;
  const meal = await getOwnedMeal(id, userId);
  if (!meal.photoPath) throw new HttpError(404, "Piring ini tidak punya foto");
  const buf = await readPhoto(meal.photoPath).catch(() => {
    throw new HttpError(404, "File foto tidak ditemukan");
  });
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": contentTypeOf(meal.photoPath), "Cache-Control": "private, max-age=3600" },
  });
});
