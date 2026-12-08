import { z } from "zod";
import { db } from "@/lib/db";
import { handle, HttpError, json, readJson, requireUser } from "@/lib/http";
import { ageGroupOf, ageOn, akgFromTable } from "@/lib/akg";

const schema = z.object({
  sex: z.enum(["LAKI_LAKI", "PEREMPUAN"]),
  birthDate: z.iso.date(),
  /** Opsional: isi sendiri AKG harian (g/hari). Kalau kosong, diambil dari tabel AKG 2019. */
  akg: z.object({ protein: z.number().positive(), lemak: z.number().positive(), karbohidrat: z.number().positive() }).optional(),
});

/** PUT /api/profile — simpan jenis kelamin dan tanggal lahir, lalu hitung AKG harian. */
export const PUT = handle(async (req: Request) => {
  const { id } = await requireUser();
  const data = schema.parse(await readJson(req));
  const birthDate = new Date(data.birthDate);
  const ageGroup = ageGroupOf(ageOn(birthDate));

  let akg = data.akg;
  if (!akg) {
    if (!ageGroup) throw new HttpError(400, "Umur di bawah 10 tahun belum didukung tabel AKG. Isi AKG secara manual.");
    const ref = await akgFromTable(data.sex, ageGroup);
    if (!ref) throw new HttpError(500, "Tabel AKG belum di-seed");
    akg = { protein: ref.protein, lemak: ref.lemak, karbohidrat: ref.karbohidrat };
  }

  const fields = {
    sex: data.sex, birthDate, ageGroup,
    akgProtein: akg.protein, akgLemak: akg.lemak, akgKarbohidrat: akg.karbohidrat,
    akgSource: data.akg ? ("MANUAL" as const) : ("TABEL" as const),
  };
  const profile = await db.profile.upsert({ where: { userId: id }, update: fields, create: { userId: id, ...fields } });
  return json({ profile });
});
