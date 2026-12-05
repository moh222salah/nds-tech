"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { LocaleCode, MarketCode, PublicNavigationItem } from "@/lib/content-api";
import styles from "./mobile-nav.module.css";

const icons = {
  home: "M3 11.5 12 4l9 7.5M5.5 10v10h4.5v-6h4v6h4.5V10",
  solutions: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  proposal: "M12 5v14M5 12h14",
  industries: "M3 21h18M5 21V9l5 3V9l5 3V5h4v16M8 17h1M13 17h1",
  more: "M4 6h16M4 12h16M4 18h16",
  services: "M12 3 3 8l9 5 9-5zM3 13l9 5 9-5",
  erp: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  why: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5L16 9.5",
  projects: "M3 8h18v12H3zM8 8V5h8v3M3 13h18",
  articles: "M5 3h10l4 4v14H5zM14 3v5h5M8 13h8M8 17h6",
  contact: "M4 5h16v12H9l-5 4z",
  close: "M6 6l12 12M18 6 6 18"
};

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]} /></svg>;
}

/** App-style bottom bar for phones and small tablets; hidden on wider screens. */
export default function MobileNav({ market, locale, navigation, whatsapp }: { market: MarketCode; locale: LocaleCode; navigation: PublicNavigationItem[]; whatsapp?: string }) {
  const isArabic = locale === "ar";
  const pathname = usePathname();
  const base = `/${market}/${locale}`;
  const [section, setSection] = useState("home");
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);

  // On the home page the highlighted tab follows the section being read.
  useEffect(() => {
    if (pathname !== base) return;
    const update = () => {
      const line = window.innerHeight * 0.45;
      let current = "home";
      for (const id of ["erp-demo", "solutions", "sectors", "faq"]) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top < line) current = id;
      }
      setSection(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname, base]);

  useEffect(() => {
    const dialog = sheet.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const onHome = pathname === base;
  const active = pathname === `${base}/request-proposal` ? "proposal"
    : pathname.startsWith(`${base}/services`) ? "solutions"
    : pathname.startsWith(`${base}/industries`) ? "sectors"
    : onHome ? section : "";

  // Only pages that exist in every market and language keep their path when switching.
  const rest = pathname.slice(base.length);
  const shared = /^\/(request-proposal|services|industries|projects|articles)$/.test(rest) ? rest : "";

  const tab = (id: string, href: string, icon: keyof typeof icons, label: string) => (
    <a className={styles.tab} href={href} aria-current={active === id ? "page" : undefined}>
      <Icon name={icon} /><span>{label}</span>
    </a>
  );

  const tiles: Array<{ href: string; icon: keyof typeof icons; label: string }> = [
    { href: `${base}#erp-demo`, icon: "erp", label: isArabic ? "تجربة ERP" : "ERP demo" },
    { href: `${base}/services`, icon: "services", label: isArabic ? "دليل الخدمات" : "Service pages" },
    { href: `${base}/projects`, icon: "projects", label: isArabic ? "المشروعات" : "Projects" },
    { href: `${base}/articles`, icon: "articles", label: isArabic ? "المقالات" : "Insights" },
    { href: `${base}#why`, icon: "why", label: isArabic ? "لماذا NDS" : "Why NDS" },
    { href: `${base}#contact`, icon: "contact", label: isArabic ? "تواصل معنا" : "Contact" }
  ];

  const normalizeHref = (href: string) => href.startsWith("#") ? `${base}${href}` : href.startsWith("/") && !href.startsWith(base) ? `${base}${href}` : href.startsWith(base) ? href : `${base}/${href.replace(/^\//, "")}`;
  const seenLinks = new Set(tiles.map((tile) => normalizeHref(tile.href)));
  const uniqueNavigation = navigation.filter((item) => { const key = normalizeHref(item.href); if (seenLinks.has(key)) return false; seenLinks.add(key); return true; });

  return (
    <div className={styles.root} data-mobile-nav lang={locale} dir={isArabic ? "rtl" : "ltr"}>
      <nav className={styles.bar} aria-label={isArabic ? "التنقل السريع" : "Quick navigation"}>
        {tab("home", onHome ? "#top" : base, "home", isArabic ? "الرئيسية" : "Home")}
        {tab("solutions", `${base}#solutions`, "solutions", isArabic ? "الخدمات" : "Services")}
        <a className={styles.action} href={`${base}/request-proposal`} aria-current={active === "proposal" ? "page" : undefined}>
          <i><Icon name="proposal" /></i><span>{isArabic ? "عرض سعر" : "Proposal"}</span>
        </a>
        {tab("sectors", `${base}#sectors`, "industries", isArabic ? "القطاعات" : "Industries")}
        <button type="button" className={`${styles.tab} ${styles.moreTab}`} aria-label={isArabic ? "المزيد" : "More"} title={isArabic ? "المزيد" : "More"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <Icon name="more" />
        </button>
      </nav>
      <dialog ref={sheet} className={styles.sheet} aria-label={isArabic ? "كل الأقسام" : "All sections"} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget || (event.target as Element).closest("a")) setOpen(false); }}>
        <div className={styles.sheetBody}>
          <div className={styles.sheetHead}>
            <strong>{isArabic ? "كل الأقسام" : "All sections"}</strong>
            <button type="button" aria-label={isArabic ? "إغلاق" : "Close"} onClick={() => setOpen(false)}><Icon name="close" /></button>
          </div>
          <div className={styles.tiles}>
            {tiles.map((tile) => <a href={tile.href} key={tile.href}><Icon name={tile.icon} /><span>{tile.label}</span></a>)}
          </div>
          {uniqueNavigation.length > 0 && (
            <div className={styles.links}>
              {uniqueNavigation.map((item) => <a href={item.href} key={normalizeHref(item.href)}>{item.label}</a>)}
            </div>
          )}
          <div className={styles.switches}>
            <a href={`/${market}/${isArabic ? "en" : "ar"}${shared}`} lang={isArabic ? "en" : "ar"}>{isArabic ? "English" : "العربية"}</a>
          </div>
          {whatsapp && <a className={styles.whatsapp} href={whatsapp} target="_blank" rel="noreferrer">{isArabic ? "تحدث معنا عبر واتساب" : "Chat with us on WhatsApp"}</a>}
        </div>
      </dialog>
    </div>
  );
}
