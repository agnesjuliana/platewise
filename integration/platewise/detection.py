"""
Deteksi lauk pada foto piring.

- Model  : YOLOv8s (`models/best.pt`, run yolov8s_strat)
- Ambang : confidence 0,456, ditentukan dari data validasi
- Aturan porsi:
    * tempe goreng, tahu goreng, ayam goreng dihitung per kotak (potong)
    * sambal dihitung 1 sendok, berapa pun jumlah kotaknya
    * kelas lain dihitung 1 porsi, karena anotasi dataset per piring/mangkuk

Model mengenal 10 kelas. Sayur bening, tumis kangkung, sayur lodeh, dan timun
tidak dapat dideteksi dan ditambahkan melalui koreksi pengguna.
"""

import collections

CONF_THRESHOLD = 0.456
IMAGE_SIZE = 640

# Kelas yang dihitung per potong (per kotak deteksi)
COUNTABLE_CLASSES = {"tempe goreng", "tahu goreng", "ayam goreng"}

# Satuan per kelas, sama dengan kolom `satuan` di optimization_dataset.xlsx
UNIT_PER_CLASS = {
    "tempe goreng": "potong", "tahu goreng": "potong", "ayam goreng": "potong",
    "sambal": "sendok",
    "nasi putih": "porsi", "mie ayam": "porsi", "pempek": "porsi",
    "rendang": "porsi", "sate": "porsi", "soto": "porsi",
}


def load_detector(model_path):
    """Memuat model YOLO. Dipanggil sekali saat aplikasi dimulai."""
    from ultralytics import YOLO   # impor lokal agar modul lain tidak bergantung pada ultralytics
    return YOLO(str(model_path))


def count_portions(class_names):
    """Mengubah daftar nama kelas dari kotak deteksi jadi jumlah per kelas.

    class_names : daftar nama kelas, satu per kotak, mis. ["tempe goreng", "tempe goreng", "nasi putih"]
    Hasil       : {kelas: jumlah dalam satuan}, mis. {"tempe goreng": 2, "nasi putih": 1}
    """
    kotak = collections.Counter(class_names)
    plate = {}
    for kelas, n in kotak.items():
        plate[kelas] = n if kelas in COUNTABLE_CLASSES else 1
    return plate


def detect_plate(model, image, conf=CONF_THRESHOLD, return_image=True):
    """Menjalankan YOLO pada satu foto piring.

    model        : hasil `load_detector`
    image        : alamat file, PIL.Image, atau array numpy (RGB)
    conf         : ambang confidence, bawaan 0,456
    return_image : kalau True, gambar dengan kotak deteksi ikut dikembalikan (array RGB)

    Hasil (dict):
        plate  : {kelas: jumlah}, masukan untuk koreksi pengguna
        items  : rincian per kelas (jumlah, satuan, banyak kotak, confidence min/max)
        boxes  : rincian per kotak (kelas, confidence, koordinat x1 y1 x2 y2 dalam piksel)
        image  : gambar berkotak (numpy RGB) atau None
    """
    r = model.predict(image, conf=conf, imgsz=IMAGE_SIZE, verbose=False)[0]

    boxes = []
    for cls, score, xyxy in zip(r.boxes.cls.tolist(), r.boxes.conf.tolist(), r.boxes.xyxy.tolist()):
        boxes.append({
            "kelas": model.names[int(cls)],
            "confidence": round(float(score), 3),
            "xyxy": [round(float(v), 1) for v in xyxy],
        })

    plate = count_portions([b["kelas"] for b in boxes])

    items = []
    for kelas in sorted(plate):
        skor = [b["confidence"] for b in boxes if b["kelas"] == kelas]
        items.append({
            "kelas": kelas,
            "jumlah": plate[kelas],
            "satuan": UNIT_PER_CLASS.get(kelas, "porsi"),
            "jumlah_kotak": len(skor),
            "confidence_min": min(skor),
            "confidence_max": max(skor),
        })

    # conf=False: kotak hanya diberi nama lauk, tanpa angka probabilitas
    annotated = r.plot(conf=False)[..., ::-1] if return_image else None   # plot() memberi BGR, dibalik ke RGB
    return {"plate": plate, "items": items, "boxes": boxes, "image": annotated}
