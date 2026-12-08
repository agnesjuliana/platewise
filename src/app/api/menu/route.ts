import { db } from "@/lib/db";
import { handle, json } from "@/lib/http";

/** GET /api/menu — 14 makanan dan varian TKPI untuk pilihan koreksi (dari DB hasil seed). */
export const GET = handle(async () => {
  const foods = await db.food.findMany({ orderBy: { id: "asc" }, include: { variants: { orderBy: { id: "asc" } } } });
  return json({ foods });
});
