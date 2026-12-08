import { z } from "zod";

export const plateItems = z
  .array(
    z.object({
      kelas: z.string().min(1),
      jumlah: z.number().positive().max(20),
      kodeTkpi: z.string().optional(),
      source: z.enum(["TERDETEKSI", "DIKOREKSI", "MANUAL"]).optional(),
    })
  )
  .min(1, "Piring masih kosong")
  .max(20);

export const mealTypeSchema = z.enum(["SARAPAN", "MAKAN_SIANG", "MAKAN_MALAM", "SELINGAN"]);
