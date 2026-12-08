"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCamera, IconChart, IconHome, IconUser } from "./Icons";

const NAV = [
  { href: "/beranda", label: "Hari ini", Icon: IconHome },
  { href: "/catat", label: "Catat", Icon: IconCamera, primary: true },
  { href: "/dashboard", label: "Pola makan", Icon: IconChart },
  { href: "/profil", label: "Profil", Icon: IconUser },
];

/** Kerangka halaman setelah login: header (desktop) + tab bar bawah (HP). */
export default function AppShell({ user, children }: { user: { name: string }; children: React.ReactNode }) {
  const path = usePathname();
  // detail piring (/riwayat/:id) dibuka dari Dashboard
  const active = (href: string) => path === href || path.startsWith(`${href}/`) || (href === "/dashboard" && path.startsWith("/riwayat"));

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link className="brand" href="/">
          <Image src="/logo-mark.svg" alt="" width={32} height={32} />
          <span className="brand-word">Plate<span>Wise</span></span>
        </Link>
        <nav className="app-nav" aria-label="Menu utama">
          {NAV.filter((n) => !n.primary).map(({ href, label }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="app-header-right">
          <Link className="btn btn-primary btn-sm" href="/catat"><IconCamera size={18} /> Catat makan</Link>
          <Link className="app-avatar" href="/profil" aria-label={`Profil ${user.name}`}>{user.name.trim().charAt(0).toUpperCase()}</Link>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <nav className="tabbar" aria-label="Menu utama">
        {NAV.map(({ href, label, Icon, primary }) => (
          <Link key={href} href={href} className={primary ? "tab-primary" : undefined} aria-current={active(href) ? "page" : undefined}>
            <span className="tab-ico"><Icon size={primary ? 26 : 22} /></span>
            <span className="tab-label">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
