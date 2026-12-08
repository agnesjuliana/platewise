"""
Optimasi rekomendasi isi piring dengan Mixed Integer Goal Programming (MIGP).

Model mengikuti Persamaan 1-18 dan Algoritma 1-3 pada dokumen model optimasi.
Target setiap makronutrien adalah 1/3 AKG harian (Permenkes No. 28 Tahun 2019).

- Algoritma 1 (`siapkan_data`)       : membaca dataset dan menentukan varian bawaan
- Algoritma 2 (`rekomendasi_piring`) : menyusun dan menyelesaikan MILP
- Algoritma 3 (`tampilkan_hasil`)    : menampilkan hasil di notebook
- `recommend_plate`                  : antarmuka untuk pipeline dan API
"""

import math

import numpy as np
import pandas as pd
from scipy.optimize import milp, LinearConstraint, Bounds


# ---------------------------------------------------------------------------
# Parameter model (Tabel 1 dan Tabel 2)
# ---------------------------------------------------------------------------

MAKRO = ["protein", "lemak", "karbohidrat"]                 # himpunan M
KOLOM_MAKRO = {"protein": "protein_g", "lemak": "lemak_g", "karbohidrat": "karbo_g"}

# Tabel 2 - AKG (Permenkes No. 28 Tahun 2019), g/orang/hari: (protein, lemak, karbohidrat)
AKG = {
    ("Laki-laki", "10-12"): (50, 65, 300), ("Perempuan", "10-12"): (55, 65, 280),
    ("Laki-laki", "13-15"): (70, 80, 350), ("Perempuan", "13-15"): (65, 70, 300),
    ("Laki-laki", "16-18"): (75, 85, 400), ("Perempuan", "16-18"): (65, 70, 300),
    ("Laki-laki", "19-29"): (65, 75, 430), ("Perempuan", "19-29"): (60, 65, 360),
    ("Laki-laki", "30-49"): (65, 70, 415), ("Perempuan", "30-49"): (60, 60, 340),
    ("Laki-laki", "50-64"): (65, 60, 340), ("Perempuan", "50-64"): (60, 50, 280),
    ("Laki-laki", "65-80"): (64, 50, 275), ("Perempuan", "65-80"): (58, 45, 230),
    ("Laki-laki", "80+"):   (64, 45, 235), ("Perempuan", "80+"):   (58, 40, 200),
}

DELTA = 5          # batas jumlah langkah perubahan
EPSILON = 1e-4     # penalti per langkah (pemecah seri)

# Batas atas jumlah akhir per kelas per piring, dalam satuan (U_k)
U_KELAS = {
    "tempe goreng": 4, "tahu goreng": 4, "ayam goreng": 2, "nasi putih": 2,
    "rendang": 2, "sambal": 3, "timun": 3,
    "mie ayam": 1, "sate": 1, "pempek": 1, "soto": 1,
    "sayur bening": 1, "tumis kangkung": 1, "sayur lodeh": 1,
}

# Himpunan S: kelas yang tidak boleh dikurangi
KELAS_DILINDUNGI = {"sayur bening", "tumis kangkung", "sayur lodeh", "timun", "mie ayam", "soto"}

# Varian bawaan untuk kelas tanpa baris berperan "utama"
VARIAN_BAWAAN_KHUSUS = {"ayam goreng": "FP0029", "pempek": "GP0079"}


# ---------------------------------------------------------------------------
# Algoritma 1 - SiapkanData
# ---------------------------------------------------------------------------

def siapkan_data(path):
    """Membaca dataset, menghitung q_{i,m} (Pers. 1), dan menentukan varian bawaan."""
    df = pd.read_excel(path)
    df = df[df["kelas"].notna()].copy()
    df.columns = [str(c).strip() for c in df.columns]
    for c in ["kelas", "peran", "kode_tkpi", "nama_tkpi", "satuan"]:
        df[c] = df[c].astype(str).str.strip()
    for c in list(KOLOM_MAKRO.values()) + ["berat_g", "langkah_opt"]:
        df[c] = pd.to_numeric(df[c], errors="raise")
    if df[list(KOLOM_MAKRO.values()) + ["berat_g", "langkah_opt"]].isna().any().any():
        raise ValueError("Ada sel gizi, berat_g, atau langkah_opt yang kosong.")
    if df["kode_tkpi"].duplicated().any():
        raise ValueError("kode_tkpi harus unik karena dipakai sebagai id item.")

    df = df.set_index("kode_tkpi")
    # Pers. (1): q_{i,m} = l_i * a_{i,m} * s_i / 100
    for m, kol in KOLOM_MAKRO.items():
        df["q_" + m] = df["langkah_opt"] * df[kol] * df["berat_g"] / 100

    bawaan = {}
    for k, grup in df.groupby("kelas", sort=False):
        if k in VARIAN_BAWAAN_KHUSUS:
            bawaan[k] = VARIAN_BAWAAN_KHUSUS[k]
        else:
            utama = grup.index[grup["peran"] == "utama"]
            if len(utama) != 1:
                raise ValueError(f"Kelas '{k}' harus punya tepat satu baris berperan 'utama'.")
            bawaan[k] = utama[0]

    kelas_tanpa_U = set(df["kelas"]) - set(U_KELAS)
    if kelas_tanpa_U:
        raise ValueError(f"U_KELAS belum diisi untuk: {sorted(kelas_tanpa_U)}")
    return df, bawaan


