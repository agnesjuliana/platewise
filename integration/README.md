# PlateWise: Integrasi Model dan API

Modul ini menggabungkan deteksi lauk (YOLOv8s), estimasi gizi berbasis TKPI, dan optimasi isi piring (MIGP) dalam satu alur, lalu menyediakannya sebagai REST API untuk aplikasi web.

Alur pemrosesan: deteksi, koreksi pengguna, estimasi gizi, optimasi.

## Struktur folder

```
integration/
├── app.py                          REST API (FastAPI)
├── requirements.txt
├── models/
│   └── best.pt                     Bobot YOLOv8s (run yolov8s_strat)
├── data/
│   └── optimization_dataset.xlsx   Tabel gizi TKPI dan parameter optimasi
├── platewise/
│   ├── detection.py                Deteksi lauk dan aturan hitung porsi
│   ├── nutrition.py                Koreksi pengguna, estimasi gizi, daftar menu
│   ├── optimization.py             Model optimasi MIGP
│   └── pipeline.py                 Kelas PlateWise sebagai penghubung ketiga modul
├── references/
│   └── plate_optimization.ipynb    Notebook acuan model optimasi
├── sample_images/                  Contoh foto dari data validasi untuk uji endpoint
├── 00_setup_integration.ipynb      Persiapan folder di Google Colab
├── 01_demo_integration.ipynb       Demo alur lengkap dari foto sampai saran
├── test_detection.ipynb            Uji modul deteksi dan estimasi gizi
└── test_optimization.ipynb         Uji modul optimasi
```

Notebook dijalankan di Google Colab dan tidak diperlukan untuk menjalankan API.

## Kebutuhan

- Python 3.10 sampai 3.12
- Tidak memerlukan GPU

## Instalasi

Windows (Command Prompt):

```
cd C:\platewise\integration
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

macOS (Terminal):

```
cd ~/platewise/integration
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Pada Windows, pastikan opsi "Add python.exe to PATH" dicentang saat memasang Python.

## Menjalankan API

```
uvicorn app:app --port 8000
```

API berjalan di `http://localhost:8000`. Dokumentasi interaktif tersedia di `http://localhost:8000/docs` dan dapat dipakai untuk mencoba setiap endpoint tanpa aplikasi web.

## Endpoint

| Metode | Path | Fungsi |
| --- | --- | --- |
| GET | `/menu` | Daftar 14 makanan beserta varian dan satuannya |
| POST | `/deteksi` | Mendeteksi lauk dari foto piring (form-data, field `foto`) |
| POST | `/rekomendasi` | Menghitung estimasi gizi dan saran penyesuaian dari piring yang sudah dikoreksi |

Format permintaan dan respons dijelaskan pada dokumen Format Data API PlateWise.

## Catatan

- API bersifat stateless. Data pengguna, tabel AKG, dan riwayat disimpan di sisi aplikasi web.
- CORS diizinkan untuk `http://localhost:3000`. Ubah `WEBSITE_ORIGINS` di `app.py` jika port aplikasi web berbeda.
- Setelah mengubah file Python, hentikan API (Ctrl + C) lalu jalankan kembali.
