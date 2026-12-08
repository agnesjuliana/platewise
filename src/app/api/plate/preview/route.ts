import { z } from "zod";
import { handle, json, readJson, requireUser } from "@/lib/http";
import { analyzePlate } from "@/lib/meals";
import { plateItems } from "@/lib/plate-schema";

/** POST /api/plate/preview  {items} — estimasi gizi + rekomendasi tanpa menyimpan. */
export const POST = handle(async (req: Request) => {
  const { id: userId } = await requireUser();
  const { items } = z.object({ items: plateItems }).parse(await readJson(req));
  return json(await analyzePlate(userId, items));
});