def cek_epsilon(df, epsilon=EPSILON):
    """Pers. (7): epsilon < 0,1 x min_{i,u} sum_m w_{u,m} q_{i,m}."""
    q = df[["q_" + m for m in MAKRO]].to_numpy()
    terkecil = math.inf
    for akg in AKG.values():
        w = 3.0 / np.array(akg, dtype=float)            # w = 1 / (AKG/3)
        terkecil = min(terkecil, float((q * w).sum(axis=1).min()))
    batas = 0.1 * terkecil
    print(f"Kontribusi satu langkah terkecil = {terkecil:.6f}; syarat epsilon < {batas:.3e}; "
          f"epsilon = {epsilon:.0e} -> {'OK' if epsilon < batas else 'TIDAK MEMENUHI'}")
    return epsilon < batas


# ---------------------------------------------------------------------------
# Algoritma 2 - RekomendasiPiring
# ---------------------------------------------------------------------------

def piring_awal(df, bawaan, deteksi, varian=None, item_tambahan=None):
    """Langkah 1: memetakan kelas terdeteksi ke varian bawaan, lalu menerapkan koreksi.

    deteksi       : {kelas: jumlah dalam satuan}, hasil deteksi yang sudah dikoreksi jumlahnya
    varian        : {kelas: kode_tkpi}, mengganti varian bawaan (mis. ayam dada -> paha)
    item_tambahan : {kode_tkpi: jumlah}, item yang ditambahkan langsung per varian
    """
    varian = varian or {}
    n0 = pd.Series(0.0, index=df.index)
    for k, jumlah in deteksi.items():
        if k not in bawaan:
            raise KeyError(f"Kelas '{k}' tidak ada di dataset.")
        kode = varian.get(k, bawaan[k])
        if df.at[kode, "kelas"] != k:
            raise ValueError(f"Varian {kode} bukan milik kelas '{k}'.")
        n0[kode] += float(jumlah)
    for kode, jumlah in (item_tambahan or {}).items():
        n0[kode] += float(jumlah)

    y0 = n0 / df["langkah_opt"]                                   # Pers. (2)
    if not np.allclose(y0, np.round(y0)):
        salah = y0[~np.isclose(y0, np.round(y0))].index.tolist()
        raise ValueError(f"Jumlah tidak sesuai kelipatan langkah_opt untuk: {salah}")
    return n0, np.round(y0).astype(int)


