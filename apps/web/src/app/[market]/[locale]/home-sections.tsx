import { existsSync } from "fs";
import { join } from "path";
import "./apps-v8.css";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { about, compliance, faqs, impact, offices, salesEmail, stories } from "./home-content";
import styles from "./home-sections.module.css";
import type { Stored } from "@/lib/site-sections";
import home from "./home.module.css";

type Props = { market: MarketCode; locale: LocaleCode };

export function ImpactNumbers({ locale }: { locale: LocaleCode }) {
  if (!impact.approved) return null;

  return (
    <dl className={styles.impact}>
      {impact.items.map((item) => (
        <div key={item.value} data-reveal><dt>{item.label[locale]}</dt><dd dir="ltr">{item.value}</dd></div>
      ))}
    </dl>
  );
}

export function About({ locale, content }: { locale: LocaleCode; content?: Stored }) {
  const items = [about.vision, about.mission].map((item, i) => ({ title: content?.items?.[i]?.title || item.label[locale], text: content?.items?.[i]?.body || item.text[locale] }));
  return (
    <section className={styles.about} id="about" aria-labelledby="about-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{content?.eyebrow || about.eyebrow[locale]}</p>
        <h2 id="about-title">{content?.title || about.title[locale]}</h2>
        <p className={styles.text}>{content?.body || about.body[locale]}</p>
      </div>
      <div className={styles.pair}>
        {items.map((item, i) => (
          <article key={i} data-reveal>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Stories({ market, locale, content }: Props & { content?: Stored }) {
  const builtIn = stories.filter((story) => story.markets.includes(market));
  const list = content?.items?.length
    ? content.items.map((item, i) => {
        const [first, ...rest] = item.title.split("|");
        return { key: `${i}-${item.title}`, art: stories[i % stories.length].id, sector: rest.length ? first.trim() : "", title: rest.length ? rest.join("|").trim() : first.trim(), body: item.body };
      })
    : builtIn.map((story) => ({ key: story.id, art: story.id, sector: story.sector[locale], title: story.title[locale], body: story.body[locale] }));
  const isArabic = locale === "ar";

  return (
    <section className={styles.stories} id="stories" aria-labelledby="stories-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{content?.eyebrow || (isArabic ? "قصص النجاح" : "SUCCESS STORIES")}</p>
        <h2 id="stories-title">{content?.title || (isArabic ? "كيف تتحول تحديات الشركات إلى نتائج؟" : "How business challenges turn into results")}</h2>
      </div>
      <div className={styles.rail}>
        {list.map((story) => (
          <article key={story.key} data-reveal data-art={story.art}>
            <span>{story.sector}</span>
            <div>
              <h3>{story.title}</h3>
              <p>{story.body}</p>
              <a href={`/${market}/${locale}/request-proposal`}>{isArabic ? "ناقش مشروعًا مشابهًا" : "Discuss a similar project"}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Compliance({ market, locale }: Props) {
  const isArabic = locale === "ar";
  const data = compliance[market];

  return (
    <section className={styles.compliance} aria-labelledby="compliance-title">
      <div className={styles.complianceCard} data-reveal data-spot>
        <p>{isArabic ? "الامتثال والضرائب" : "TAX AND COMPLIANCE"}</p>
        <h2 id="compliance-title">{data.title[locale]}</h2>
        <ul>{data.points[locale].map((point) => <li key={point}>{point}</li>)}</ul>
        <a className={home.primary} href={`/${market}/${locale}/request-proposal`}>{isArabic ? "ابدأ الامتثال الآن" : "Get compliant"}</a>
      </div>
    </section>
  );
}

export function MobileApps({ market, locale, content }: Props & { content?: Stored }) {
  const isArabic = locale === "ar";
  const tax = market === "sa" ? "ZATCA" : "ETA";
  const money = market === "sa" ? "SAR" : "EGP";
  const photo = existsSync(join(process.cwd(), "public", "images", "nds-phone.png"));
  const ic = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  const chips = isArabic
    ? ["iOS و Android بتجربة أصلية", "مزامنة لحظية مع ERP", `فوترة إلكترونية ${tax}`, "يعمل بدون اتصال"]
    : ["Native iOS & Android", "Real-time ERP sync", `${tax} e-invoicing`, "Works offline"];
  const icons = [
    <svg {...ic}><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></svg>,
    <svg {...ic}><path d="M20 12a8 8 0 0 0-14-5M4 12a8 8 0 0 0 14 5M6 3v4h4M18 21v-4h-4" /></svg>,
    <svg {...ic}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" /></svg>,
    <svg {...ic}><path d="M3 12h4l3-8 4 16 3-8h4" /></svg>
  ];
  const rows = isArabic ? [["الطلبات", "24"], ["الفواتير", "18 ✓"], ["المخزون", "1,240"]] : [["Orders", "24"], ["Invoices", "18 ✓"], ["Stock", "1,240"]];

  return (
    <section className={styles.apps} aria-labelledby="apps-title">
      <div className={`ap8 ${photo ? "has-photo" : ""}`} data-reveal data-spot>
        <div className="ap8-tx">
          <p className="ap8-eb" dir="ltr"><i />{content?.eyebrow || "iOS · Android"}</p>
          <h2 id="apps-title">{content?.title || (isArabic ? "نقرّب أعمالك من عملائك" : "Bring your business closer to customers")}</h2>
          <p className="ap8-lead">{content?.body || (isArabic ? "تطبيقات أصلية ومتعددة المنصات تسهّل تقديم الخدمات ومتابعة العمليات من أي مكان، مربوطة بنظام ERP الخاص بك." : "Native and cross-platform apps to deliver services and follow operations from anywhere, connected to your ERP.")}</p>
          <ul className="ap8-chips">{chips.map((label, i) => <li key={label}><b>{icons[i]}</b>{label}</li>)}</ul>
          <div className="ap8-act">
            <a className={home.primary} href={`/${market}/${locale}/request-proposal`}>{isArabic ? "اطلب تطبيقك" : "Plan your app"}</a>
            <a className="ap8-ghost" href={isArabic ? "/#solutions" : "/en#solutions"}>{isArabic ? "استكشف الحلول" : "Explore solutions"}</a>
          </div>
        </div>

        {photo && <div className="ap8-photo" aria-hidden="true"><img src="/images/nds-phone.png" alt="" loading="lazy" /></div>}

        <div className="ap8-vis" aria-hidden="true">
          <i className="ap8-glow" /><i className="ap8-ring" /><i className="ap8-ring r2" /><i className="ap8-floor" />
          <div className="ap8-phone">
            <div className="ap8-scr" dir={isArabic ? "rtl" : "ltr"}>
              <i className="ap8-isl" />
              <div className="ap8-sb" dir="ltr"><span>9:41</span><span>●●● 5G</span></div>
              <div className="ap8-hd"><div><small>{isArabic ? "صباح الخير" : "Good morning"}</small><strong>NDS Business</strong></div><span className="ap8-av">N</span></div>
              <div className="ap8-kpi">
                <small>{isArabic ? "مبيعات اليوم" : "Today's sales"}</small>
                <b dir="ltr">128,450 <small>{money}</small></b>
                <em dir="ltr">▲ 12.4%</em>
                <svg viewBox="0 0 100 44" preserveAspectRatio="none">
                  <defs><linearGradient id="ap8g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#40cfc9" /><stop offset="1" stopColor="#f2d676" /></linearGradient></defs>
                  <path d="M0 38 C12 34 18 40 30 28 S52 30 62 18 S84 22 100 6" pathLength={1} />
                </svg>
              </div>
              <div className="ap8-rows">{rows.map(([label, value]) => <div key={label}><i /><span>{label}</span><b dir="ltr">{value}</b></div>)}</div>
              <div className="ap8-tabs"><i /><i /><i /><i /></div>
            </div>
          </div>
          <div className="ap8-fc f1"><b>✓</b><span><strong>{isArabic ? "تم اعتماد الفاتورة" : "Invoice cleared"}</strong><small>{tax}</small></span></div>
          <div className="ap8-fc f2"><b>⟳</b><span><strong>{isArabic ? "مزامنة ERPNext" : "ERPNext sync"}</strong><small>{isArabic ? "الآن" : "just now"}</small></span></div>
          <div className="ap8-fc f3"><b>#</b><span><strong>{isArabic ? "طلب جديد" : "New order"}</strong><small dir="ltr">#2048</small></span></div>
        </div>
      </div>
    </section>
  );
}

export function Faq({ market, locale, content }: Props & { content?: Stored }) {
  const list = content?.items?.length ? content.items.map((i) => ({ q: i.title, a: i.body })) : faqs(market).map((i) => ({ q: i.question[locale], a: i.answer[locale] }));
  const isArabic = locale === "ar";

  return (
    <section className={styles.faq} id="faq" aria-labelledby="faq-title">
      <div className={home.sectionHead} data-reveal>
        <p className={home.kicker}>{content?.eyebrow || (isArabic ? "الأسئلة الشائعة" : "FAQ")}</p>
        <h2 id="faq-title">{content?.title || (isArabic ? "عندك سؤال؟ عندنا الإجابة" : "Questions, answered")}</h2>
      </div>
      {list.map((item, index) => (
        <details key={index} open={index === 0} data-reveal>
          <summary>{item.q}</summary>
          <p>{item.a}</p>
        </details>
      ))}
    </section>
  );
}

export function Offices({ market, locale }: Props) {
  const order: MarketCode[] = market === "sa" ? ["sa", "eg"] : ["eg", "sa"];

  return (
    <div className={styles.offices}>
      {order.map((code) => (
        <address key={code}>
          <strong>{offices[code].country[locale]}</strong>
          <span>{offices[code].address[locale]}</span>
          {offices[code].phones.map((phone) => <a href={`tel:${phone.replace(/\s/g, "")}`} dir="ltr" key={phone}>{phone}</a>)}
        </address>
      ))}
      <a className={styles.email} href={`mailto:${salesEmail}`}>{salesEmail}</a>
    </div>
  );
}
