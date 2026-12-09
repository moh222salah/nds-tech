import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import { getHeroAppearance } from "@/lib/appearance-store";
import { ndsTitle } from "@/lib/page-title";
import { BrandLogo } from "@/lib/brand-react";
import { heroVars } from "@/lib/appearance-shared";
import HeroBackdrop from "../../[market]/[locale]/hero-backdrop";
import HeroStage from "../../[market]/[locale]/hero-stage";
import HeroGlobe from "../../[market]/[locale]/hero-globe";
import "../../[market]/[locale]/hero-appearance.css";
import "../../[market]/[locale]/nds-fx.css";
import LoginForm from "./login-form";
import LoginLang from "./login-lang";
import { loginText, type LoginLocale } from "./login-i18n";
import styles from "./login.module.css";

async function currentLocale(): Promise<LoginLocale> {
  return (await cookies()).get("nds_admin_locale")?.value === "en" ? "en" : "ar";
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: ndsTitle("Login"), robots: { index: false, follow: false } };
}

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");

  const locale = await currentLocale();
  const t = loginText[locale];
  const rtl = locale === "ar";

  // Same background the public home uses (set from "Site appearance"), darkened a little so the form stays readable.
  const base = await getHeroAppearance("sa");
  const look = { ...base, overlay: { ...base.overlay, opacity: Math.max(base.overlay.opacity, 66) } };

  return (
    <main className={styles.page} dir={rtl ? "rtl" : "ltr"} lang={locale} data-hero style={heroVars(look, rtl) as CSSProperties}>
      <HeroBackdrop look={look} />
      <HeroStage market="sa" locale={locale} />
      <div className={styles.globeWrap} aria-hidden="true"><HeroGlobe locale={locale} labels={false} /></div>

      <div className={styles.shell}>
        <header className={styles.top}>
          <a className={styles.pill} href="/">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ scale: rtl ? "-1 1" : "1" }}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            {t.backToSite}
          </a>
          <LoginLang locale={locale} label={t.switchLabel} />
        </header>

        <section className={styles.card} aria-labelledby="login-title">
          <a href="/" className={styles.mark} aria-label="NDS Technology"><BrandLogo className={styles.markImg} alt="NDS Technology" height={300} sizes="320px" /></a>
          <p className={styles.eyebrow}><i />{t.eyebrow}</p>
          <h1 id="login-title">{t.welcome}</h1>
          <p className={styles.intro}>{t.intro}</p>
          <LoginForm locale={locale} />
          <ul className={styles.trust}>
            <li>{t.b1}</li><li>{t.b2}</li><li>{t.b3}</li>
          </ul>
        </section>

        <footer className={styles.foot}>NDS TECHNOLOGY · SAUDI ARABIA · EGYPT</footer>
      </div>
    </main>
  );
}
