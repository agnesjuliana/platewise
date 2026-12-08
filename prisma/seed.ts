/**
 * Seeder awal PlateWise.
 * Jalankan: npx prisma db seed  (atau npm run db:seed)
 *
 * - Tabel AKG (Permenkes No. 28 Tahun 2019), sama dengan integration/platewise/optimization.py
 * - Menu 14 makanan dan varian TKPI (dari contoh-json/contoh_menu.json, format GET /menu)
 * - User tes: test@platewise.dev / platewise123
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Sex } from "../src/generated/prisma/client";
import menu from "./seed-data/menu.json";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

// (protein, lemak, karbohidrat) g/orang/hari
const AKG: [Sex, string, number, number, number][] = [
  ["LAKI_LAKI", "10-12", 50, 65, 300], ["PEREMPUAN", "10-12", 55, 65, 280],
  ["LAKI_LAKI", "13-15", 70, 80, 350], ["PEREMPUAN", "13-15", 65, 70, 300],
  ["LAKI_LAKI", "16-18", 75, 85, 400], ["PEREMPUAN", "16-18", 65, 70, 300],
  ["LAKI_LAKI", "19-29", 65, 75, 430], ["PEREMPUAN", "19-29", 60, 65, 360],
  ["LAKI_LAKI", "30-49", 65, 70, 415], ["PEREMPUAN", "30-49", 60, 60, 340],
  ["LAKI_LAKI", "50-64", 65, 60, 340], ["PEREMPUAN", "50-64", 60, 50, 280],
  ["LAKI_LAKI", "65-80", 64, 50, 275], ["PEREMPUAN", "65-80", 58, 45, 230],
  ["LAKI_LAKI", "80+", 64, 45, 235], ["PEREMPUAN", "80+", 58, 40, 200],
];

type MenuItem = {
  kelas: string; satuan: string; langkah: number; batas_atas: number;
  bisa_dideteksi: boolean; dihitung_per_potong: boolean; tidak_boleh_dikurangi: boolean;
  varian: { kode_tkpi: string; nama_tkpi: string; bawaan: boolean }[];
};

export const TEST_USER = { email: "test@platewise.dev", password: "platewise123", name: "Pengguna Tes" };

async function main() {
  for (const [sex, ageGroup, protein, lemak, karbohidrat] of AKG) {
    await db.akgReference.upsert({
      where: { sex_ageGroup: { sex, ageGroup } },
      update: { protein, lemak, karbohidrat },
      create: { sex, ageGroup, protein, lemak, karbohidrat },
    });
  }
  console.log(`AKG: ${AKG.length} baris`);

  for (const m of menu as MenuItem[]) {
    const data = {
      satuan: m.satuan, langkah: m.langkah, batasAtas: m.batas_atas, bisaDideteksi: m.bisa_dideteksi,
      dihitungPerPotong: m.dihitung_per_potong, tidakBolehDikurangi: m.tidak_boleh_dikurangi,
    };
    const food = await db.food.upsert({ where: { kelas: m.kelas }, update: data, create: { kelas: m.kelas, ...data } });
    for (const v of m.varian) {
      await db.foodVariant.upsert({
        where: { foodId_kodeTkpi: { foodId: food.id, kodeTkpi: v.kode_tkpi } },
        update: { namaTkpi: v.nama_tkpi, isDefault: v.bawaan },
        create: { foodId: food.id, kodeTkpi: v.kode_tkpi, namaTkpi: v.nama_tkpi, isDefault: v.bawaan },
      });
    }
  }
  console.log(`Menu: ${menu.length} makanan`);

  const passwordHash = await bcrypt.hash(TEST_USER.password, 10);
  const user = await db.user.upsert({
    where: { email: TEST_USER.email },
    update: {},
    create: { email: TEST_USER.email, name: TEST_USER.name, passwordHash },
  });
  await db.profile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id, sex: "PEREMPUAN", birthDate: new Date("2003-05-17"), ageGroup: "19-29",
      akgProtein: 60, akgLemak: 65, akgKarbohidrat: 360, akgSource: "TABEL",
    },
  });
  console.log(`User tes: ${TEST_USER.email}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => db.$disconnect());
