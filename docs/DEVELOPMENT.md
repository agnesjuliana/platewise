# Catatan pengembangan PlateWise

Detail teknis yang dipindahkan dari README.

## Perintah yang sering dipakai

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server dev di http://localhost:3000 |
| `npm run build` lalu `npm start` | Build dan jalankan versi produksi |
| `npm run db:migrate` | Terapkan migrasi (dan buat migrasi baru kalau skema berubah) |
| `npm run db:seed` | Isi ulang data awal |
| `npm run db:studio` | Lihat isi database lewat Prisma Studio |
| `docker compose up -d --build ml` | Build ulang layanan ML setelah kode di `integration/` berubah |
| `docker compose logs -f ml` | Lihat log layanan ML |
| `docker compose down` | Matikan semua container (data DB tetap ada di volume `db-data`) |

## Mode produksi lokal

Web juga ikut berjalan di Docker:

```bash
docker compose --profile prod up -d --build
npx prisma migrate deploy        # sekali, dari laptop
```

## Kalau ada masalah

- **"Layanan ML tidak bisa dihubungi"** saat deteksi: cek `docker compose ps`. Container `ml` harus berstatus *healthy*. Setelah start, model butuh beberapa detik untuk dimuat.
- **Port 5432 atau 8000 sudah dipakai:** ubah `DB_PORT` atau `ML_PORT` di `.env`, dan sesuaikan `DATABASE_URL` atau `ML_API_URL`.
- **Error Prisma setelah `.env` atau skema berubah:** jalankan `npx prisma generate`, lalu restart `npm run dev`.

## API

Semua endpoint kecuali register, login, dan menu butuh login (cookie sesi Auth.js).

| Metode | Path | Fungsi |
| --- | --- | --- |
| POST | `/api/auth/register` | Daftar akun `{name, email, password}` |
| POST | `/api/auth/callback/credentials` | Login (bawaan Auth.js; dari klien pakai `signIn("credentials")`) |
| POST | `/api/auth/signout` | Logout (bawaan Auth.js) |
| GET | `/api/me` | User + profil gizi |
| PATCH | `/api/me` | Ubah nama `{name}` |
| PUT | `/api/profile` | `{sex, birthDate, akg?}`; AKG dihitung dari tabel kalau `akg` kosong |
| GET | `/api/akg` | Tabel AKG 2019 untuk pratinjau di form profil |
| GET | `/api/menu` | 14 makanan + varian |
| POST | `/api/scan` | Multipart `foto` → deteksi ML + `photoId`. Tidak disimpan ke DB |
| POST | `/api/plate/preview` | `{items:[{kelas, jumlah, kodeTkpi?}]}` → estimasi gizi, target ⅓ AKG, saran, dan piring versi rekomendasi |
| POST | `/api/meals` | Simpan piring final `{items, mealType, eatenAt?, photoId?}` beserta rekomendasinya |
| GET | `/api/meals` | Riwayat (`from`, `to`, `limit`, `cursor`) |
| GET | `/api/meals/:id` | Detail piring + rekomendasi |
| DELETE | `/api/meals/:id` | Hapus piring |
| GET | `/api/meals/:id/photo` | Foto piring |
| GET | `/api/dashboard` | Ringkasan `days` hari terakhir vs target ⅓ AKG |

## Struktur

- `docker-compose.yml`, `docker/` compose dan Dockerfile (`ml`, `web`)
- `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts` skema, migrasi, seeder
- `src/auth.ts` konfigurasi Auth.js (email + password, sesi JWT)
- `src/lib/` klien DB, klien ML, upload foto, AKG, alur piring
- `src/app/api/` route handler
- `src/app/page.tsx`, `src/components/` landing page (masih pakai dummy data di `src/lib/nutrition.ts`)
- `src/app/(app)/`, `src/app/onboarding/`, `src/components/app/` halaman aplikasi setelah login

Foto disimpan di `UPLOAD_DIR` (default `./uploads`), bukan di database.
