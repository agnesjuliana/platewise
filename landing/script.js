/* PlateWise landing page: interaksi kecil, tanpa framework. */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const fmt = (n, d = 0) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Status: dalam ±5% dari target dianggap pas.
  // Target sekali makan = 1/3 AKG. Contoh: perempuan 19–29 th, AKG 2019
  // (energi 2250 kkal, protein 60 g, karbo 360 g, lemak 65 g).
  const TARGET = { kkal: 750, protein: 20, karbo: 120, lemak: 22 };

  function status(value, target) {
    const r = value / target;
    if (r < 0.95) return { cls: "low", text: "↓ Kurang" };
    if (r > 1.05) return { cls: "high", text: "↑ Lebih" };
    return { cls: "ok", text: "✓ Pas" };
  }

  function bump(el) {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  /* ---------- Header saat scroll ---------- */
  const header = $(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Muncul saat terlihat ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add(e.target.hasAttribute("data-detect") ? "on" : "in");
        if (e.target.hasAttribute("data-count")) countUp(e.target);
        io.unobserve(e.target);
      });
    },
    { threshold: 0.25 }
  );
  $$(".reveal, [data-detect], [data-count]").forEach((el) => io.observe(el));

  function countUp(el) {
    const end = Number(el.dataset.count);
    if (reduceMotion) { el.textContent = fmt(end); return; }
    const start = performance.now();
    const dur = 1200;
    (function tick(t) {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  /* ---------- Koreksi varian dan porsi ---------- */
  const fix = $("[data-fix]");
  if (fix) {
    // Angka contoh per potong; bukan nilai resmi TKPI.
    const VARIANT = {
      tahu: { kkal: 46, protein: 3.9 },
      tempe: { kkal: 88, protein: 5.2 },
    };
    const PORTIONS = [0.5, 1, 1.5, 2, 3];
    let variant = "tempe";
    let idx = 1;
    const kcalEl = $("[data-fix-kcal]", fix);
    const protEl = $("[data-fix-prot]", fix);
    const labelEl = $("[data-portion-label]", fix);
    const [minus, plus] = $$("[data-step]", fix);

    const render = () => {
      const p = PORTIONS[idx];
      const v = VARIANT[variant];
      labelEl.textContent = `${fmt(p, p % 1 ? 1 : 0)} potong`;
      kcalEl.textContent = fmt(Math.round(v.kkal * p));
      protEl.textContent = fmt(v.protein * p, 1);
      minus.disabled = idx === 0;
      plus.disabled = idx === PORTIONS.length - 1;
      bump(kcalEl);
      bump(protEl);
    };

    $$("[data-variant]", fix).forEach((btn) =>
      btn.addEventListener("click", () => {
        variant = btn.dataset.variant;
        $$("[data-variant]", fix).forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
        render();
      })
    );
    $$("[data-step]", fix).forEach((btn) =>
      btn.addEventListener("click", () => {
        idx = Math.max(0, Math.min(PORTIONS.length - 1, idx + Number(btn.dataset.step)));
        render();
      })
    );
    render();
  }

  /* ---------- Tambah sayur manual ---------- */
  const manual = $("[data-manual]");
  if (manual) {
    const BASE = 585; // nasi + rendang + tempe + sambal di contoh piring
    const totalEl = $("[data-manual-total]", manual);
    const buttons = $$("button[data-kcal]", manual);
    const render = () => {
      const extra = buttons
        .filter((b) => b.getAttribute("aria-pressed") === "true")
        .reduce((s, b) => s + Number(b.dataset.kcal), 0);
      totalEl.textContent = fmt(BASE + extra);
      bump(totalEl);
    };
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
        render();
      })
    );
    render();
  }

  /* ---------- Saran perubahan ---------- */
  const advice = $("[data-advice]");
  if (advice) {
    const base = Number(advice.dataset.base);
    const nowEl = $("[data-advice-now]", advice);
    const stEl = $("[data-advice-status]", advice);
    const boxes = $$("input[type=checkbox]", advice);
    const render = () => {
      const total = boxes.filter((b) => b.checked).reduce((s, b) => s + Number(b.dataset.delta), base);
      nowEl.textContent = fmt(total);
      const s = status(total, TARGET.kkal);
      const words = { low: "Di bawah", high: "Lebih dari", ok: "Pas dengan" }[s.cls];
      stEl.textContent = `${s.text.split(" ")[0]} ${words} target ${TARGET.kkal}`;
      stEl.className = `advice-target st st-${s.cls}`;
      bump(nowEl);
    };
    boxes.forEach((b) => b.addEventListener("change", render));
    render();
  }

  /* ---------- Cincin piring ---------- */
  const MENUS = [
    { kkal: 585, protein: 26, karbo: 62, lemak: 27, rot: 0 },
    { kkal: 806, protein: 38, karbo: 82, lemak: 40, rot: 120 },
    { kkal: 330, protein: 14, karbo: 48, lemak: 9, rot: 240 },
  ];
  const ring = $("[data-ring]");
  if (ring) {
    const C = 2 * Math.PI * 92;
    ring.style.strokeDasharray = C;
    const kcalEl = $("[data-ring-kcal]");
    const stEl = $("[data-ring-status]");
    const macrosEl = $("[data-macros]");
    const art = $(".ring-art");
    const LABEL = { protein: "Protein", karbo: "Karbo", lemak: "Lemak" };
    let current = 0;

    const render = (i) => {
      const m = MENUS[i];
      const ratio = m.kkal / TARGET.kkal;
      ring.style.strokeDashoffset = C * (1 - Math.min(ratio, 1));
      ring.classList.toggle("over", ratio > 1.05);
      art.style.transform = `rotate(${m.rot}deg)`;

      const from = Number(kcalEl.textContent.replace(/\D/g, "")) || 0;
      animateNumber(kcalEl, from, m.kkal);

      const s = status(m.kkal, TARGET.kkal);
      stEl.textContent = {
        low: ratio > 0.7 ? "↓ Sedikit di bawah target" : "↓ Jauh di bawah target",
        high: "↑ Melebihi target sekali makan",
        ok: "✓ Pas dengan target",
      }[s.cls];

      macrosEl.innerHTML = Object.keys(LABEL)
        .map((k) => {
          const st = status(m[k], TARGET[k]);
          const pct = Math.min(100, (m[k] / TARGET[k]) * 100);
          return `<li><span>${LABEL[k]}</span><div class="bar${st.cls === "high" ? " over" : ""}"><i style="width:${pct}%"></i></div><em>${m[k]} g · ${st.text}</em></li>`;
        })
        .join("");
    };

    function animateNumber(el, from, to) {
      if (reduceMotion) { el.textContent = fmt(to); return; }
      const start = performance.now();
      (function tick(t) {
        const p = Math.min(1, (t - start) / 900);
        el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    }

    $$("[data-menu]").forEach((btn) =>
      btn.addEventListener("click", () => {
        current = Number(btn.dataset.menu);
        $$("[data-menu]").forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
        render(current);
      })
    );

    // Isi cincin saat bagian piring terlihat
    const stage = $(".ring-stage");
    ring.style.strokeDashoffset = C;
    kcalEl.textContent = "0";
    new IntersectionObserver((entries, obs) => {
      if (entries[0].isIntersecting) { render(current); obs.disconnect(); }
    }, { threshold: 0.35 }).observe(stage);
  }

  /* ---------- Tombol CTA belum punya tautan ---------- */
  $$("[data-todo-link]").forEach((a) =>
    a.addEventListener("click", (e) => e.preventDefault())
  );

  /* ---------- Pengganti palet ---------- */
  const root = document.documentElement;
  const saved = localStorage.getItem("platewise-palet");
  const setPalet = (name) => {
    root.dataset.palet = name;
    $$("[data-set-palet]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.setPalet === name)));
    localStorage.setItem("platewise-palet", name);
  };
  if (saved) setPalet(saved);
  $$("[data-set-palet]").forEach((b) => b.addEventListener("click", () => setPalet(b.dataset.setPalet)));
})();
