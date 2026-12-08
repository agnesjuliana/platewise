"""
Koreksi pengguna, estimasi gizi, dan daftar menu.

Alur: deteksi -> koreksi -> estimasi -> optimasi.
Estimasi dihitung dari piring yang sudah dikoreksi pengguna.

Rumus estimasi:
    gizi item = jumlah x (berat 1 satuan / 100) x gizi per 100 g (TKPI)

Tabel gizi `data/optimization_dataset.xlsx` dipakai bersama oleh estimasi dan
optimasi, sehingga nilai piring awal pada estimasi sama dengan nilai awal pada
optimasi.
"""

from .detection import COUNTABLE_CLASSES
from .optimization import U_KELAS, KELAS_DILINDUNGI, bulatkan, piring_awal

NUTRIENT_COLUMNS = {
    "energi_kkal": "energi_kkal",
    "protein_g": "protein_g",
    "lemak_g": "lemak_g",
    "karbohidrat_g": "karbo_g",
}

# Kelas yang tidak bisa dideteksi YOLO, hanya lewat input manual pengguna
MANUAL_ONLY_CLASSES = {"sayur bening", "tumis kangkung", "sayur lodeh", "timun"}


def apply_corrections(plate, changes=None):
    """Menggabungkan hasil deteksi dengan koreksi pengguna.

    plate   : {kelas: jumlah} dari detect_plate
    changes : {kelas: jumlah_baru}; jumlah 0 berarti lauk itu dihapus,
              kelas yang belum ada berarti ditambahkan (mis. tahu terlewat, sayur)
    Hasil   : piring baru {kelas: jumlah}. `plate` asli tidak diubah.
    """
    hasil = dict(plate)
    for kelas, jumlah in (changes or {}).items():
        jumlah = float(jumlah)
        if jumlah < 0:
            raise ValueError(f"Jumlah {kelas} tidak boleh negatif.")
        if jumlah == 0:
            hasil.pop(kelas, None)
        else:
            hasil[kelas] = int(jumlah) if jumlah.is_integer() else jumlah
    return hasil


def estimate_nutrition(df, bawaan, plate, variants=None, extra_items=None):
    """Menghitung gizi per item dan total dari piring yang SUDAH dikoreksi.

    df, bawaan  : hasil `load_optimization_data`
    plate       : {kelas: jumlah}
    variants    : {kelas: kode_tkpi}, mis. {"ayam goreng": "FP0030"} untuk paha
    extra_items : {kode_tkpi: jumlah}, item tambahan per varian

    Hasil (dict):
        items : rincian per item (kelas, kode, nama, jumlah, satuan, berat, gizi)
        total : jumlah energi, protein, lemak, karbohidrat satu piring
    Validasi isi piring (kelas dikenal, nasi kelipatan ½, varian sesuai kelas)
    memakai `piring_awal` agar aturannya sama dengan optimasi.
    """
    n0, _ = piring_awal(df, bawaan, plate, variants, extra_items)

    items = []
    total = {k: 0.0 for k in NUTRIENT_COLUMNS}
    for kode, jumlah in n0[n0 > 0].items():
        b = df.loc[kode]
        berat = float(jumlah) * float(b["berat_g"])
        baris = {
            "kelas": b["kelas"],
            "kode_tkpi": kode,
            "nama_tkpi": b["nama_tkpi"],
            "jumlah": float(jumlah),
            "satuan": b["satuan"],
            "berat_g": bulatkan(berat),
        }
        for kunci, kolom in NUTRIENT_COLUMNS.items():
            nilai = berat / 100 * float(b[kolom])
            baris[kunci] = bulatkan(nilai)
            total[kunci] += nilai
        items.append(baris)

    return {"items": items, "total": {k: bulatkan(v) for k, v in total.items()}}


def build_menu(df, bawaan):
    """Daftar makanan beserta varian dan batasnya, untuk endpoint /menu."""
    menu = []
    for kelas, grup in df.groupby("kelas", sort=False):
        menu.append({
            "kelas": kelas,
            "satuan": grup["satuan"].iloc[0],
            "langkah": float(grup["langkah_opt"].iloc[0]),     # nasi 0,5; lainnya 1
            "batas_atas": U_KELAS[kelas],
            "bisa_dideteksi": kelas not in MANUAL_ONLY_CLASSES,
            "dihitung_per_potong": kelas in COUNTABLE_CLASSES,
            "tidak_boleh_dikurangi": kelas in KELAS_DILINDUNGI,
            "varian": [
                {"kode_tkpi": kode, "nama_tkpi": b["nama_tkpi"], "bawaan": kode == bawaan[kelas]}
                for kode, b in grup.iterrows()
            ],
        })
    return menu
