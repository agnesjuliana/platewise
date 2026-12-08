# PlateWise

Pencatat makan untuk piring Indonesia. Foto piringmu, PlateWise mengenali lauknya, menghitung perkiraan gizinya, dan memberi saran kecil supaya makanmu lebih seimbang.

## Tentang aplikasi

- **Deteksi dari foto:** model YOLOv8s mengenali 10 lauk (ayam goreng, mi ayam, nasi putih, pempek, rendang, sambal, sate, soto, tahu goreng, tempe goreng). Sayur bening, tumis kangkung, sayur lodeh, dan timun bisa ditambah manual.
- **Koreksi:** jumlah dan varian bisa diubah sebelum disimpan.
- **Gizi dan saran:** dihitung dari TKPI dan dibandingkan dengan target sekali makan (⅓ AKG 2019 sesuai jenis kelamin dan umur), plus paling banyak 5 saran yang digabung jadi satu versi rekomendasi.
- **Riwayat dan pola makan:** setiap piring tersimpan di akun, dengan grafik harian dan mingguan.

Dibangun dengan Next.js 16, Auth.js, PostgreSQL + Prisma, dan layanan ML FastAPI (folder `integration/`).

> Alat bantu pencatatan pribadi, bukan alat diagnosis atau pengobatan. Semua angka gizinya perkiraan.

## Cara menjalankan

### Prasyarat

Install dulu:

| Tool | Versi | Untuk apa | Cek dengan |
| --- | --- | --- | --- |
| [Node.js](https://nodejs.org) (sudah termasuk npm) | 20 atau lebih baru (disarankan 24 LTS) | Menjalankan web Next.js | `node -v` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) (sudah termasuk Docker Compose v2) | Versi terbaru | Menjalankan PostgreSQL dan layanan ML | `docker compose version` |
| Git | Versi apa saja | Mengambil kode | `git --version` |

Tidak perlu install PostgreSQL, Python, atau PyTorch sendiri, karena semuanya sudah berjalan di dalam Docker. Siapkan ruang disk kosong sekitar 4 GB untuk image layanan ML, dan pastikan Docker Desktop sudah menyala sebelum menjalankan langkah di bawah. `openssl` (untuk membuat `AUTH_SECRET`) sudah tersedia di macOS dan Linux. Di Windows, pakai Git Bash.

### Langkah

```bash
cp .env.example .env              # isi AUTH_SECRET
docker compose up -d db ml        # database + layanan ML
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Buka http://localhost:3000 dan masuk dengan akun tes `test@platewise.dev` / `platewise123`, atau daftar akun baru. Foto contoh untuk dicoba ada di `integration/sample_images/`.

Perintah lain, API, dan struktur folder ada di [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).
