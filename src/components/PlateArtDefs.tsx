/** Ilustrasi piring (simbol SVG) yang dipakai ulang lewat <use href="#plate-art" />. */
export default function PlateArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <symbol id="plate-art" viewBox="0 0 320 320">
          <circle cx="160" cy="160" r="150" fill="#ffffff" />
          <circle cx="160" cy="160" r="150" fill="none" stroke="#E9E1D2" strokeWidth="4" />
          <circle cx="160" cy="160" r="118" fill="#FBF7F0" />
          <g>
            <ellipse cx="118" cy="128" rx="62" ry="50" fill="#F4F1EA" />
            <g fill="#E6E0D4">
              <ellipse cx="96" cy="118" rx="6" ry="3" transform="rotate(-20 96 118)" />
              <ellipse cx="116" cy="106" rx="6" ry="3" transform="rotate(15 116 106)" />
              <ellipse cx="136" cy="122" rx="6" ry="3" transform="rotate(-35 136 122)" />
              <ellipse cx="108" cy="140" rx="6" ry="3" transform="rotate(25 108 140)" />
              <ellipse cx="130" cy="148" rx="6" ry="3" transform="rotate(-10 130 148)" />
              <ellipse cx="88" cy="136" rx="6" ry="3" transform="rotate(40 88 136)" />
              <ellipse cx="148" cy="104" rx="6" ry="3" transform="rotate(5 148 104)" />
            </g>
          </g>
          <g>
            <path d="M188 92c22-10 50-2 58 18 9 22-6 44-28 48-24 5-46-6-48-26-2-16 6-32 18-40z" fill="#6B3A1E" />
            <path d="M196 104c12-6 30-2 36 10" stroke="#8C5329" strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="214" cy="132" r="4" fill="#8C5329" />
          </g>
          <g>
            <rect x="170" y="182" width="54" height="34" rx="6" fill="#C98A3A" transform="rotate(-12 197 199)" />
            <rect x="182" y="210" width="54" height="34" rx="6" fill="#B87A2E" transform="rotate(8 209 227)" />
            <g fill="#E7C27A">
              <circle cx="186" cy="196" r="2.5" /><circle cx="198" cy="190" r="2.5" /><circle cx="210" cy="198" r="2.5" />
              <circle cx="198" cy="226" r="2.5" /><circle cx="214" cy="232" r="2.5" /><circle cx="224" cy="224" r="2.5" />
            </g>
          </g>
          <g>
            <ellipse cx="112" cy="214" rx="30" ry="22" fill="#C8341C" />
            <ellipse cx="104" cy="208" rx="10" ry="6" fill="#E4572E" />
            <circle cx="122" cy="220" r="3" fill="#F08A5D" />
          </g>
          <path d="M250 196c10-18 30-22 38-18-4 14-20 26-38 18z" fill="#2F7D4F" />
        </symbol>
        <symbol id="leaf" viewBox="0 0 24 24">
          <path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15l-1-1z" />
        </symbol>
      </defs>
    </svg>
  );
}

export function Leaf() {
  return (
    <svg className="ico" aria-hidden="true">
      <use href="#leaf" />
    </svg>
  );
}

type Box = { label: string; score?: string; x: string; y: string; w: string; h: string };

export const PLATE_BOXES: Box[] = [
  { label: "nasi putih", score: "0,94", x: "16%", y: "22%", w: "42%", h: "36%" },
  { label: "rendang", score: "0,91", x: "52%", y: "24%", w: "28%", h: "28%" },
  { label: "tempe goreng", score: "0,88", x: "51%", y: "55%", w: "26%", h: "27%" },
  { label: "sambal", score: "0,86", x: "23%", y: "59%", w: "21%", h: "18%" },
];

/** Foto piring dengan kotak deteksi; kotak muncul saat elemen terlihat (lihat PageEffects). */
export function DetectPhoto({ showScore = false }: { showScore?: boolean }) {
  return (
    <div className="photo detect" data-detect="">
      <svg viewBox="0 0 320 320" aria-hidden="true">
        <use href="#plate-art" />
      </svg>
      {PLATE_BOXES.map((b) => (
        <span
          key={b.label}
          className="bbox"
          style={{ "--x": b.x, "--y": b.y, "--w": b.w, "--h": b.h } as React.CSSProperties}
        >
          <em>
            {b.label} {showScore && <b>{b.score}</b>}
          </em>
        </span>
      ))}
    </div>
  );
}
