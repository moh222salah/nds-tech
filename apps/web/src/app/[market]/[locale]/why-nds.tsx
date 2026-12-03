import type { LocaleCode } from "@/lib/content-api";
import styles from "./home.module.css";
import type { Stored } from "@/lib/site-sections";

const copy = {
  ar: {
    eyebrow: "لماذا NDS",
    title: "شريك لنمو أعمالك، لا مجرد مورّد نظام",
    items: [
      ["شريك لنمو أعمالك", "نجمع بين العمق الفني وفهم بيئة الأعمال المحلية لنقدم حلولًا رقمية تصنع فارقًا حقيقيًا ومستدامًا."],
      ["تصميم وامتثال", "واجهات مصممة للمستخدم العربي، وأنظمة تدعم العربية وتتوافق مع متطلبات الفوترة الإلكترونية واللوائح المحلية."],
      ["حلول مخصصة لقطاعك", "أنظمة ERP مرنة تناسب التصنيع والمقاولات والتجزئة والرعاية الصحية وغيرها من الأنشطة."],
      ["أمان واستضافة محلية", "بنية تقنية آمنة تساعد على حماية بيانات شركتك والحفاظ على خصوصيتها واستمرارية أعمالك."],
      ["شراكة ودعم فني مستمر", "تدريب احترافي ودعم فني متخصص ومتابعة مستمرة لضمان كفاءة تشغيل الأنظمة."]
    ]
  },
  en: {
    eyebrow: "WHY NDS",
    title: "A partner for your growth, not just a system vendor",
    items: [
      ["A partner for growth", "Technical depth combined with local business understanding, for solutions that make a lasting difference."],
      ["Design and compliance", "Interfaces designed for Arabic users and systems aligned with local e-invoicing rules and regulations."],
      ["Fitted to your industry", "Flexible ERP for manufacturing, construction, retail, healthcare and more."],
      ["Security and local hosting", "Secure infrastructure that helps protect your data, privacy and business continuity."],
      ["Continuous support", "Professional training, specialist support and follow-up to keep systems running well."]
    ]
  }
};

export default function WhyNds({ locale, content }: { locale: LocaleCode; content?: Stored }) {
  const base = copy[locale];
  const items: string[][] = content?.items?.length ? content.items.map((item) => [item.title, item.body]) : base.items;
  const t = { eyebrow: content?.eyebrow || base.eyebrow, title: content?.title || base.title, items };

  return (
    <section className={styles.why} id="why">
      <div className={styles.sectionHead} data-reveal>
      <p className={styles.kicker}>{t.eyebrow}</p>
      <h2>{t.title}</h2>
      </div>
      <ol className={styles.whyGrid}>
        {t.items.map(([title, body], index) => (
          <li key={`${index}-${title}`} data-reveal data-spot style={{ transitionDelay: `${index * 70}ms` }}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <h3>{title}</h3>
            <p>{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
