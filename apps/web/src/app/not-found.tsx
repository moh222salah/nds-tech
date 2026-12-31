import type { Metadata } from "next";
import Link from "next/link";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "الصفحة غير موجودة | Page not found | NDS Technology",
  robots: { index: false, follow: false }
};

export default function NotFound() {
  return (
    <main className={styles.page} id="top">
      <div className={styles.card}>
        <p className={styles.brand}>NDS Technology</p>
        <p className={styles.code} dir="ltr">404</p>

        <div className={styles.lang} lang="ar" dir="rtl">
          <h1 className={styles.title}>الصفحة غير موجودة</h1>
          <p className={styles.text}>
            الرابط الذي فتحته غير موجود أو تم نقله. اختر السوق واللغة للرجوع إلى الموقع.
          </p>
        </div>

        <div className={styles.divider} aria-hidden="true" />

        <div className={styles.lang} lang="en" dir="ltr">
          <h2 className={styles.title}>Page not found</h2>
          <p className={styles.text}>
            The link you opened does not exist or has moved. Choose a market and a language to return to the site.
          </p>
        </div>

        <nav className={styles.actions} aria-label="NDS Technology home pages">
          <Link className={styles.primary} href="/sa/ar" hrefLang="ar-SA">السعودية · العربية</Link>
          <Link className={styles.primary} href="/eg/ar" hrefLang="ar-EG">مصر · العربية</Link>
          <Link className={styles.ghost} href="/sa/en" hrefLang="en-SA">Saudi Arabia · English</Link>
          <Link className={styles.ghost} href="/eg/en" hrefLang="en-EG">Egypt · English</Link>
        </nav>
      </div>
    </main>
  );
}
