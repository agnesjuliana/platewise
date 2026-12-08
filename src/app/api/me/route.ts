import { z } from "zod";
import { db } from "@/lib/db";
import { handle, json, readJson, requireUser } from "@/lib/http";

/** GET /api/me — user yang sedang login beserta profil gizinya. */
export const GET = handle(async () => {
  const { id } = await requireUser();
  const user = await db.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, createdAt: true, profile: true },
  });
  return json({ user });
});

/** PATCH /api/me  {name} — ubah nama. */
export const PATCH = handle(async (req: Request) => {
  const { id } = await requireUser();
  const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(await readJson(req));
  const user = await db.user.update({ where: { id }, data: { name }, select: { id: true, name: true, email: true } });
  return json({ user });
});
