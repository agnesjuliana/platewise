import { handle, HttpError, json, requireUser } from "@/lib/http";
import { ml } from "@/lib/ml";
import { ALLOWED_TYPES, MAX_BYTES, savePhoto } from "@/lib/uploads";

/**
 * POST /api/scan  (multipart: foto)
 * Deteksi lauk lewat layanan ML. Hasil scan TIDAK disimpan ke DB; hanya fotonya
 * disimpan sebagai file dan dirujuk lewat `photoId` saat piring disimpan.
 */
export const POST = handle(async (req: Request) => {
  const { id: userId } = await requireUser();
  const form = await req.formData().catch(() => {
    throw new HttpError(400, "Kirim sebagai multipart/form-data dengan field 'foto'");
  });
  const foto = form.get("foto");
  if (!(foto instanceof File)) throw new HttpError(400, "Field 'foto' wajib diisi");
  if (!ALLOWED_TYPES.includes(foto.type)) throw new HttpError(415, "Foto harus JPG, PNG, atau WebP");
  if (foto.size > MAX_BYTES) throw new HttpError(413, "Ukuran foto maksimal 8 MB");

  const hasil = await ml.deteksi(foto, foto.name || "foto.jpg");
  const photoId = await savePhoto(userId, foto);
  return json({ photoId, ...hasil });
});
