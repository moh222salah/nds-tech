"use client";

import { useEffect, useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";

/** The changing line under the hero title: what NDS builds. */
export default function HeroRotator({ market, locale }: { market: MarketCode; locale: LocaleCode }) {
  const isArabic = locale === "ar";
  const tax = market === "sa" ? "ZATCA" : "ETA";
  const items = isArabic
    ? ["أنظمة ERP متكاملة", `فوترة إلكترونية متوافقة مع ${tax}`, "تطبيقات جوال ومنصات رقمية", "أتمتة العمليات وربط الأنظمة"]
    : ["integrated ERP systems", `${tax}-ready e-invoicing`, "mobile apps and platforms", "automation and integrations"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => value + 1), 3000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="nds-rotator" dir={isArabic ? "rtl" : "ltr"} aria-live="polite">
      <span>{isArabic ? "NDS تبني لك" : "NDS builds"}</span>
      <strong key={index} aria-hidden="true">{items[index % items.length]}{isArabic ? "،" : ""}</strong>
      <span className="nds-sr">{items.join(isArabic ? "، " : ", ")}</span>
    </p>
  );
}
