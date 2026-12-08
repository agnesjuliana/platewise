import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/** Foto piring disimpan sebagai file di UPLOAD_DIR (volume Docker di produksi), bukan di DB. */
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./uploads");

const EXT: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
export const ALLOWED_TYPES = Object.keys(EXT);
export const MAX_BYTES = 8 * 1024 * 1024;

export async function savePhoto(userId: string, file: File) {
  const dir = path.join(/*turbopackIgnore: true*/ ROOT, userId);
  await mkdir(dir, { recursive: true });
  const rel = path.join(/*turbopackIgnore: true*/ userId, `${randomUUID()}${EXT[file.type] ?? ".jpg"}`);
  await writeFile(path.join(/*turbopackIgnore: true*/ ROOT, rel), Buffer.from(await file.arrayBuffer()));
  return rel;
}

export async function readPhoto(rel: string) {
  const full = path.resolve(/*turbopackIgnore: true*/ ROOT, rel);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("path tidak valid");
  return readFile(/*turbopackIgnore: true*/ full);
}

export function contentTypeOf(rel: string) {
  const ext = path.extname(rel).toLowerCase();
  return Object.entries(EXT).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
}
