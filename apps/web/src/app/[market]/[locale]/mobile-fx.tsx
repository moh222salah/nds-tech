"use client";

import { useEffect, useRef, useState } from "react";

type Particle = { x: number; y: number; vx: number; vy: number; r: number; tone: number };

/** Phones only: constellation canvas, drifting light orbs and satellites orbiting the hero globe. Renders nothing on larger screens. */
export default function MobileFx() {
  const [on, setOn] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const phone = window.matchMedia("(max-width: 900px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setOn(phone.matches && !calm.matches);
    sync();
    phone.addEventListener("change", sync);
    calm.addEventListener("change", sync);
    return () => {
      phone.removeEventListener("change", sync);
      calm.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!on) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const section = canvas?.closest("section");
    if (!canvas || !ctx || !section) return;

    const globe = section.querySelector<HTMLElement>('canvas[class*="globe"]');
    const pointer = { x: -999, y: -999 };
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    let w = 0;
    let h = 0;
    let frame = 0;
    let visible = true;
    let parts: Particle[] = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(26, Math.min(54, Math.round((w * h) / 14000)));
      parts = Array.from({ length: count }, () => ({
        x: rand(0, w), y: rand(0, h), vx: rand(-.12, .12), vy: rand(-.34, -.08), r: rand(.9, 2.2), tone: Math.random()
      }));
    };

    const draw = (time: number) => {
      if (!w || !h) return;
      const t = time / 1000;
      ctx.clearRect(0, 0, w, h);

      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = rand(0, w); }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        if (Math.hypot(dx, dy) < 130) { p.x += dx * .006; p.y += dy * .006; }
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < parts.length; i++) {
        const a = parts[i];
        for (let j = i + 1; j < parts.length; j++) {
          const b = parts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 92) continue;
          ctx.strokeStyle = `rgba(212,175,55,${(1 - d / 92) * .22})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
        const dp = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (dp < 130) {
          ctx.strokeStyle = `rgba(110,230,212,${(1 - dp / 130) * .5})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
      for (const p of parts) {
        ctx.globalAlpha = .45 + .45 * Math.sin(t * 2 + p.tone * 20);
        ctx.fillStyle = p.tone < .5 ? "#e6cd7a" : p.tone < .85 ? "#6ee6d4" : "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const gr = globe?.getBoundingClientRect();
      const cr = canvas.getBoundingClientRect();
      if (gr && gr.width > 40) {
        const cx = gr.left - cr.left + gr.width / 2;
        const cy = gr.top - cr.top + gr.height / 2;
        const R = gr.width * .39;
        const rings = [
          { rx: R * 1.32, ry: R * .4, rot: -.38, speed: .55, col: "110,230,212" },
          { rx: R * 1.18, ry: R * .32, rot: .5, speed: -.42, col: "212,175,55" }
        ];
        rings.forEach((o, k) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(o.rot);
          ctx.setLineDash([3, 7]);
          ctx.strokeStyle = `rgba(${o.col},.4)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          for (let s = 0; s < 2; s++) {
            const a = t * o.speed + s * Math.PI + k;
            const front = Math.sin(a) > 0;
            for (let q = 6; q >= 1; q--) {
              const back = a - Math.sign(o.speed) * q * .07;
              ctx.globalAlpha = (front ? .5 : .22) * (1 - q / 7);
              ctx.fillStyle = `rgb(${o.col})`;
              ctx.beginPath();
              ctx.arc(Math.cos(back) * o.rx, Math.sin(back) * o.ry, 2.4 - q * .25, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = front ? 1 : .45;
            ctx.shadowColor = `rgb(${o.col})`;
            ctx.shadowBlur = 0;
            ctx.fillStyle = "#fff1bd";
            ctx.beginPath();
            ctx.arc(Math.cos(a) * o.rx, Math.sin(a) * o.ry, front ? 3.2 : 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
          ctx.restore();
        });
        ctx.globalAlpha = 1;
      }
    };

    let last = 0;
    const loop = (time: number) => {
      // 30fps; the particle speeds are per frame, so each frame advances them twice.
      if (time - last >= 32) {
        last = time;
        for (const p of parts) { p.x += p.vx; p.y += p.vy; }
        draw(time);
      }
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (event: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = event.clientX - r.left;
      pointer.y = event.clientY - r.top;
    };
    const onEnd = () => { pointer.x = -999; pointer.y = -999; };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    io.observe(section);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    resize();
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      visible = false;
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [on]);

  if (!on) return null;
  return (
    <div className="mfx" aria-hidden="true">
      <i className="mfx-orb mfx-o1" />
      <i className="mfx-orb mfx-o2" />
      <i className="mfx-scan" />
      <canvas ref={ref} className="mfx-cv" />
    </div>
  );
}
