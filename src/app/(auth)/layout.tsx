import Image from "next/image";
import Link from "next/link";
import PlateArtDefs from "@/components/PlateArtDefs";
import PaletSwitch from "@/components/PaletSwitch";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="auth-shell">
      <PlateArtDefs />
      <aside className="auth-aside" aria-hidden="true">
        <Link className="brand" href="/">
          <Image src="/logo-mark.svg" alt="" width={36} height={36} />
          <span className="brand-word">Plate<span>Wise</span></span>
        </Link>
        <div className="auth-plate">
          <svg viewBox="0 0 320 320"><use href="#plate-art" /></svg>
          <span className="chip auth-chip-1"><span className="dot dot-primary" />Nasi putih · 1 centong</span>
          <span className="chip auth-chip-2"><span className="dot dot-highlight" />Saran: tambah sayur</span>
        </div>
        <p className="auth-quote">“Foto dulu, baru makan.”</p>
      </aside>
      <main className="auth-main">
        <Link className="auth-back" href="/">← Kembali ke beranda</Link>
        {children}
      </main>
      <PaletSwitch />
    </div>
  );
}
