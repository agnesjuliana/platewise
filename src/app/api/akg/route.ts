import { db } from "@/lib/db";
import { handle, json } from "@/lib/http";

/** GET /api/akg — tabel AKG 2019 (g/hari) untuk pratinjau di form profil. */
export const GET = handle(async () => {
  const rows = await db.akgReference.findMany({ orderBy: { id: "asc" } });
  return json({ akg: rows });
});
