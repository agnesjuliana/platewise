"use client";

import { useRouter } from "next/navigation";
import ProfileForm from "@/components/app/ProfileForm";

export default function OnboardingClient({ name }: { name: string }) {
  const router = useRouter();
  return (
    <>
      <p className="eyebrow">Langkah terakhir</p>
      <h1>Halo {name.split(" ")[0]}, kenalan dulu yuk.</h1>
      <p className="auth-sub">
        Jenis kelamin dan tanggal lahir dipakai untuk menghitung Angka Kecukupan Gizi (AKG) harianmu.
        Setiap piring akan dibandingkan dengan sepertiga AKG.
      </p>
      <ProfileForm submitLabel="Simpan dan mulai" onSaved={() => { router.push("/beranda"); router.refresh(); }} />
    </>
  );
}
