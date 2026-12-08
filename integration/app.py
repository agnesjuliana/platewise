"""
REST API PlateWise (FastAPI).

Endpoint:
    GET  /menu         -> daftar makanan dan varian untuk pilihan koreksi
    POST /deteksi      -> foto piring -> daftar lauk dan gambar berkotak
    POST /rekomendasi  -> piring terkoreksi + AKG harian -> estimasi gizi dan saran

API bersifat stateless. Data pengguna, AKG, dan riwayat disimpan oleh aplikasi web.

Menjalankan (dari folder `integration/`):
    uvicorn app:app --port 8000
Dokumentasi interaktif: http://localhost:8000/docs
"""

import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Dict, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from platewise.pipeline import InputError, PlateWise

BASE_DIR = Path(__file__).resolve().parent
WEBSITE_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]   # origin aplikasi web

platewise = None   # diinisialisasi saat startup


@asynccontextmanager
async def lifespan(app):
    """Memuat model YOLO dan tabel gizi saat startup."""
    global platewise
    t0 = time.perf_counter()
    platewise = PlateWise(BASE_DIR)
    print(f"[PlateWise] model dan data siap dalam {time.perf_counter() - t0:.1f} detik")
    yield


app = FastAPI(
    title="PlateWise API",
    description="Deteksi lauk, estimasi gizi, dan rekomendasi isi piring.",
    version="1.0",
    lifespan=lifespan,
)

# Mengizinkan aplikasi web memanggil API dari browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=WEBSITE_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class AkgHarian(BaseModel):
    """AKG harian pengguna dalam gram per hari."""
    protein: float = Field(..., gt=0, examples=[65])
    lemak: float = Field(..., gt=0, examples=[75])
    karbohidrat: float = Field(..., gt=0, examples=[430])


class PermintaanRekomendasi(BaseModel):
    """Isi permintaan POST /rekomendasi."""
    piring: Dict[str, float] = Field(
        ..., examples=[{"sambal": 1, "tempe goreng": 1, "ayam goreng": 1, "tahu goreng": 1, "timun": 2}])
    akg_harian: AkgHarian
    varian: Optional[Dict[str, str]] = Field(default=None, examples=[{}])


@app.get("/", summary="Cek API menyala")
def cek():
    return {"status": "ok", "dokumentasi": "/docs"}


@app.get("/menu", summary="Daftar 14 makanan dan variannya")
def menu():
    return platewise.menu()


@app.post("/deteksi", summary="Deteksi lauk dari foto piring")
async def deteksi(foto: UploadFile = File(..., description="Foto piring, JPG atau PNG")):
    isi = await foto.read()
    t0 = time.perf_counter()
    try:
        hasil = platewise.detect(isi)
    except InputError as e:
        raise HTTPException(status_code=400, detail=str(e))
    print(f"[PlateWise] /deteksi selesai dalam {time.perf_counter() - t0:.2f} detik")
    return hasil


@app.post("/rekomendasi", summary="Estimasi gizi dan saran dari piring yang sudah dikoreksi")
def rekomendasi(data: PermintaanRekomendasi):
    # Nilai bulat dikembalikan sebagai int (1, bukan 1.0)
    piring = {k: int(v) if float(v).is_integer() else v for k, v in data.piring.items()}
    try:
        return platewise.recommend(piring, akg_harian=data.akg_harian.model_dump(), variants=data.varian)
    except InputError as e:
        raise HTTPException(status_code=400, detail=str(e))
