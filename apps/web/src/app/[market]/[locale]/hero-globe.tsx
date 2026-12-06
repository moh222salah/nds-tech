"use client";

import { useEffect, useRef } from "react";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";
import { MAP_BOX, MAP_ROWS } from "./hero-map-data";

type City = {
  lat: number; lon: number;
  ar: string; en: string;
  hub?: boolean;
  /** Label above the beacon (default) or below it. */
  below?: boolean;
  /** Horizontal nudge of the label, as a fraction of the canvas size. */
  dx?: number;
};

/** Add a country here: one line. The entry with hub:true is the origin of the main routes. */
const CITIES: City[] = [
  { lat: 24.71, lon: 46.68, ar: "الرياض", en: "Riyadh", hub: true, below: true, dx: -.02 },
  { lat: 30.04, lon: 31.24, ar: "القاهرة", en: "Cairo", below: true },
  { lat: 25.2, lon: 55.27, ar: "دبي", en: "Dubai", dx: .035 },
  { lat: 33.31, lon: 44.36, ar: "بغداد", en: "Baghdad" },
  { lat: 32.89, lon: 13.19, ar: "طرابلس", en: "Tripoli", dx: -.02 }
];

const COLS = MAP_ROWS[0].length;
const ROWS = MAP_ROWS.length;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const uv = (lat: number, lon: number): [number, number] => [(lon - MAP_BOX.lon0) / (MAP_BOX.lon1 - MAP_BOX.lon0), (MAP_BOX.lat1 - lat) / (MAP_BOX.lat1 - MAP_BOX.lat0)];
// The view is cropped to Libya - Iran so the five cities get room: lon 8..62, lat 14..39.
const win = ([u, v]: [number, number]): [number, number] => [(u - .162) / .728, (v - .114) / .716];
const spots = CITIES.map((c) => win(uv(c.lat, c.lon)));
const hubIndex = Math.max(0, CITIES.findIndex((c) => c.hub));
const links: Array<[number, number]> = [
  ...CITIES.map((_, i) => i).filter((i) => i !== hubIndex).map((i) => [hubIndex, i] as [number, number]),
  [1, 4]
];
const land: Array<[number, number]> = [];
MAP_ROWS.forEach((row, r) => {
  for (let c = 0; c < COLS; c++) {
    if (row[c] !== "1") continue;
    const [u, v] = win([(c + .5) / COLS, (r + .5) / ROWS]);
    if (u > -.01 && u < 1.01 && v > -.01 && v < 1.01) land.push([u, v]);
  }
});

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function HeroGlobe({ locale, labels = true }: { locale: LocaleCode; labels?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const names = CITIES.map((c) => (locale === "ar" ? c.ar : c.en));

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touchDevice = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    let compact = window.matchMedia("(max-width: 900px)").matches || touchDevice;
    let size = 0;
    let sizeH = 0;
    let frame = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function draw(time: number) {
      if (!context || !size) return;
      pointer.x += (pointer.tx - pointer.x) * .05;
      pointer.y += (pointer.ty - pointer.y) * .05;
      const t = still ? 0 : time / 1000;
      const day = document.documentElement.dataset.theme === "light";
      const S = size;
      const V = sizeH;

      // A tilted holographic plane: far edge narrower, near edge wider.
      const width = S * 1.04;
      const top = V * .24 + pointer.y * V * .012;
      const height = V * .56;
      const place = (u: number, v: number, lift = 0): [number, number, number] => {
        const k = .7 + .3 * v;
        return [S / 2 + (u - .5) * width * k + pointer.x * V * .02 * (1 - v * .4), top + v * height - lift * k, k];
      };

      context.clearRect(0, 0, S, V);

      // Soft light pool under the plane
      const pool = context.createRadialGradient(S / 2, top + height * .55, 0, S / 2, top + height * .55, Math.min(S, V * 1.3) * .5);
      pool.addColorStop(0, day ? "rgba(90,165,240,.30)" : "rgba(40,120,210,.30)");
      pool.addColorStop(1, "rgba(40,120,210,0)");
      context.fillStyle = pool;
      context.fillRect(0, 0, S, V);

      // Hub radar rings on the ground
      const hub = place(spots[hubIndex][0], spots[hubIndex][1]);
      for (let ring = 0; ring < 3; ring++) {
        const p = still ? .45 : (t * .22 + ring / 3) % 1;
        context.strokeStyle = day ? `rgba(168,126,16,${(1 - p) * .35})` : `rgba(212,175,55,${(1 - p) * .45})`;
        context.lineWidth = 1.2;
        context.beginPath();
        context.ellipse(hub[0], hub[1], p * V * .36, p * V * .36 * .42, 0, 0, Math.PI * 2);
        context.stroke();
      }

      // Land as a dot matrix with a light wave and a glow near the five cities
      const wave = still ? .5 : (t * .09) % 1.4 - .2;
      for (const [u, v] of land) {
        const [x, y, k] = place(u, v);
        let near = 0;
        for (const [cu, cv] of spots) {
          const d = Math.hypot((u - cu) * 1.3, v - cv);
          if (d < .08) near = Math.max(near, 1 - d / .08);
        }
        const band = Math.exp(-Math.pow((u + v * .25 - wave) / .045, 2));
        const a = (day ? .36 : .26) + near * .5 + band * .4;
        context.fillStyle = band > .35 || near > .4
          ? (day ? `rgba(15,140,125,${a})` : `rgba(110,230,212,${a})`)
          : (day ? `rgba(22,78,143,${a})` : `rgba(160,205,250,${a})`);
        context.beginPath();
        context.arc(x, y, (compact ? 1.5 : 1.7) * k * (1 + near * .5 + band * .35), 0, Math.PI * 2);
        context.fill();
      }

      const lift = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const arcPoint = (a: number, b: number, s: number): [number, number] => {
        const from = place(spots[a][0], spots[a][1], 0);
        const to = place(spots[b][0], spots[b][1], 0);
        const rise = Math.max(V * .08, lift(from as unknown as [number, number], to as unknown as [number, number]) * .5);
        const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2 - rise;
        const q = 1 - s;
        return [q * q * from[0] + 2 * q * s * mx + s * s * to[0], q * q * from[1] + 2 * q * s * my + s * s * to[1]];
      };

      // Routes: a faint arc plus a comet travelling along it
      links.forEach(([a, b], index) => {
        context.beginPath();
        for (let step = 0; step <= 30; step++) {
          const [x, y] = arcPoint(a, b, step / 30);
          if (step) context.lineTo(x, y); else context.moveTo(x, y);
        }
        context.strokeStyle = day ? "rgba(22,78,143,.22)" : "rgba(160,205,250,.26)";
        context.lineWidth = 1;
        context.setLineDash([3, 5]);
        context.stroke();
        context.setLineDash([]);
        const head = still ? .55 : (t * .24 + index * .19) % 1;
        const tail = Math.max(0, head - .16);
        context.beginPath();
        for (let step = 0; step <= 10; step++) {
          const [x, y] = arcPoint(a, b, tail + ((head - tail) * step) / 10);
          if (step) context.lineTo(x, y); else context.moveTo(x, y);
        }
        context.strokeStyle = day ? "rgba(184,134,11,.95)" : "rgba(255,226,140,.95)";
        context.lineWidth = 2;
        context.lineCap = "round";
        context.stroke();
        const [hx, hy] = arcPoint(a, b, head);
        context.fillStyle = day ? "#d4a017" : "#ffe8a3";
        context.shadowColor = day ? "rgba(212,160,23,.7)" : "#d4af37";
        context.shadowBlur = compact ? 0 : 12;
        context.beginPath();
        context.arc(hx, hy, 2.6, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
      });

      const family = getComputedStyle(canvas!).fontFamily;
      const nameSize = Math.max(11, V * (compact ? .047 : .034));
      context.textAlign = "center";
      context.textBaseline = "middle";

      // Beacons: ground pulse, light pillar and a glowing tip; names on frosted pills
      CITIES.forEach((city, i) => {
        const accent = day ? (city.hub ? "184,134,11" : "15,140,125") : city.hub ? "212,175,55" : "110,230,212";
        const [gx, gy, k] = place(spots[i][0], spots[i][1]);
        const pillar = V * (city.hub ? .085 : .062) * k;
        const pulse = still ? .4 : (t * .6 + i * .2) % 1;
        context.strokeStyle = `rgba(${accent},${1 - pulse})`;
        context.lineWidth = 1.4;
        context.beginPath();
        context.ellipse(gx, gy, (city.hub ? 5 : 4) + pulse * V * .05, ((city.hub ? 5 : 4) + pulse * V * .05) * .42, 0, 0, Math.PI * 2);
        context.stroke();
        const beam = context.createLinearGradient(gx, gy, gx, gy - pillar);
        beam.addColorStop(0, `rgba(${accent},.9)`);
        beam.addColorStop(1, `rgba(${accent},0)`);
        context.strokeStyle = beam;
        context.lineWidth = city.hub ? 2.6 : 2;
        context.beginPath();
        context.moveTo(gx, gy);
        context.lineTo(gx, gy - pillar);
        context.stroke();
        context.fillStyle = `rgb(${accent})`;
        context.beginPath();
        context.ellipse(gx, gy, city.hub ? 4.6 : 3.6, (city.hub ? 4.6 : 3.6) * .5, 0, 0, Math.PI * 2);
        context.fill();

        if (!labels) return;
        const enter = still ? 1 : easeOut(clamp((t - .4 - i * .25) / .8));
        if (enter <= 0) return;
        const name = locale === "ar" ? city.ar : city.en;
        const fs = nameSize * (city.hub ? 1.12 : 1);
        context.font = `800 ${fs}px ${family}`;
        const w = context.measureText(name).width;
        const padX = fs * .7, padY = fs * .62;
        const lx = gx + (city.dx ?? 0) * V;
        const float = still ? 0 : Math.sin(t * 1.2 + i * 1.7) * 1.6;
        const ly = (city.below ? gy + fs * 1.5 : gy - pillar - fs * 1.1) + float + (1 - enter) * 10;
        context.globalAlpha = enter;
        context.save();
        context.shadowColor = day ? "rgba(26,79,138,.30)" : "rgba(0,0,0,.5)";
        context.shadowBlur = compact ? 0 : 16;
        context.shadowOffsetY = compact ? 0 : 5;
        pill(context, lx - w / 2 - padX, ly - padY, w + padX * 2, padY * 2, padY);
        context.fillStyle = day ? "rgba(255,255,255,.93)" : "rgba(8,28,54,.68)";
        context.fill();
        context.restore();
        context.lineWidth = city.hub ? 1.6 : 1.1;
        context.strokeStyle = `rgba(${accent},.85)`;
        context.stroke();
        const m = still ? .5 : ((t * .35 + i * .27) % 1.6) - .3;
        const mid = clamp(m);
        const shine = context.createLinearGradient(lx - w / 2, 0, lx + w / 2, 0);
        const base = day ? "#0a2342" : "#ffffff";
        shine.addColorStop(0, base);
        shine.addColorStop(clamp(mid - .18), base);
        shine.addColorStop(mid, day ? (city.hub ? "#a8730a" : "#0f8c7d") : city.hub ? "#ffd86b" : "#8ff3e2");
        shine.addColorStop(clamp(mid + .18), base);
        shine.addColorStop(1, base);
        context.fillStyle = shine;
        context.fillText(name, lx, ly + fs * .04);
        context.globalAlpha = 1;
      });
      canvas!.dataset.ready = "true";
    }

    let last = 0;
    function loop(time: number) {
      if (!compact || time - last >= 32) {
        last = time;
        draw(time);
      }
      frame = !still && visible ? requestAnimationFrame(loop) : 0;
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
      size = canvas!.clientWidth;
      sizeH = canvas!.clientHeight;
      canvas!.width = size * ratio;
      canvas!.height = sizeH * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      pointer.tx = event.clientX / window.innerWidth - .5;
      pointer.ty = event.clientY / window.innerHeight - .5;
    }

    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !still && !frame) frame = requestAnimationFrame(loop);
    });
    watcher.observe(canvas);
    if (!still) window.addEventListener("pointermove", move);
    void document.fonts?.ready.then(() => draw(performance.now()));
    const themeWatch = new MutationObserver(() => draw(performance.now()));
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const query = window.matchMedia("(max-width: 900px)");
    const onQuery = () => { compact = query.matches || touchDevice; };
    query.addEventListener("change", onQuery);
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      visible = false;
      resizer.disconnect();
      watcher.disconnect();
      themeWatch.disconnect();
      query.removeEventListener("change", onQuery);
      window.removeEventListener("pointermove", move);
    };
  }, [locale, labels]);

  return <canvas ref={ref} className={styles.globe} {...(labels ? { role: "img", "aria-label": names.join(" · ") } : { "aria-hidden": true })} />;
}
