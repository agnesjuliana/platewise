// Tipe respons API yang dipakai komponen klien.
export type Makro = { protein: number; lemak: number; karbohidrat: number; energi?: number };
export type GiziItem = {
  kelas: string; kode_tkpi: string; nama_tkpi: string; jumlah: number; satuan: string;
  berat_g: number; energi_kkal: number; protein_g: number; lemak_g: number; karbohidrat_g: number;
};
export type GiziTotal = { energi_kkal: number; protein_g: number; lemak_g: number; karbohidrat_g: number };
export type Saran = { aksi: string; kelas: string; kode_tkpi?: string; nama_tkpi?: string; jumlah: number; satuan?: string; teks: string };

export type Food = {
  id: number; kelas: string; satuan: string; langkah: number; batasAtas: number;
  bisaDideteksi: boolean; dihitungPerPotong: boolean; tidakBolehDikurangi: boolean;
  variants: { id: number; kodeTkpi: string; namaTkpi: string; isDefault: boolean }[];
};

export type ScanResult = {
  photoId: string;
  piring: Record<string, number>;
  lauk: { kelas: string; jumlah: number; satuan: string; jumlah_kotak: number; confidence_min: number; confidence_max: number }[];
  gizi_pratinjau: { items: GiziItem[]; total: GiziTotal };
  ada_lauk_terdeteksi: boolean;
  gambar_base64: string | null;
};

export type PlateAnalysis = {
  akgHarian: Makro;
  target: Makro;
  estimasi: { items: GiziItem[]; total: GiziTotal };
  rekomendasi: { saran: Saran[]; jumlah_langkah: number; maksimal_langkah: number };
  piringRekomendasi: { items: GiziItem[]; total: GiziTotal };
};

export type MealType = "SARAPAN" | "MAKAN_SIANG" | "MAKAN_MALAM" | "SELINGAN";

export type DbItem = {
  id: number; kelas: string; kodeTkpi: string | null; namaTkpi: string | null; jumlah: number; satuan: string | null;
  beratG: number | null; energiKkal: number | null; proteinG: number | null; lemakG: number | null; karbohidratG: number | null;
  source?: "TERDETEKSI" | "DIKOREKSI" | "MANUAL";
};

export type Meal = {
  id: string; mealType: MealType; eatenAt: string; photoPath: string | null;
  totalEnergiKkal: number; totalProteinG: number; totalLemakG: number; totalKarbohidratG: number;
  items: DbItem[];
  recommendation: {
    akgProtein: number; akgLemak: number; akgKarbohidrat: number; jumlahLangkah: number; maksimalLangkah: number;
    totalEnergiKkal: number; totalProteinG: number; totalLemakG: number; totalKarbohidratG: number;
    steps: { id: number; urutan: number; aksi: string; kelas: string; jumlah: number; satuan: string | null; teks: string }[];
    items: DbItem[];
  } | null;
};

export type MealListItem = Omit<Meal, "recommendation" | "items"> & {
  items: { kelas: string; jumlah: number; satuan: string | null }[];
  recommendation: { jumlahLangkah: number } | null;
};

export type Profile = {
  sex: "LAKI_LAKI" | "PEREMPUAN" | null; birthDate: string | null; ageGroup: string | null;
  akgProtein: number; akgLemak: number; akgKarbohidrat: number; akgSource: "TABEL" | "MANUAL";
};
export type Me = { id: string; name: string; email: string; createdAt: string; profile: Profile | null };

export type Dashboard = {
  days: number;
  targetPerMakan: { proteinG: number; lemakG: number; karbohidratG: number } | null;
  jumlahPiring: number;
  rataRataPerMakan: { energiKkal: number; proteinG: number; lemakG: number; karbohidratG: number } | null;
  perHari: { tanggal: string; jumlahPiring: number; rataRataPerMakan: { energiKkal: number; proteinG: number; lemakG: number; karbohidratG: number } | null }[];
};
