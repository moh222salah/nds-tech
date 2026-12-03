import type { LocaleCode } from "@/lib/content-api";
import { journey } from "./home-content";
import styles from "./home.module.css";
import type { Stored } from "@/lib/site-sections";

export default function Journey({ locale, content }: { locale: LocaleCode; content?: Stored }) {
  const isArabic = locale === "ar";
  const steps = content?.items?.length
    ? content.items.map((item) => ({ key: item.title, title: item.title, body: item.body }))
    : journey.map((step) => ({ key: step.title.en, title: step.title[locale], body: step.body[locale] }));

  return (
    <section className={styles.journey} aria-labelledby="journey-title">
      <div className={styles.sectionHead} data-reveal>
        <p className={styles.kicker}>{content?.eyebrow || (isArabic ? "طريقة عملنا" : "HOW WE WORK")}</p>
        <h2 id="journey-title">{content?.title || (isArabic ? "من فهم النشاط إلى الدعم والتطوير" : "From understanding to continuous support")}</h2>
      </div>
      <ol className={styles.timeline} data-progress>
        {steps.map((step, index) => (
          <li key={`${index}-${step.key}`} data-reveal>
            <span aria-hidden="true">{index + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
