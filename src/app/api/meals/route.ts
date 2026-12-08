import { z } from "zod";
import { db } from "@/lib/db";
import { handle, HttpError, json, readJson, requireUser } from "@/lib/http";
import { createMeal } from "@/lib/meals";
import { mealTypeSchema, plateItems } from "@/lib/plate-schema";

const query = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

/** GET /api/meals?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=20&cursor= — riwayat piring, terbaru dulu. */
export const GET = handle(async (req: Request) => {
  const { id: userId } = await requireUser();
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  const eatenAt = {
    ...(q.from ? { gte: new Date(`${q.from}T00:00:00`) } : {}),
    ...(q.to ? { lte: new Date(`${q.to}T23:59:59.999`) } : {}),
  };
  const meals = await db.meal.findMany({
    where: { userId, ...(q.from || q.to ? { eatenAt } : {}) },
    orderBy: [{ eatenAt: "desc" }, { id: "desc" }],
    take: q.limit + 1,
    ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}),
    include: {
      items: { select: { kelas: true, jumlah: true, satuan: true }, orderBy: { id: "asc" } },
      recommendation: { select: { jumlahLangkah: true } },
    },
  });
  const hasMore = meals.length > q.limit;
  const page = meals.slice(0, q.limit);
  return json({ meals: page, nextCursor: hasMore ? page[page.length - 1].id : null });
});

const createSchema = z.object({
  items: plateItems,
  mealType: mealTypeSchema,
  eatenAt: z.iso.datetime({ offset: true }).optional(),
  photoId: z.string().optional(),
});

/** POST /api/meals — simpan piring final (hasil koreksi atau hasil deteksi apa adanya) + rekomendasinya. */
export const POST = handle(async (req: Request) => {
  const { id: userId } = await requireUser();
  const body = createSchema.parse(await readJson(req));
  if (body.photoId && !body.photoId.startsWith(`${userId}/`)) throw new HttpError(400, "photoId tidak valid");
  const meal = await createMeal(userId, {
    items: body.items,
    mealType: body.mealType,
    eatenAt: body.eatenAt ? new Date(body.eatenAt) : undefined,
    photoPath: body.photoId ?? null,
  });
  return json({ meal }, 201);
});
