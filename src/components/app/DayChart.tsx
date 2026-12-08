import type { Dashboard } from "@/lib/types";
import { num } from "@/lib/ui";

/** kkal target sekali makan dari target makro (4/9/4 kkal per gram). */
export const kcalTarget = (t: Dashboard["targetPerMakan"]) => (t ? t.proteinG * 4 + t.lemakG * 9 + t.karbohidratG * 4 : 0);

/**
 * Batang rata-rata kkal per makan tiap hari. Garis putus = target sekali makan.
 * Hari tanpa catatan digambar sebagai titik kosong, bukan nol.
 */
export default function DayChart({ data, compact = false, best, labelOf, titleOf, showAll }: {
  data: Dashboard; compact?: boolean; best?: string;
  /** label sumbu bawah kustom (mis. untuk grafik mingguan) */
  labelOf?: (tanggal: string, i: number) => string;
  titleOf?: (tanggal: string) => string;
  showAll?: boolean;
}) {
  const target = kcalTarget(data.targetPerMakan);
  const max = Math.max(target * 1.4, ...data.perHari.map((d) => d.rataRataPerMakan?.energiKkal ?? 0)) || 1;
  const many = data.perHari.length > 10;
  return (
    <figure className={`daychart${compact ? " compact" : ""}`}>
      <div className="dc-plot" role="list" aria-label="Rata-rata kkal per makan per hari">
        {target > 0 && (
          <span className="dc-target" style={{ bottom: `${(target / max) * 100}%` }}>
            <small>target {num(target)}</small>
          </span>
        )}
        {data.perHari.map((d, i) => {
          const v = d.rataRataPerMakan?.energiKkal ?? 0;
          const date = new Date(`${d.tanggal}T00:00:00`);
          const label = date.toLocaleDateString("id-ID", many ? { day: "numeric" } : { weekday: "short" });
          const full = titleOf ? titleOf(d.tanggal) : date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
          const isToday = i === data.perHari.length - 1;
          return (
            <div key={d.tanggal} className={`dc-col${isToday ? " today" : ""}${best === d.tanggal ? " best" : ""}`} role="listitem"
              title={d.jumlahPiring ? `${full}: ${num(v)} kkal rata-rata, ${d.jumlahPiring} piring` : `${full}: belum ada catatan`}>
              <div className="dc-bar-wrap">
                {d.jumlahPiring ? (
                  <i className="dc-bar" style={{ height: `${(v / max) * 100}%` }}>{best === d.tanggal && <b className="dc-star" aria-label="paling pas">★</b>}</i>
                ) : <i className="dc-empty" />}
              </div>
              {(showAll || !many || i % 5 === 0 || isToday) && (
                <span className="dc-label">{labelOf ? labelOf(d.tanggal, i) : isToday && !many ? "Hari ini" : label}</span>
              )}
            </div>
          );
        })}
      </div>
    </figure>
  );
}
