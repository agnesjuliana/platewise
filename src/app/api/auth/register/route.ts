import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { handle, HttpError, json, readJson } from "@/lib/http";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(8, "Password minimal 8 karakter").max(72),
});

/** POST /api/auth/register — buat akun. Login setelahnya lewat Auth.js (/api/auth/callback/credentials). */
export const POST = handle(async (req: Request) => {
  const data = schema.parse(await readJson(req));
  if (await db.user.findUnique({ where: { email: data.email } })) {
    throw new HttpError(409, "Email sudah terdaftar");
  }
  const user = await db.user.create({
    data: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 10) },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  return json({ user }, 201);
});
