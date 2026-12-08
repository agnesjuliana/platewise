"""
Pipeline PlateWise yang menghubungkan deteksi, estimasi gizi, dan optimasi.

Alur: deteksi -> koreksi -> estimasi -> optimasi.
Koreksi dilakukan pengguna di aplikasi web, sehingga pipeline dibagi menjadi
tiga method yang masing-masing dipakai oleh satu endpoint:

    PlateWise.detect(foto)            -> /deteksi
    PlateWise.recommend(piring, akg)  -> /rekomendasi (estimasi + optimasi)
    PlateWise.menu()                  -> /menu

Model YOLO dan tabel gizi dimuat sekali saat objek dibuat.
Seluruh keluaran berupa dict/list sehingga dapat langsung diserialisasi ke JSON.
Pipeline tidak menyimpan data.
"""

import base64
import io
from pathlib import Path

from PIL import Image

from .detection import CONF_THRESHOLD, detect_plate, load_detector
from .nutrition import build_menu, estimate_nutrition
from .optimization import load_optimization_data, recommend_plate


class InputError(ValueError):
    """Kesalahan pada isi permintaan. Pesannya dapat ditampilkan ke pengguna."""


def _to_pil(image):
    """Mengubah path, bytes, PIL.Image, atau array numpy menjadi PIL.Image RGB."""
    if isinstance(image, (bytes, bytearray)):
        try:
            return Image.open(io.BytesIO(image)).convert("RGB")
        except Exception as e:
            raise InputError("File yang dikirim bukan gambar yang bisa dibaca.") from e
    if isinstance(image, (str, Path)):
        return Image.open(image).convert("RGB")
    if isinstance(image, Image.Image):
        return image.convert("RGB")
    return Image.fromarray(image).convert("RGB")


def _to_base64_jpeg(rgb_array, quality=85):
    """Mengubah gambar berkotak (numpy RGB) menjadi string base64 JPEG."""
    buffer = io.BytesIO()
    Image.fromarray(rgb_array.astype("uint8")).save(buffer, format="JPEG", quality=quality)
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _read_akg(akg_harian):
    """Membaca AKG harian dari dict {"protein", "lemak", "karbohidrat"} atau tuple."""
    if akg_harian is None:
        return None
    if isinstance(akg_harian, dict):
        try:
            return (akg_harian["protein"], akg_harian["lemak"], akg_harian["karbohidrat"])
        except KeyError as e:
            raise InputError(f"akg_harian harus berisi protein, lemak, dan karbohidrat (kurang: {e}).") from e
    return tuple(akg_harian)


class PlateWise:
    """Memuat model dan data, lalu menyediakan deteksi, rekomendasi, dan menu."""

    def __init__(self, base_dir, conf=CONF_THRESHOLD):
        base = Path(base_dir)
        self.conf = conf
        self.model = load_detector(base / "models" / "best.pt")
        self.df, self.bawaan = load_optimization_data(base / "data" / "optimization_dataset.xlsx")

    def detect(self, image, include_image=True):
        """Mendeteksi lauk dari foto. Hasilnya dikoreksi pengguna sebelum rekomendasi.

        `gizi_pratinjau` dihitung dari hasil deteksi sebelum koreksi. Estimasi
        akhir dihitung di `recommend` dari piring yang sudah dikoreksi.
        """
        foto = _to_pil(image)
        hasil = detect_plate(self.model, foto, conf=self.conf, return_image=include_image)
        pratinjau = estimate_nutrition(self.df, self.bawaan, hasil["plate"])
        return {
            "piring": hasil["plate"],
            "lauk": hasil["items"],
            "kotak": hasil["boxes"],
            "gizi_pratinjau": pratinjau,
            "ambang_confidence": self.conf,
            "ada_lauk_terdeteksi": bool(hasil["plate"]),
            "gambar_base64": _to_base64_jpeg(hasil["image"]) if include_image else None,
        }

    def recommend(self, plate, akg_harian=None, profile=None, variants=None, extra_items=None):
        """Menghitung estimasi gizi dan rekomendasi dari piring yang sudah dikoreksi.

        plate      : {kelas: jumlah}, termasuk item yang ditambahkan manual
        akg_harian : AKG harian pengguna (g/hari); target satu kali makan = 1/3 AKG
        profile    : (jenis kelamin, kelompok umur), dipakai jika akg_harian kosong
        variants   : {kelas: kode_tkpi}, mis. {"ayam goreng": "FP0030"} untuk paha
        """
        akg = _read_akg(akg_harian)
        try:
            estimasi = estimate_nutrition(self.df, self.bawaan, plate, variants, extra_items)
            rekomendasi = recommend_plate(self.df, self.bawaan, plate, akg=akg, profile=profile,
                                          variants=variants, extra_items=extra_items)
        except (KeyError, ValueError) as e:
            raise InputError(str(e).strip("'\"")) from e
        return {
            "piring": plate,
            "varian": variants or {},
            "estimasi": estimasi,
            "rekomendasi": rekomendasi,
        }

    def menu(self):
        """Daftar makanan beserta varian untuk pilihan koreksi."""
        return build_menu(self.df, self.bawaan)
