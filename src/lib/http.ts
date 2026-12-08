import { z } from "zod";
import { connection } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { auth } from "@/auth";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });

/** Bungkus route handler: ubah HttpError / ZodError jadi respons JSON yang rapi. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      unstable_rethrow(e); // biarkan error internal Next.js (mis. prerender) lewat
      if (e instanceof HttpError) return json({ error: e.message, details: e.details }, e.status);
      if (e instanceof z.ZodError) return json({ error: "Data tidak valid", details: z.flattenError(e) }, 400);
      console.error(e);
      return json({ error: "Terjadi kesalahan di server" }, 500);
    }
  };
}

/** Ambil user yang sedang login, atau lempar 401. */
export async function requireUser() {
  await connection(); // selalu dinamis: tergantung cookie sesi
  const session = await auth();
  if (!session?.user?.id) throw new HttpError(401, "Silakan login dulu");
  return session.user as { id: string; email?: string | null; name?: string | null };
}

export async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Body harus JSON");
  }
}
