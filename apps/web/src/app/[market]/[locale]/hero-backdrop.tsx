"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import type { HeroAppearance } from "@/lib/appearance-shared";

/** Art direction: each device downloads only its own image. */
function Art({ desktop, phone, style }: { desktop: string; phone: string; style: CSSProperties }) {
  const base = { alt: "", fill: true, priority: true, fetchPriority: "high" as const, sizes: "100vw", quality: 80, style } as const;
  const wide = getImageProps({ ...base, src: desktop }).props;
  const narrow = getImageProps({ ...base, src: phone }).props;
  const { srcSet, ...rest } = wide;
  return (
    <picture>
      <source media="(max-width: 900px)" srcSet={narrow.srcSet} />
      <source media="(min-width: 901px)" srcSet={srcSet} />
      <img {...rest} />
    </picture>
  );
}

/** Background image + overlay for the home hero. Optional gentle parallax, off for reduced motion. */
export default function HeroBackdrop({ look }: { look: HeroAppearance }) {
  const media = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = media.current;
    const hero = node?.closest<HTMLElement>("[data-hero]");
    if (!node || !hero || !look.bg.parallax) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const shift = Math.min(Math.max(window.scrollY * 0.22, 0), hero.offsetHeight * 0.04);
      node.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      node.style.transform = "";
    };
  }, [look.bg.parallax, look.bg.src]);

  const mob = look.mobile.bg;
  const mobileSrc = mob.custom ? mob.src : "";
  const bgStyle: CSSProperties = { objectFit: "cover", objectPosition: `${look.bg.posX}% ${look.bg.posY}%` };

  return (
    <div className="hx-bg" aria-hidden="true">
      <div className="hx-media" ref={media} data-m-pos={mob.custom ? "" : undefined} style={{ filter: look.bg.blur ? `blur(${look.bg.blur}px)` : undefined, ...(mob.custom ? { "--hx-pos-m": `${mob.posX}% ${mob.posY}%` } : {}) } as CSSProperties}>
        {mobileSrc
          ? <Art desktop={look.bg.src} phone={mobileSrc} style={bgStyle} />
          : <Image src={look.bg.src} alt="" fill priority fetchPriority="high" sizes="100vw" quality={80} style={bgStyle} />}
      </div>
      <div className="hx-shade" />
    </div>
  );
}
