import Image from "next/image";
import Link from "next/link";
import AuthNav from "@/components/AuthNav";
import PlateArtDefs, { DetectPhoto, Leaf } from "@/components/PlateArtDefs";
import PageEffects from "@/components/PageEffects";
import PaletSwitch from "@/components/PaletSwitch";
import FixDemo from "@/components/FixDemo";
import ManualDemo from "@/components/ManualDemo";
import AdviceDemo from "@/components/AdviceDemo";
import PlateRing from "@/components/PlateRing";
import { FOODS } from "@/lib/nutrition";

const v = (o: Record<string, string>) => o as React.CSSProperties;

const DETECTED = FOODS.filter((f) => f.detectable).map((f) => f.name);

const CLOUD = [
  "Foto makan siang", "Itu tempe, bukan tahu", "Nasinya setengah saja", "Tambah sayur lodeh",
  "Kurang protein, ya?", "Sambalnya 2 sendok", "Lihat minggu ini", "Simpan ke riwayat",
  "Mi ayam tanpa pangsit", "Sate 5 tusuk", "Tambah mentimun", "Ganti ke porsi kecil",
];

const WEEK = [
  { d: "Sen", h: "62%" }, { d: "Sel", h: "88%" }, { d: "Rab", h: "74%" }, { d: "Kam", h: "96%", c: "best" },
  { d: "Jum", h: "110%", c: "over" }, { d: "Sab", h: "81%" }, { d: "Min", h: "92%" },
];

const FAQ: { q: string; a: React.ReactNode }[] = [
  { q: "Apakah PlateWise alat medis?", a: "Bukan. PlateWise adalah alat bantu pencatatan pribadi. Angkanya perkiraan, jadi untuk kebutuhan diet khusus atau kondisi kesehatan, tetap konsultasikan dengan ahli gizi atau dokter." },
  { q: "Makanan apa saja yang bisa dikenali?", a: "Dari foto: ayam goreng, mi ayam, nasi putih, pempek, rendang, sambal, sate, soto, tahu goreng, dan tempe goreng. Sayur bening, tumis kangkung, sayur lodeh, dan mentimun bisa kamu tambahkan manual." },
  { q: "Seberapa akurat hasilnya?", a: "Deteksi lauk memakai model YOLOv8s yang dilatih khusus untuk menu-menu di atas. Porsi dari foto tetap perkiraan, karena itu kamu selalu bisa mengubah porsi dan varian sebelum menyimpan." },
  { q: "Dari mana data gizinya?", a: "Dari Tabel Komposisi Pangan Indonesia (TKPI). Targetnya memakai sepertiga Angka Kecukupan Gizi (AKG) sebagai patokan untuk sekali makan." },
  { q: "Kenapa saran dibatasi lima?", a: "Supaya mudah dijalankan. Perubahan kecil yang benar-benar dilakukan lebih berguna daripada daftar panjang yang dilewati." },
  { q: "Apa yang terjadi dengan foto dan dataku?", a: <>Riwayat makan tersimpan di akunmu supaya pola makanmu bisa dirangkum. <span className="todo">[Perlu diisi tim: kebijakan penyimpanan foto dan penghapusan data.]</span></> },
];

function Scene({ who, quote, children, ui, flip }: { who: string; quote: string; children: React.ReactNode; ui: React.ReactNode; flip?: boolean }) {
  return (
    <article className={`scene reveal${flip ? " flip" : ""}`}>
      <div className="scene-copy">
        <p className="who"><Leaf /> {who}</p>
        <blockquote>“{quote}”</blockquote>
        {children}
      </div>
      <div className="scene-ui card">{ui}</div>
    </article>
  );
}

