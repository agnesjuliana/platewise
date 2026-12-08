import Link from "next/link";
import { cap, fmtJumlah, fmtTime, mealTypeLabel, num } from "@/lib/ui";
import type { MealListItem } from "@/lib/types";

/** Kartu ringkas satu piring di riwayat / beranda. */
export default function MealCard({ meal }: { meal: MealListItem }) {
  return (
    <Link className="meal-card" href={`/riwayat/${meal.id}`}>
      <div className="meal-thumb">
        {meal.photoPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/meals/${meal.id}/photo`} alt="" loading="lazy" />
        ) : (
          <svg viewBox="0 0 320 320" aria-hidden="true"><use href="#plate-art" /></svg>
        )}
      </div>
      <div className="meal-body">
        <p className="meal-meta">{mealTypeLabel(meal.mealType)} · {fmtTime(meal.eatenAt)}</p>
        <p className="meal-items">
          {meal.items.map((i) => `${cap(i.kelas)} ${fmtJumlah(i.jumlah)}`).join(", ")}
        </p>
        {meal.recommendation && meal.recommendation.jumlahLangkah > 0 && (
          <p className="meal-hint">{meal.recommendation.jumlahLangkah} saran perubahan</p>
        )}
      </div>
      <div className="meal-kcal"><strong>{num(meal.totalEnergiKkal)}</strong><small>kkal</small></div>
    </Link>
  );
}
