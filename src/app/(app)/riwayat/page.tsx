import { redirect } from "next/navigation";

/** Riwayat sekarang bagian dari Dashboard. Tautan lama diarahkan ke sana. */
export default function RiwayatPage() {
  redirect("/dashboard#riwayat");
}
