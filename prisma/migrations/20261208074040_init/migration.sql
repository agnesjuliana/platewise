-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- CreateEnum
CREATE TYPE "AkgSource" AS ENUM ('TABEL', 'MANUAL');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('SARAPAN', 'MAKAN_SIANG', 'MAKAN_MALAM', 'SELINGAN');

-- CreateEnum
CREATE TYPE "MealStatus" AS ENUM ('DRAFT', 'SAVED');

-- CreateEnum
CREATE TYPE "ItemSource" AS ENUM ('TERDETEKSI', 'DIKOREKSI', 'MANUAL');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profiles" (
    "user_id" TEXT NOT NULL,
    "sex" "Sex",
    "birth_date" DATE,
    "age_group" TEXT,
    "akg_protein" DOUBLE PRECISION NOT NULL,
    "akg_lemak" DOUBLE PRECISION NOT NULL,
    "akg_karbohidrat" DOUBLE PRECISION NOT NULL,
    "akg_source" "AkgSource" NOT NULL DEFAULT 'TABEL',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "akg_references" (
    "id" SERIAL NOT NULL,
    "sex" "Sex" NOT NULL,
    "age_group" TEXT NOT NULL,
    "protein" DOUBLE PRECISION NOT NULL,
    "lemak" DOUBLE PRECISION NOT NULL,
    "karbohidrat" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "akg_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foods" (
    "id" SERIAL NOT NULL,
    "kelas" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "langkah" DOUBLE PRECISION NOT NULL,
    "batas_atas" DOUBLE PRECISION NOT NULL,
    "bisa_dideteksi" BOOLEAN NOT NULL,
    "dihitung_per_potong" BOOLEAN NOT NULL,
    "tidak_boleh_dikurangi" BOOLEAN NOT NULL,

    CONSTRAINT "foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_variants" (
    "id" SERIAL NOT NULL,
    "food_id" INTEGER NOT NULL,
    "kode_tkpi" TEXT NOT NULL,
    "nama_tkpi" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "food_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meals" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "meal_type" "MealType",
    "status" "MealStatus" NOT NULL DEFAULT 'DRAFT',
    "eaten_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "photo_path" TEXT,
    "ambang_confidence" DOUBLE PRECISION,
    "detection_raw" JSONB,
    "total_energi_kkal" DOUBLE PRECISION,
    "total_protein_g" DOUBLE PRECISION,
    "total_lemak_g" DOUBLE PRECISION,
    "total_karbohidrat_g" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_detections" (
    "id" SERIAL NOT NULL,
    "meal_id" TEXT NOT NULL,
    "kelas" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "x1" DOUBLE PRECISION NOT NULL,
    "y1" DOUBLE PRECISION NOT NULL,
    "x2" DOUBLE PRECISION NOT NULL,
    "y2" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "meal_detections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_items" (
    "id" SERIAL NOT NULL,
    "meal_id" TEXT NOT NULL,
    "kelas" TEXT NOT NULL,
    "kode_tkpi" TEXT,
    "nama_tkpi" TEXT,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "satuan" TEXT,
    "berat_g" DOUBLE PRECISION,
    "energi_kkal" DOUBLE PRECISION,
    "protein_g" DOUBLE PRECISION,
    "lemak_g" DOUBLE PRECISION,
    "karbohidrat_g" DOUBLE PRECISION,
    "source" "ItemSource" NOT NULL DEFAULT 'TERDETEKSI',

    CONSTRAINT "meal_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendations" (
    "id" TEXT NOT NULL,
    "meal_id" TEXT NOT NULL,
    "akg_protein" DOUBLE PRECISION NOT NULL,
    "akg_lemak" DOUBLE PRECISION NOT NULL,
    "akg_karbohidrat" DOUBLE PRECISION NOT NULL,
    "gizi" JSONB NOT NULL,
    "jumlah_langkah" INTEGER NOT NULL,
    "maksimal_langkah" INTEGER NOT NULL,
    "fungsi_tujuan_awal" DOUBLE PRECISION,
    "fungsi_tujuan_rekomendasi" DOUBLE PRECISION,
    "raw" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recommendation_steps" (
    "id" SERIAL NOT NULL,
    "recommendation_id" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL,
    "aksi" TEXT NOT NULL,
    "kelas" TEXT NOT NULL,
    "kode_tkpi" TEXT,
    "nama_tkpi" TEXT,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "satuan" TEXT,
    "teks" TEXT NOT NULL,
    "diterapkan" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "recommendation_steps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "akg_references_sex_age_group_key" ON "akg_references"("sex", "age_group");

-- CreateIndex
CREATE UNIQUE INDEX "foods_kelas_key" ON "foods"("kelas");

-- CreateIndex
CREATE UNIQUE INDEX "food_variants_food_id_kode_tkpi_key" ON "food_variants"("food_id", "kode_tkpi");

-- CreateIndex
CREATE INDEX "meals_user_id_eaten_at_idx" ON "meals"("user_id", "eaten_at");

-- CreateIndex
CREATE UNIQUE INDEX "meal_items_meal_id_kelas_key" ON "meal_items"("meal_id", "kelas");

-- CreateIndex
CREATE UNIQUE INDEX "recommendations_meal_id_key" ON "recommendations"("meal_id");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_variants" ADD CONSTRAINT "food_variants_food_id_fkey" FOREIGN KEY ("food_id") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meals" ADD CONSTRAINT "meals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_detections" ADD CONSTRAINT "meal_detections_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_items" ADD CONSTRAINT "meal_items_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recommendation_steps" ADD CONSTRAINT "recommendation_steps_recommendation_id_fkey" FOREIGN KEY ("recommendation_id") REFERENCES "recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
