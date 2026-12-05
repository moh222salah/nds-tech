"use client";

import { useEffect, useRef } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";

/** Living hero layer: light streams, a particle network that reacts to the mouse, orbits and glass cards. */
export default function HeroStage({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const isArabic = locale === "ar";
  const tax = market === "sa" ? "ZATCA" : "ETA";

  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.closest<HTMLElement>("[data-hero]");
    const context = canvas?.getContext("2d");
    if (!canvas || !hero || !context) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Phones: MobileFx already draws a constellation; a second full-screen canvas only costs frames and battery.
    if (window.matchMedia("(max-width: 900px)").matches) return;

    let width = 0, height = 0, frame = 0, visible = true;
    const touchDevice = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    const lite = touchDevice || window.innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 4;
    let last = 0;
    const mouse = { x: -999, y: -999 };
    let dots: Array<{ x: number; y: number; vx: number; vy: number }> = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(lite ? 36 : 90, Math.round((width * height) / (lite ? 24000 : 17000)));
      dots = Array.from({ length: count }, () => ({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 }));
    };

    const link = (ax: number, ay: number, bx: number, by: number, max: number, color: string) => {
      const distance = Math.hypot(ax - bx, ay - by);
      if (distance > max) return;
      context.strokeStyle = `rgba(${color},${(1 - distance / max) * .35})`;
      context.beginPath();
      context.moveTo(ax, ay);
      context.lineTo(bx, by);
      context.stroke();
    };

    const draw = (time: number) => {
      frame = 0;
      if (lite && time - last < 33) { if (visible && !document.hidden) frame = requestAnimationFrame(draw); return; }
      last = time;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";

      // Light streams with a bright comet travelling along each one.
      for (let i = 0; i < (lite ? 3 : 6); i++) {
        const base = height * (.34 + i * .11);
        const wave = Math.sin(time / 2600 + i) * 40;
        const p = [[-60, base + 90], [width * .3, base - 150 + wave], [width * .65, base + 130 - wave], [width + 60, base - 120]];
        const at = (t: number, k: number) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k];
        const color = i % 2 ? "64,207,201" : "212,175,55";
        context.lineWidth = 1;
        context.strokeStyle = `rgba(${color},.1)`;
        context.beginPath();
        context.moveTo(p[0][0], p[0][1]);
        context.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
        context.stroke();
        const head = (time / (5200 + i * 700) + i * .17) % 1.25;
        for (let s = 0; s < 48; s += lite ? 2 : 1) {
          const t = head - s * .0027;
          if (t <= 0 || t >= 1) continue;
          context.strokeStyle = `rgba(${color},${(1 - s / 48) * .8})`;
          context.lineWidth = 4 * (1 - s / 56);
          context.beginPath();
          context.moveTo(at(t, 0), at(t, 1));
          context.lineTo(at(t + .0027, 0), at(t + .0027, 1));
          context.stroke();
        }
      }

      context.lineWidth = .8;
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        dot.x = (dot.x + dot.vx + width) % width;
        dot.y = (dot.y + dot.vy + height) % height;
        context.fillStyle = "rgba(190,225,255,.7)";
        context.fillRect(dot.x, dot.y, 1.8, 1.8);
        for (let j = i + 1; j < dots.length; j++) link(dot.x, dot.y, dots[j].x, dots[j].y, 110, "143,196,255");
        link(dot.x, dot.y, mouse.x, mouse.y, 200, "230,205,122");
      }
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const kick = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
    const move = (event: PointerEvent) => {
      const box = hero.getBoundingClientRect();
      mouse.x = event.clientX - box.left;
      mouse.y = event.clientY - box.top;
    };
    const leave = () => { mouse.x = -999; mouse.y = -999; };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); });
    const sizer = new ResizeObserver(resize);

    resize();
    observer.observe(hero);
    sizer.observe(hero);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", kick);
    kick();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizer.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  return (
    <div className="nds-stage" aria-hidden="true">
      <div className="nds-floor"><i /></div>
      <canvas ref={ref} />
      <div className="nds-side">
        <div className="nds-orbit"><i /></div>
        <div className="nds-orbit nds-orbit2"><i /></div>
        <div className="nds-card nds-c1">
          <b className="nds-check">✓</b>
          <span><strong>{isArabic ? "الفوترة الإلكترونية" : "E-invoicing"}</strong><small>{isArabic ? `تكامل مع ${tax}` : `${tax} integration`}</small></span>
        </div>
        <div className="nds-card nds-c2">
          <span className="nds-bars"><i /><i /><i /><i /><i /></span>
          <span><strong>ERPNext</strong><small>{isArabic ? "محاسبة · مخزون · مبيعات" : "Accounting · Stock · Sales"}</small></span>
        </div>
        <div className="nds-card nds-c3">
          <span className="nds-flow"><i /><i /><i /></span>
          <span><strong>{isArabic ? "أتمتة العمليات" : "Automation"}</strong><small>{isArabic ? "طلب ← اعتماد ← تنفيذ" : "Request → Approve → Run"}</small></span>
        </div>
      </div>
    </div>
  );
}
