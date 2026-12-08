"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SessionUser = { name?: string | null; email?: string | null };

/** Tombol di header: Masuk + Daftar untuk tamu, atau Buka aplikasi untuk yang sudah login. */
export default function AuthNav() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((s) => setUser(s?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  if (user) {
    const initial = (user.name ?? user.email ?? "?").trim().charAt(0).toUpperCase();
    return (
      <div className="auth-nav">
        <Link className="btn btn-primary btn-sm" href="/beranda">
          <span className="avatar" aria-hidden="true">{initial}</span> Buka aplikasi
        </Link>
      </div>
    );
  }

  return (
    <div className={`auth-nav${user === undefined ? " pending" : ""}`}>
      <Link className="btn btn-link btn-sm" href="/masuk">Masuk</Link>
      <Link className="btn btn-primary btn-sm" href="/daftar">Daftar</Link>
    </div>
  );
}
