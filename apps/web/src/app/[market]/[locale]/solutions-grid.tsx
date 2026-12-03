"use client";

import { useState } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { solutions } from "./home-content";
import styles from "./home.module.css";
import type { Stored } from "@/lib/site-sections";

const icons: Record<string, string> = {
  erp: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  mobile: "M7 3h10v18H7zM11 18h2",
  web: "M3 5h18v14H3zM3 9h18M9 13l-2 2 2 2M15 13l2 2-2 2",
  crm: "M12 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM11 8l-5 8M13 8l5 8M8 19h8",
  cloud: "M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 18z",
  transformation: "M4 17l5-5 4 4 7-8M14 8h6v6",
  inspection: "M9 4h6v3H9zM9 5H5v16h14V5h-4M9 14l2 2 4-4",
  commerce: "M4 8h16l-1.5 12h-13zM9 8a3 3 0 0 1 6 0"
};

const tagsAr: Record<string, string> = {
  erp: "ERPNext · ERP Circle · الأتمتة",
  mobile: "iOS · Android · متعدد المنصات",
  web: "مواقع الشركات · المتاجر · المنصات",
  crm: "تجربة العميل · مسارات العمل",
  cloud: "الاستضافة · التكامل · الأمان",
  transformation: "الاستشارات · البيانات · الاستراتيجية",
  inspection: "الفحص · الفرق الميدانية",
  commerce: "التجارة الإلكترونية · ERP · API"
};

export default function SolutionsGrid({ market, locale, content }: { market: MarketCode; locale: LocaleCode; content?: Stored }) {
  const isArabic = locale === "ar";
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className={styles.solutions} id="solutions" aria-labelledby="solutions-title">
      <div className={styles.sectionHead} data-reveal>
        <p className={styles.kicker}>{content?.eyebrow || (isArabic ? "منظومة الحلول الرقمية" : "DIGITAL SOLUTIONS ECOSYSTEM")}</p>
        <h2 id="solutions-title">{content?.title || (isArabic ? "كل ما تحتاجه أعمالك في منظومة واحدة" : "Everything your business needs, connected")}</h2>
      </div>
      <div className={styles.solutionGrid}>
        {solutions.map((item, index) => {
          const open = openId === item.id;
          return (
            <article className={`${styles.solution} ${open ? styles.solutionOpen : ""}`} key={item.id} data-reveal data-spot data-tilt style={{ transitionDelay: `${(index % 4) * 80}ms` }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[item.id]} /></svg>
              <p className={styles.tags} dir={isArabic ? "rtl" : "ltr"}>{isArabic ? tagsAr[item.id] ?? item.tags : item.tags}</p>
              <h3>{content?.items?.[index]?.title || item.title[locale]}</h3>
              <p>{content?.items?.[index]?.body || item.body[locale]}</p>
              <div className={styles.solutionMore} id={`solution-${item.id}`}>
                <div>
                  <ul>{item.points[locale].map((point) => <li key={point}>{point}</li>)}</ul>
                  <a href={`/${market}/${locale}/request-proposal`}>{isArabic ? "ناقش هذا الحل" : "Discuss this solution"} <span aria-hidden="true">{isArabic ? "←" : "→"}</span></a>
                </div>
              </div>
              <button type="button" aria-expanded={open} aria-controls={`solution-${item.id}`} onClick={() => setOpenId(open ? null : item.id)}>
                <span className={styles.srOnly}>{content?.items?.[index]?.title || item.title[locale]}: </span>
                {open ? (isArabic ? "إخفاء التفاصيل" : "Hide details") : (isArabic ? "التفاصيل" : "Details")} <i aria-hidden="true">+</i>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
