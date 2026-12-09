"use client";

import { useEffect, useRef, useState } from "react";
import type { LocaleCode, MarketCode, PublicNavigationItem } from "@/lib/content-api";
import { BrandLogo } from "@/lib/brand-react";
import { headerCta, headerMenu } from "./header-menu";
import styles from "./home.module.css";
import ThemeToggle from "./theme-toggle";

export default function HomeHeader({ locale, brand, solid }: { market?: MarketCode; locale: LocaleCode; brand: string; navigation?: PublicNavigationItem[]; solid?: boolean }) {
  const isArabic = locale === "ar";
  const homeHref = isArabic ? "/" : "/en";
  const prefix = isArabic ? "" : "/en";
  const switchTo = isArabic ? "/en" : "/";
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<number | null>(null);
  const [compact, setCompact] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  // Compact = the menu is collapsed (hamburger or bottom bar); the theme icon then lives in the tools row.
  useEffect(() => {
    const check = () => {
      const nav = navRef.current;
      const menu = menuRef.current;
      if (!nav || !menu) return;
      setCompact(getComputedStyle(menu).display !== "none" || getComputedStyle(nav).display === "none");
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const href = (value: string) => (value === "" ? homeHref : value.startsWith("#") ? `${homeHref}${value}` : `${prefix}${value}`);
  const closeAll = () => { setOpen(false); setGroup(null); };

  useEffect(() => {
    if (!open && group === null) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); setGroup(null); } };
    const onAway = (event: PointerEvent) => { if (!(event.target as Element).closest("[data-navgroup]")) setGroup(null); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onAway);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onAway);
    };
  }, [open, group]);

  return (
    <header className={`${styles.header} ${open ? styles.headerOpen : ""} ${solid ? styles.headerSolid : ""}`}>
      <div className={styles.headerRow}>
        <a className={styles.brand} href={homeHref} aria-label={brand}>
          <BrandLogo alt={brand} height={60} priority />
        </a>
        <div className={styles.headerTools}>
          <a className={styles.mobileLanguage} href={switchTo} lang={isArabic ? "en" : "ar"} aria-label={isArabic ? "English" : "العربية"}>{isArabic ? "EN" : "ع"}</a>
          {compact && <ThemeToggle locale={locale} onDark />}
          <button type="button" ref={menuRef} className={styles.menuButton} aria-expanded={open} aria-controls="home-nav" aria-label={isArabic ? "القائمة" : "Menu"} onClick={() => setOpen(!open)}>
            <i /><i />
          </button>
        </div>
        <nav id="home-nav" ref={navRef} className={styles.nav} aria-label={isArabic ? "التنقل الرئيسي" : "Main navigation"}>
          {headerMenu.map((item, index) => item.children ? (
            <div className={styles.navGroup} data-navgroup data-open={group === index ? "" : undefined} key={index}>
              <span className={styles.navGroupHead}>
                <a href={href(item.href)} onClick={closeAll}>{item.label[locale]}</a>
                <button type="button" className={styles.chevron} aria-expanded={group === index} aria-label={item.label[locale]} onClick={() => setGroup(group === index ? null : index)}>
                  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
              </span>
              <div className={styles.menuPanel} data-wide={item.children.length > 6 ? "" : undefined}>
                <div className={styles.menuInner}>
                  {item.children.map((child, i) => (
                    <a href={href(child.href)} key={i} onClick={closeAll}>
                      <strong>{child.label[locale]}</strong>
                      {child.hint && <small>{child.hint[locale]}</small>}
                    </a>
                  ))}
                  {item.more && <a className={styles.panelMore} href={href(item.more.href)} onClick={closeAll}>{item.more.label[locale]} {isArabic ? "←" : "→"}</a>}
                </div>
              </div>
            </div>
          ) : (
            <a href={href(item.href)} key={index} onClick={closeAll}>{item.label[locale]}</a>
          ))}
          <a className={styles.language} href={switchTo} lang={isArabic ? "en" : "ar"} aria-label={isArabic ? "English" : "العربية"} title={isArabic ? "English" : "العربية"}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg><span>{isArabic ? "EN" : "ع"}</span></a>
          {!compact && <ThemeToggle locale={locale} onDark />}
          <a className={styles.headerCta} href={href(headerCta.href)} onClick={closeAll}>{headerCta.label[locale]}</a>
          <a className={`${styles.loginIcon} ${compact ? styles.loginWide : ""}`} href="/admin/login" data-tip={isArabic ? "تسجيل الدخول" : "Sign in"} aria-label={isArabic ? "تسجيل الدخول" : "Sign in"} onClick={closeAll}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
            <span className={styles.loginLabel}>{isArabic ? "تسجيل الدخول" : "Sign in"}</span>
          </a>
        </nav>
      </div>
      <span className={styles.progressBar} aria-hidden="true" />
    </header>
  );
}
