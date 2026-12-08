import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Daftar · PlateWise" };

export default function DaftarPage() {
  return (
    <Suspense>
      <AuthForm mode="daftar" />
    </Suspense>
  );
}
