"use client";

import { useEffect, useMemo, useState } from "react";
import { api, postJson } from "@/lib/client-api";
import type { Profile } from "@/lib/types";

type AkgRow = { sex: "LAKI_LAKI" | "PEREMPUAN"; ageGroup: string; protein: number; lemak: number; karbohidrat: number };

const GROUPS: [number, number, string][] = [
  [10, 12, "10-12"], [13, 15, "13-15"], [16, 18, "16-18"], [19, 29, "19-29"],
  [30, 49, "30-49"], [50, 64, "50-64"], [65, 80, "65-80"], [81, 200, "80+"],
];
function groupOf(birth: string) {
  if (!birth) return null;
  const b = new Date(birth), n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return GROUPS.find(([lo, hi]) => age >= lo && age <= hi)?.[2] ?? null;
}

/** Form jenis kelamin + tanggal lahir, dengan pratinjau AKG dan opsi isi manual. */
export default function ProfileForm({ initial, submitLabel, onSaved }: {
  initial?: Profile | null; submitLabel: string; onSaved: (p: Profile) => void;
}) {
  const [sex, setSex] = useState<AkgRow["sex"] | "">(initial?.sex ?? "");
  const [birth, setBirth] = useState(initial?.birthDate?.slice(0, 10) ?? "");
  const [manual, setManual] = useState(initial?.akgSource === "MANUAL");
  const [akg, setAkg] = useState({
    protein: initial?.akgProtein ?? 60, lemak: initial?.akgLemak ?? 65, karbohidrat: initial?.akgKarbohidrat ?? 360,
  });
  const [table, setTable] = useState<AkgRow[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ akg: AkgRow[] }>("/api/akg").then((r) => setTable(r.akg)).catch(() => {});
  }, []);

  const group = groupOf(birth);
  const fromTable = useMemo(() => table.find((r) => r.sex === sex && r.ageGroup === group), [table, sex, group]);
  const shown = manual ? akg : fromTable;
  const tooYoung = !!birth && !group;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const { profile } = await postJson<{ profile: Profile }>(
        "/api/profile",
        { sex, birthDate: birth, ...(manual ? { akg } : {}) },
        "PUT"
      );
      onSaved(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="profile-form" onSubmit={submit}>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <fieldset className="field">
        <legend>Jenis kelamin</legend>
        <div className="seg seg-lg" role="radiogroup">
          {(["PEREMPUAN", "LAKI_LAKI"] as const).map((s) => (
            <button key={s} type="button" role="radio" aria-checked={sex === s} onClick={() => setSex(s)}>
              {s === "PEREMPUAN" ? "Perempuan" : "Laki-laki"}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>Tanggal lahir</span>
        <input type="date" required value={birth} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBirth(e.target.value)} />
        {tooYoung && !manual && <small className="field-error">Tabel AKG dimulai dari umur 10 tahun. Isi AKG manual di bawah.</small>}
      </label>

      <div className="akg-preview card-soft">
        <div className="akg-head">
          <div>
            <p className="card-title">AKG harianmu</p>
            <p className="card-note">
              {manual ? "Diisi manual." : fromTable ? `Dari tabel AKG 2019, kelompok ${group} tahun.` : "Pilih jenis kelamin dan tanggal lahir."}
              {" "}Target sekali makan = ⅓ dari angka ini.
            </p>
          </div>
          <label className="switch">
            <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />
            <span>Isi manual</span>
          </label>
        </div>
        <div className="akg-grid">
          {(["protein", "lemak", "karbohidrat"] as const).map((k) => (
            <label key={k} className="akg-cell">
              <span>{k === "karbohidrat" ? "Karbo" : k.charAt(0).toUpperCase() + k.slice(1)}</span>
              {manual ? (
                <input type="number" min={1} step={1} value={akg[k]} onChange={(e) => setAkg({ ...akg, [k]: Number(e.target.value) })} />
              ) : (
                <strong>{shown ? shown[k] : "–"}</strong>
              )}
              <small>g/hari · ⅓ = {shown ? Math.round((shown[k] / 3) * 10) / 10 : "–"} g</small>
            </label>
          ))}
        </div>
      </div>

      <button className="btn btn-primary btn-block" type="submit" disabled={pending || !sex || !birth || (tooYoung && !manual)}>
        {pending && <span className="spinner" aria-hidden="true" />} {pending ? "Menyimpan…" : submitLabel}
      </button>
    </form>
  );
}
