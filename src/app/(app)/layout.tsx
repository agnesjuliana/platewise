import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import AppShell from "@/components/app/AppShell";
import PlateArtDefs from "@/components/PlateArtDefs";
import PaletSwitch from "@/components/PaletSwitch";

/** Semua halaman di grup ini butuh login dan profil (AKG) yang sudah diisi. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <PlateArtDefs />
      <Suspense fallback={<div className="app-loading"><span className="spinner" /></div>}>
        <Guard>{children}</Guard>
      </Suspense>
      <PaletSwitch />
    </>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect("/masuk");
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { name: true, profile: { select: { userId: true } } } });
  if (!user) redirect("/masuk");
  if (!user.profile) redirect("/onboarding");
  return <AppShell user={{ name: user.name }}>{children}</AppShell>;
}
