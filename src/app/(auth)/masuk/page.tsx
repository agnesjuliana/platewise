import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = { title: "Masuk · PlateWise" };

export default function MasukPage() {
  return (
    <Suspense>
      <AuthForm mode="masuk" />
    </Suspense>
  );
}
