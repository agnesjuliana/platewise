"use client";

import { useEffect } from "react";

/**
 * Efek halaman: bayangan header saat scroll, animasi muncul (.reveal),
 * kotak deteksi ([data-detect]) dan angka yang menghitung naik ([data-count]).
 */
export default function PageEffects() {
  useEffect(() => {
    const header = document.querySelector(".site-header");
    const onScroll = () => header?.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fmt = (n: number) => n.toLocaleString("id-ID");
    const countUp = (el: HTMLElement) => {
      const end = Number(el.dataset.count);
      if (reduce) return void (el.textContent = fmt(end));
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1200);
        el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.add(el.hasAttribute("data-detect") ? "on" : "in");
          if (el.hasAttribute("data-count")) countUp(el);
          io.unobserve(el);
        }
      },
      { threshold: 0.25 }
    );
    document.querySelectorAll(".reveal, [data-detect], [data-count]").forEach((el) => io.observe(el));

    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  return null;
}