def rekomendasi_piring(df, n0, y0, profil=None, delta=DELTA, epsilon=EPSILON, u_kelas=None,
                       akg=None):
    """Langkah 2-4: target, bobot, MILP (Pers. 8-15), dan keluaran (Pers. 16-18).

    akg   : (protein, lemak, karbohidrat) dalam g/hari. Jika diisi, `profil` diabaikan.
    profil: (jenis kelamin, kelompok umur) untuk mengambil AKG dari tabel jika `akg` kosong.
    """
    u_kelas = u_kelas or U_KELAS
    item = df.index.tolist(); n = len(item)
    l = df["langkah_opt"].to_numpy(float)
    q = df[["q_" + m for m in MAKRO]].to_numpy(float)              # n x 3
    y0v = y0.reindex(item).to_numpy(int)

    # Langkah 2 - target dan bobot (Pers. 3-4)
    if akg is not None:
        akg_harian = tuple(float(v) for v in akg)
        if len(akg_harian) != 3 or min(akg_harian) <= 0:
            raise ValueError("akg harus berisi 3 angka positif: (protein, lemak, karbohidrat).")
    else:
        if profil not in AKG:
            raise KeyError(f"Profil {profil} tidak ada di tabel AKG.")
        akg_harian = AKG[profil]
    T = np.array(akg_harian, dtype=float) / 3.0
    w = 1.0 / T

    # Batas bawah (Pers. 5) dan batas atas efektif per kelas (Pers. 6)
    L = np.where(df["kelas"].isin(KELAS_DILINDUNGI), y0v, 0)
    kelas = list(dict.fromkeys(df["kelas"]))
    Ubar = {k: max(u_kelas[k], float(n0[df["kelas"] == k].sum())) for k in kelas}

    # Urutan variabel: x (n) | p (n) | r (n) | d+ (3) | d- (3)
    ix, ip, ir, idp, idm = 0, n, 2 * n, 3 * n, 3 * n + 3
    N = 3 * n + 6
    c = np.zeros(N)
    c[idp:idp + 3] = w; c[idm:idm + 3] = w                          # Pers. (8)
    c[ip:ip + n] = epsilon; c[ir:ir + n] = epsilon

    A, lo, hi = [], [], []
    for j in range(3):                                            # Pers. (9) kendala tujuan
        a = np.zeros(N); a[ix:ix + n] = q[:, j]; a[idm + j] = 1; a[idp + j] = -1
        A.append(a); lo.append(T[j]); hi.append(T[j])
    for i in range(n):                                            # Pers. (10)
        a = np.zeros(N); a[ix + i] = 1; a[ip + i] = -1; a[ir + i] = 1
        A.append(a); lo.append(y0v[i]); hi.append(y0v[i])
    a = np.zeros(N); a[ip:ip + n] = 1; a[ir:ir + n] = 1               # Pers. (11)
    A.append(a); lo.append(0); hi.append(delta)
    for k in kelas:                                               # Pers. (13)
        a = np.zeros(N); mask = (df["kelas"] == k).to_numpy()
        a[ix:ix + n][mask] = l[mask]
        A.append(a); lo.append(0); hi.append(Ubar[k])

    lb = np.zeros(N); ub = np.full(N, np.inf)
    lb[ix:ix + n] = L                                              # Pers. (12)
    integrality = np.zeros(N); integrality[:3 * n] = 1               # Pers. (14)-(15)

    res = milp(c, constraints=LinearConstraint(np.array(A), lo, hi),
               integrality=integrality, bounds=Bounds(lb, ub),
               options={"time_limit": 30})
    if res.status != 0:
        raise RuntimeError(f"Solver gagal: {res.message}")

    x = np.round(res.x[ix:ix + n]).astype(int)
    p = np.round(res.x[ip:ip + n]).astype(int)
    r = np.round(res.x[ir:ir + n]).astype(int)

    # Langkah 4 - keluaran
    dn = (x - y0v) * l                                             # Pers. (16)
    G_awal = q.T @ y0v                                             # Pers. (17)
    G_rek = q.T @ x
    perubahan = pd.DataFrame({
        "kelas": df["kelas"], "nama_tkpi": df["nama_tkpi"], "satuan": df["satuan"],
        "awal": y0v * l, "rekomendasi": x * l, "perubahan": dn,
    })[dn != 0]
    gizi = pd.DataFrame({
        "target_g": T, "awal_g": G_awal, "rekomendasi_g": G_rek,
        "selisih_awal_%": (G_awal - T) / T * 100,                  # Pers. (18)
        "selisih_rekomendasi_%": (G_rek - T) / T * 100,
    }, index=MAKRO)
    Z_awal = float(w @ np.abs(G_awal - T))
    return {"profil": profil, "akg_harian": akg_harian,
            "perubahan": perubahan, "gizi": gizi,
            "Z": float(res.fun), "Z_awal": Z_awal, "jumlah_langkah": int(p.sum() + r.sum()),
            "x": pd.Series(x, index=item), "y0": pd.Series(y0v, index=item)}


# ---------------------------------------------------------------------------
# Algoritma 3 - TampilkanHasil
# ---------------------------------------------------------------------------

def _angka(v):
    v = abs(float(v))
    if math.isclose(v, 0.5): return "½"
    if math.isclose(v % 1, 0.5): return f"{int(v)}½"
    return f"{v:g}"


