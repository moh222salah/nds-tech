"use client";

import { useEffect } from "react";
import styles from "./not-found.module.css";

/** Last-resort boundary for an unexpected server or client error in any route. */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[nds] unhandled application error", error);
  }, [error]);

  return (
    <main className={styles.page} id="top">
      <div className={styles.card}>
        <p className={styles.brand}>NDS Technology</p>
        <p className={styles.code} dir="ltr">500</p>

        <div className={styles.lang} lang="ar" dir="rtl">
          <h1 className={styles.title}>حدث خطأ غير متوقع</h1>
          <p className={styles.text}>
            تعذر إكمال الطلب في هذه اللحظة. جرّب مرة أخرى، وإن تكرر الخطأ تواصل معنا وسنعالجه.
          </p>
        </div>

        <div className={styles.divider} aria-hidden="true" />

        <div className={styles.lang} lang="en" dir="ltr">
          <h2 className={styles.title}>Something went wrong</h2>
          <p className={styles.text}>
            This request could not be completed right now. Try again, and contact us if it keeps happening.
          </p>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={reset}>
            حاول مرة أخرى · Try again
          </button>
          <a className={styles.ghost} href="/sa/ar">العودة للرئيسية · Home</a>
        </div>
      </div>
    </main>
  );
}
