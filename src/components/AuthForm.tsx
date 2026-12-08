"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { signIn } from "next-auth/react";

type Mode = "masuk" | "daftar";

/** Form masuk / daftar. Daftar = POST /api/auth/register, lalu langsung login lewat Auth.js. */
export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/beranda";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "");
    const password = String(f.get("password") ?? "");
    setPending(true);
    try {
      if (mode === "daftar") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: f.get("name"), email, password }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          const fe = body?.details?.fieldErrors as Record<string, string[]> | undefined;
          if (fe) setFieldErrors(Object.fromEntries(Object.entries(fe).map(([k, v]) => [k, v[0]])));
          throw new Error(fe ? "Periksa lagi isian yang ditandai." : body?.error ?? "Pendaftaran gagal");
        }
      }
      const r = await signIn("credentials", { email, password, redirect: false });
      if (!r || r.error) throw new Error("Email atau password salah");
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setPending(false);
    }
  }

  const isDaftar = mode === "daftar";
  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate={false}>
      <h1>{isDaftar ? "Buat akun PlateWise" : "Selamat datang kembali"}</h1>
      <p className="auth-sub">
        {isDaftar ? "Simpan setiap piring ke riwayat dan lihat pola makanmu dari minggu ke minggu." : "Masuk untuk melanjutkan catatan makanmu."}
      </p>

      {error && <p className="auth-error" role="alert">{error}</p>}

      {isDaftar && (
        <label className="field">
          <span>Nama</span>
          <input name="name" autoComplete="name" required maxLength={80} placeholder="Nama panggilanmu" aria-invalid={!!fieldErrors.name} />
          {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
        </label>
      )}
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required placeholder="nama@email.com" aria-invalid={!!fieldErrors.email} />
        {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
      </label>
      <label className="field">
        <span>Password</span>
        <div className="pw">
          <input
            name="password"
            type={showPw ? "text" : "password"}
            autoComplete={isDaftar ? "new-password" : "current-password"}
            required
            minLength={isDaftar ? 8 : undefined}
            placeholder={isDaftar ? "Minimal 8 karakter" : "Password"}
            aria-invalid={!!fieldErrors.password}
          />
          <button type="button" onClick={() => setShowPw((v) => !v)} aria-pressed={showPw}>
            {showPw ? "Sembunyikan" : "Lihat"}
          </button>
        </div>
        {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
      </label>

      <button className="btn btn-primary btn-block" type="submit" disabled={pending} aria-busy={pending}>
        {pending ? <span className="spinner" aria-hidden="true" /> : null}
        {pending ? (isDaftar ? "Membuat akun…" : "Masuk…") : isDaftar ? "Daftar" : "Masuk"}
      </button>

      <p className="auth-switch">
        {isDaftar ? (
          <>Sudah punya akun? <Link href={`/masuk${next !== "/beranda" ? `?next=${encodeURIComponent(next)}` : ""}`}>Masuk</Link></>
        ) : (
          <>Belum punya akun? <Link href="/daftar">Daftar sekarang</Link></>
        )}
      </p>
    </form>
  );
}