export default function Home() {
  return (
    <>
      <PlateArtDefs />
      <PageEffects />
      <a className="skip" href="#main">Lewati ke konten</a>

      <header className="site-header" id="top">
        <a className="brand" href="#top" aria-label="PlateWise, ke atas">
          <Image src="/logo-mark.svg" alt="" width={36} height={36} priority />
          <span className="brand-word">Plate<span>Wise</span></span>
        </a>
        <nav className="site-nav" aria-label="Bagian halaman">
          <a href="#cara-kerja">Cara kerja</a>
          <a href="#fitur">Fitur</a>
          <a href="#piring">Piring</a>
          <a href="#tanya">Tanya jawab</a>
        </nav>
        <AuthNav />
      </header>

      <main id="main">
        {/* HERO */}
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><Leaf /> Pencatat makan untuk piring Indonesia</p>
            <h1>Foto piringmu,<br />hitung <em>nutrisimu</em>.</h1>
            <p className="lead">Arahkan kamera ke nasi, rendang, dan sambal di depanmu. PlateWise mengenali lauknya, menghitung perkiraan gizinya, lalu memberi saran kecil supaya makanmu lebih seimbang.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-arrow" href="/daftar">Mulai catat makan <span aria-hidden="true">→</span></Link>
              <a className="btn btn-ghost" href="#cara-kerja">Lihat cara kerjanya</a>
            </div>
            <p className="hero-login">Sudah punya akun? <Link href="/masuk">Masuk di sini</Link></p>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <ul className="float-chips">
              <li className="chip chip-1"><span className="dot dot-primary" />Nasi putih · 1 centong</li>
              <li className="chip chip-2"><span className="dot dot-accent" />Rendang · 1 potong</li>
              <li className="chip chip-3"><span className="dot dot-highlight" />Saran: tambah sayur bening</li>
            </ul>
            <div className="phone">
              <div className="phone-notch" />
              <div className="phone-screen">
                <div className="ps-top"><span>Makan siang</span><span className="ps-time">12.41</span></div>
                <DetectPhoto showScore />
                <div className="ps-sum">
                  <div>
                    <strong data-count="585">0</strong> <small>kkal</small>
                    <p>dari target 750 kkal per makan</p>
                  </div>
                  <div className="mini-ring" style={v({ "--p": "78" })}><span>78%</span></div>
                </div>
                <div className="ps-macros">
                  <span><i className="m-p" />Protein 26 g</span>
                  <span><i className="m-k" />Karbo 62 g</span>
                  <span><i className="m-l" />Lemak 27 g</span>
                </div>
              </div>
            </div>
          </div>

          <div className="glance" role="list" aria-label="Sekilas">
            <div role="listitem"><strong>10 lauk</strong><span>dikenali dari foto</span></div>
            <div role="listitem"><strong>Data TKPI</strong><span>tabel gizi Indonesia</span></div>
            <div role="listitem"><strong>⅓ AKG</strong><span>target tiap makan</span></div>
            <div role="listitem"><strong>Riwayat</strong><span>dan pola makan mingguan</span></div>
          </div>
        </section>

        {/* CARA KERJA */}
        <section className="how tone-soft" id="cara-kerja">
          <div className="wrap">
            <h2 className="section-title">Sesederhana pamer makan siang ke teman.</h2>
            <p className="section-lead">Foto, cek, simpan. Kalau ada yang salah tebak, betulkan dengan satu ketukan. Semua tersimpan di riwayatmu, jadi kamu bisa lihat polanya dari minggu ke minggu.</p>
            <ol className="steps">
              <li className="reveal"><span className="step-n">1</span><h3>Foto piringmu</h3><p>Model deteksi mengenali lauk yang ada di piring, lengkap dengan perkiraan porsinya.</p></li>
              <li className="reveal"><span className="step-n">2</span><h3>Cek dan betulkan</h3><p>Ubah porsi atau varian kalau tebakannya meleset, dan tambahkan sayur yang belum terdeteksi.</p></li>
              <li className="reveal"><span className="step-n">3</span><h3>Lihat gizi dan saran</h3><p>Perkiraan energi, protein, karbo, dan lemak dari TKPI, plus paling banyak lima saran perubahan.</p></li>
            </ol>
            <ul className="cloud" aria-label="Contoh hal yang bisa kamu lakukan">
              {CLOUD.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
        </section>

        {/* FITUR */}
        <section className="scenes" id="fitur">
          <div className="wrap">
            <h2 className="section-title center">Satu aplikasi, dari foto sampai saran.</h2>
          </div>

          <Scene
            who="Kamu, sebelum suapan pertama"
            quote="Foto dulu, baru makan."
            ui={<><DetectPhoto /><p className="card-note">4 lauk terdeteksi · ketuk untuk mengubah</p></>}
          >
            <p>Satu foto sudah cukup. PlateWise mendeteksi 10 lauk yang paling sering ada di piring kita, dari ayam goreng sampai pempek, dan menandai masing-masing di fotonya.</p>
            <ul className="tags">{DETECTED.map((n) => <li key={n}>{n}</li>)}</ul>
          </Scene>

          <Scene flip who="Kamu, saat tebakannya meleset" quote="Itu tempe, bukan tahu." ui={<FixDemo />}>
            <p>Pilih varian yang benar dan atur porsinya. Angka gizinya langsung ikut berubah, lauk lain di piring tetap seperti semula.</p>
          </Scene>

          <Scene who="Kamu, dengan semangkuk sayur" quote="Tambah sayur bening." ui={<ManualDemo />}>
            <p>Sayur berkuah sering tidak kelihatan jelas di foto. Empat menu bisa kamu tambahkan sendiri, dan ikut dihitung ke total piringmu.</p>
          </Scene>

          <Scene
            flip
            who="Kamu, penasaran isinya"
            quote="Sebenarnya sebanyak apa sih ini?"
            ui={
              <>
                <p className="card-title">Piring ini vs ⅓ AKG</p>
                <ul className="bars">
                  <li><span>Energi</span><div className="bar"><i style={v({ "--v": "78%" })} /></div><em className="st st-low">↓ Kurang sedikit</em></li>
                  <li><span>Protein</span><div className="bar"><i style={v({ "--v": "100%" })} /></div><em className="st st-ok">✓ Pas</em></li>
                  <li><span>Karbo</span><div className="bar"><i style={v({ "--v": "52%" })} /></div><em className="st st-low">↓ Kurang</em></li>
                  <li><span>Lemak</span><div className="bar over"><i style={v({ "--v": "100%" })} /></div><em className="st st-high">↑ Lebih</em></li>
                </ul>
                <p className="card-note">Contoh: perempuan 19–29 tahun, AKG 2019.</p>
              </>
            }
          >
            <p>Perkiraan gizi diambil dari Tabel Komposisi Pangan Indonesia, lalu dibandingkan dengan sepertiga Angka Kecukupan Gizi harianmu. Tiap baris diberi label, jadi tidak cuma bergantung pada warna.</p>
          </Scene>

          <Scene who="Kamu, ingin lebih seimbang" quote="Apa yang perlu kuubah?" ui={<AdviceDemo />}>
            <p>Paling banyak lima saran, dan semuanya kecil: kurangi gorengan, tambah sayur, atau kurangi porsi nasi. Semua saran digabung jadi satu versi rekomendasi. Ganti tombolnya untuk melihat isi piring dan totalnya berubah.</p>
          </Scene>

          <Scene
            flip
            who="Kamu, di akhir minggu"
            quote="Minggu ini aku gimana?"
            ui={
              <>
                <p className="card-title">Rata-rata per makan, 7 hari</p>
                <div className="week" aria-label="Grafik contoh tujuh hari">
                  {WEEK.map((w) => (
                    <div key={w.d} className={w.c} style={v({ "--h": w.h })}><i /><span>{w.d}</span></div>
                  ))}
                  <hr className="target-line" />
                </div>
                <p className="week-legend">
                  <span><i style={{ background: "var(--primary)" }} />Paling pas</span>
                  <span><i style={{ background: "var(--accent)" }} />↑ Lebih dari target</span>
                  <span><i className="lg-line" />Target ⅓ AKG</span>
                </p>
                <div className="week-stats">
                  <div><strong>702</strong><small>kkal rata-rata</small></div>
                  <div><strong>18</strong><small>piring dicatat</small></div>
                  <div><strong>Kamis</strong><small>paling pas</small></div>
                </div>
              </>
            }
          >
            <p>Masuk dengan akunmu, dan setiap piring tersimpan di riwayat. Halaman Pola makan merangkum rata-rata harian dan mingguan, juga hari mana yang paling dekat dengan target.</p>
          </Scene>
        </section>

        {/* PIRING */}
        <section className="plate-show tone-deep" id="piring">
          <div className="wrap">
            <h2 className="section-title center">Setiap piring punya <em>angka</em>-nya sendiri.</h2>
            <p className="section-lead center">Cincin di sekeliling piring terisi sesuai energi yang kamu makan, dibandingkan target sekali makan. Pilih contoh menu dan lihat bedanya.</p>
            <PlateRing />
            <p className="fine center">Angka pada contoh ini adalah dummy data, bukan nilai resmi TKPI.</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="faq" id="tanya">
          <div className="wrap faq-grid">
            <h2 className="section-title">Pertanyaan yang sering muncul</h2>
            <div className="faq-list">
              {FAQ.map(({ q, a }) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CERITA */}
        <section className="story tone-soft">
          <div className="wrap story-card reveal">
            <Image src="/logo-mark.svg" alt="" width={64} height={64} />
            <div>
              <h2>Kenapa kami membuat PlateWise</h2>
              <p>Aplikasi penghitung kalori kebanyakan paham burger dan salad, tapi bingung ketika melihat nasi, rendang, dan sambal di satu piring. Kami ingin alat yang mengerti makanan sehari-hari kita, dan memberi saran yang masuk akal untuk diikuti.</p>
              <p className="todo">[Perkiraan: ganti paragraf ini dengan cerita tim dan nama anggota.]</p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta" id="mulai">
          <div className="wrap center">
            <Image className="cta-mark" src="/logo-mark.svg" alt="" width={88} height={88} />
            <h2 className="section-title center">Piring berikutnya, coba difoto dulu.</h2>
            <p className="section-lead center">Buat akun dalam satu menit, lalu foto piringmu berikutnya. Riwayat dan pola makanmu tersimpan otomatis.</p>
            <div className="cta-actions">
              <Link className="btn btn-primary btn-lg btn-arrow" href="/daftar">Buat akun <span aria-hidden="true">→</span></Link>
              <Link className="btn btn-ghost btn-lg" href="/masuk">Masuk</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-row">
          <a className="brand" href="#top">
            <Image src="/logo-mark.svg" alt="" width={28} height={28} />
            <span className="brand-word">Plate<span>Wise</span></span>
          </a>
          <p>PlateWise adalah alat pencatatan pribadi, bukan alat diagnosis atau pengobatan.</p>
          <p>© 2026 Tim PlateWise</p>
        </div>
      </footer>

      <PaletSwitch />
    </>
  );
}
