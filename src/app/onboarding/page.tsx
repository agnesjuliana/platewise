import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import OnboardingClient from "./OnboardingClient";

export const metadata: Metadata = { title: "Lengkapi profil · PlateWise" };

export default function OnboardingPage() {
  return (
    <div className="onboard">
      <div className="onboard-card">
        <Image src="/logo-mark.svg" alt="" width={56} height={56} />
        <Suspense fallback={<span className="spinner" />}>
          <Gate />
        </Suspense>
      </div>
    </div>
  );
}

async function Gate() {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk?next=/onboarding");
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { name: true, profile: true } });
  if (user?.profile) redirect("/beranda");
  return <OnboardingClient name={user?.name ?? ""} />;
}
