"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./whatsapp-float.module.css";

// 01055679888 in international form, as wa.me needs it.
const chatNumber = "201055679888";

/** Floating shortcut to a WhatsApp chat with the company, on the right of every public page. */
export default function WhatsAppFloat({ locale }: { locale: LocaleCode }) {
  const isArabic = locale === "ar";
  const button = useRef<HTMLAnchorElement>(null);
  const pathname = usePathname();
  const greeting = isArabic ? "مرحبًا NDS، أود الاستفسار عن خدماتكم." : "Hello NDS, I would like to ask about your services.";

  // On phones the button climbs above the home page's first-screen card instead of covering it.
  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      const element = button.current;
      if (!element) return;
      const card = document.querySelector('main[data-home] section[data-hero] [class*="heroText"]');
      if (!card || !window.matchMedia("(max-width: 900px) and (orientation: portrait)").matches) { element.style.removeProperty("bottom"); return; }
      // Work from the resting spot (68px up): the live position may still be sliding.
      const bottom = window.innerHeight - 68;
      const top = bottom - element.offsetHeight;
      const box = card.getBoundingClientRect();
      if (top < box.bottom && bottom > box.top && box.top > element.offsetHeight + 72) element.style.bottom = `${window.innerHeight - box.top + 10}px`;
      else element.style.removeProperty("bottom");
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(place); };
    schedule();
    // The card keeps settling for a moment (entrance motion, fonts, rotating line).
    const settled = [900, 2200].map((ms) => window.setTimeout(schedule, ms));
    const observer = new ResizeObserver(schedule);
    const hero = document.querySelector('main[data-home] section[data-hero] [class*="heroText"]');
    if (hero) observer.observe(hero);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      settled.forEach((id) => window.clearTimeout(id));
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <a ref={button} className={styles.float} href={`https://wa.me/${chatNumber}?text=${encodeURIComponent(greeting)}`} target="_blank" rel="noreferrer" aria-label={isArabic ? "تواصل معنا عبر واتساب" : "Chat with us on WhatsApp"}>
      <span className={styles.label} dir={isArabic ? "rtl" : "ltr"} aria-hidden="true">{isArabic ? "تواصل واتساب" : "WhatsApp us"}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5zM8.2 12h.01M12 12h.01M15.8 12h.01" /></svg>
    </a>
  );
}