def tampilkan_hasil(hasil):
    if hasil["profil"]:
        jk, umur = hasil["profil"]
        print(f"Profil: {jk}, {umur} tahun (target = 1/3 AKG harian)")
    else:
        print(f"AKG harian: {hasil['akg_harian']} (target = 1/3 AKG harian)")
    print("-" * 72)
    if hasil["perubahan"].empty:
        print("Isi piring sudah paling mendekati target. Tidak ada perubahan yang disarankan.")
    else:
        print("Rekomendasi penyesuaian:")
        for kode, b in hasil["perubahan"].sort_values("perubahan", ascending=False).iterrows():
            aksi = "tambah" if b["perubahan"] > 0 else "kurangi"
            print(f"  - {aksi} {_angka(b['perubahan'])} {b['satuan']} {b['kelas']} "
                  f"({b['nama_tkpi']}, {kode})")
        print(f"  Jumlah langkah perubahan: {hasil['jumlah_langkah']} dari maksimal {DELTA}")
    print()
    print(hasil["gizi"].round(1).to_string())
    print()
    print(f"Fungsi tujuan: awal = {hasil['Z_awal']:.4f} -> rekomendasi = {hasil['Z']:.4f}")


# ---------------------------------------------------------------------------
# Antarmuka untuk pipeline dan API
# ---------------------------------------------------------------------------

def bulatkan(nilai, digit=1):
    """Pembulatan setara pandas/numpy .round (round half to even).

    Dipakai pada seluruh keluaran agar konsisten dengan tabel hasil di notebook,
    misalnya 33,45 menjadi 33,4.
    """
    return float(np.round(round(float(nilai), 6), digit))


def load_optimization_data(path):
    """Membaca dataset optimasi. Mengembalikan (df, bawaan)."""
    return siapkan_data(path)


def build_suggestions(hasil, bawaan=None):
    """Mengubah tabel perubahan menjadi daftar saran.

    Urutan: tambah, lalu kurangi. Jika item yang disarankan bukan varian bawaan
    kelasnya, nama varian ditambahkan pada teks saran.
    """
    saran = []
    for kode, b in hasil["perubahan"].sort_values("perubahan", ascending=False).iterrows():
        aksi = "tambah" if b["perubahan"] > 0 else "kurangi"
        jumlah = abs(float(b["perubahan"]))
        saran.append({
            "aksi": aksi,
            "kelas": b["kelas"],
            "kode_tkpi": kode,
            "nama_tkpi": b["nama_tkpi"],
            "jumlah": jumlah,
            "satuan": b["satuan"],
            "teks": f"{aksi} {_angka(jumlah)} {b['satuan']} {b['kelas']}"
                    + (f" ({b['nama_tkpi']})" if bawaan and bawaan.get(b["kelas"]) != kode else ""),
        })
    return saran


def result_to_dict(hasil, bawaan=None):
    """Mengubah hasil `rekomendasi_piring` (DataFrame, numpy) menjadi dict."""
    gizi = {}
    for m, b in hasil["gizi"].iterrows():
        gizi[m] = {
            "target_g": bulatkan(b["target_g"]),
            "awal_g": bulatkan(b["awal_g"]),
            "rekomendasi_g": bulatkan(b["rekomendasi_g"]),
            "selisih_awal_persen": bulatkan(b["selisih_awal_%"]),
            "selisih_rekomendasi_persen": bulatkan(b["selisih_rekomendasi_%"]),
        }
    return {
        "saran": build_suggestions(hasil, bawaan),
        "gizi": gizi,
        "jumlah_langkah": hasil["jumlah_langkah"],
        "maksimal_langkah": DELTA,
        "fungsi_tujuan_awal": bulatkan(hasil["Z_awal"], 4),
        "fungsi_tujuan_rekomendasi": bulatkan(hasil["Z"], 4),
    }


def recommend_plate(df, bawaan, plate, akg=None, profile=None, variants=None, extra_items=None):
    """Menjalankan optimasi untuk piring yang sudah dikoreksi dan mengembalikan dict.

    plate       : {kelas: jumlah}, mis. {"nasi putih": 1, "tempe goreng": 2}
    akg         : (protein, lemak, karbohidrat) AKG harian, g/hari
    profile     : (jenis kelamin, kelompok umur), dipakai kalau akg kosong
    variants    : {kelas: kode_tkpi}, mis. {"ayam goreng": "FP0030"} untuk paha
    extra_items : {kode_tkpi: jumlah}, item tambahan per varian
    """
    if akg is None and profile is None:
        raise ValueError("Isi salah satu: akg atau profile (jenis kelamin, kelompok umur).")
    n0, y0 = piring_awal(df, bawaan, plate, variants, extra_items)
    hasil = rekomendasi_piring(df, n0, y0, profil=profile, akg=akg)
    return result_to_dict(hasil, bawaan)
