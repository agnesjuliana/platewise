/*
  Warnings:

  - You are about to drop the column `ambang_confidence` on the `meals` table. All the data in the column will be lost.
  - You are about to drop the column `detection_raw` on the `meals` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `meals` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `meals` table. All the data in the column will be lost.
  - You are about to drop the column `diterapkan` on the `recommendation_steps` table. All the data in the column will be lost.
  - You are about to drop the column `raw` on the `recommendations` table. All the data in the column will be lost.
  - You are about to drop the `meal_detections` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `meal_type` on table `meals` required. This step will fail if there are existing NULL values in that column.
  - Made the column `total_energi_kkal` on table `meals` required. This step will fail if there are existing NULL values in that column.
  - Made the column `total_protein_g` on table `meals` required. This step will fail if there are existing NULL values in that column.
  - Made the column `total_lemak_g` on table `meals` required. This step will fail if there are existing NULL values in that column.
  - Made the column `total_karbohidrat_g` on table `meals` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `total_energi_kkal` to the `recommendations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_karbohidrat_g` to the `recommendations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_lemak_g` to the `recommendations` table without a default value. This is not possible if the table is not empty.
  - Added the required column `total_protein_g` to the `recommendations` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "meal_detections" DROP CONSTRAINT "meal_detections_meal_id_fkey";

-- AlterTable
ALTER TABLE "meals" DROP COLUMN "ambang_confidence",
DROP COLUMN "detection_raw",
DROP COLUMN "status",
DROP COLUMN "updated_at",
ALTER COLUMN "meal_type" SET NOT NULL,
ALTER COLUMN "total_energi_kkal" SET NOT NULL,
ALTER COLUMN "total_protein_g" SET NOT NULL,
ALTER COLUMN "total_lemak_g" SET NOT NULL,
ALTER COLUMN "total_karbohidrat_g" SET NOT NULL;

-- AlterTable
ALTER TABLE "recommendation_steps" DROP COLUMN "diterapkan";

-- AlterTable
ALTER TABLE "recommendations" DROP COLUMN "raw",
ADD COLUMN     "total_energi_kkal" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "total_karbohidrat_g" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "total_lemak_g" DOUBLE PRECISION NOT NULL,
ADD COLUMN     "total_protein_g" DOUBLE PRECISION NOT NULL;

-- DropTable
DROP TABLE "meal_detections";

-- DropEnum
DROP TYPE "MealStatus";

-- CreateTable
CREATE TABLE "recommendation_items" (
    "id" SERIAL NOT NULL,
    "recommendation_id" TEXT NOT NULL,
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

    CONSTRAINT "recommendation_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "recommendation_items" ADD CONSTRAINT "recommendation_items_recommendation_id_fkey" FOREIGN KEY ("recommendation_id") REFERENCES "recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
