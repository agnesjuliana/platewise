"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import ProfileForm from "@/components/app/ProfileForm";
import { api, postJson } from "@/lib/client-api";
import type { Me } from "@/lib/types";

export default function ProfilPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    api<{ user: Me }>("/api/me").then(({ user }) => { setMe(user); setName(user.name); });
  }, []);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2500); };

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      await postJson("/api/me", { name }, "PATCH");
      flash("Nama tersimpan");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSavingName(false);
    }
  }

  if (!me) return <div className="page"><p className="card-note">Memuat profil…</p></div>;

  return (
    <div className="page page-narrow">
      <h1 className="page-title">Profil</h1>

      <section className="card">
        <p className="card-title">Akun</p>
        <form className="inline-form" onSubmit={saveName}>
          <label className="field">
            <span>Nama</span>
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
          </label>
          <button className="btn btn-ghost" type="submit" disabled={savingName || name.trim() === me.name}>Simpan</button>
        </form>
        <p className="card-note">Email: {me.email}</p>
      </section>

      <section className="card">
        <p className="card-title">Profil gizi</p>
        <ProfileForm initial={me.profile} submitLabel="Simpan profil gizi" onSaved={(p) => { setMe({ ...me, profile: p }); flash("Profil gizi tersimpan"); }} />
      </section>

      <button className="btn btn-ghost btn-block danger-ghost" type="button" onClick={() => signOut({ callbackUrl: "/" })}>
        Keluar
      </button>
      <p className="fine center">PlateWise adalah alat pencatatan pribadi, bukan alat diagnosis atau pengobatan.</p>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
