"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "./screens-showcase.module.css";
import type { Stored } from "@/lib/site-sections";

type Text = Record<LocaleCode, string>;
type Screen = { id: string; only?: LocaleCode; accent: string; title: Text; desc: Text; points: Record<LocaleCode, string[]> };

const screens: Screen[] = [
  {
    id: "home",
    accent: "#e05a9c",
    title: { ar: "الشاشة الرئيسية", en: "Home screen" },
    desc: { ar: "كل وحدات النظام والإجراءات السريعة في شاشة واحدة.", en: "Every module and quick action on one screen." },
    points: { ar: ["وحدات النظام كلها من مكان واحد", "إجراءات سريعة للفواتير والقيود", "بحث موحد في كل النظام"], en: ["All system modules in one place", "Quick actions for invoices and entries", "One search across the system"] }
  },
  {
    id: "zatca",
    accent: "#d4af37",
    title: { ar: "التكامل مع زاتكا", en: "ZATCA integration" },
    desc: { ar: "متابعة الفواتير الإلكترونية ومسارها مع هيئة الزكاة والضريبة والجمارك.", en: "Follow e-invoices and their journey with ZATCA." },
    points: { ar: ["أعداد الفواتير المقبولة والمرفوضة", "مسار الفاتورة من الإصدار حتى الأرشفة", "توقيع رقمي وملف XML ورمز QR"], en: ["Accepted and rejected invoice counts", "Invoice journey from issue to archive", "Digital seal, XML file and QR code"] }
  },
  {
    id: "accounts",
    accent: "#3fbf8f",
    title: { ar: "لوحة الحسابات", en: "Accounts dashboard" },
    desc: { ar: "الوضع المالي للشهر في لوحة واحدة.", en: "The month's financial position on one dashboard." },
    points: { ar: ["صافي الربح والإيرادات والمصروفات", "الذمم المدينة والدائنة وأعمارها", "المصروفات حسب الحساب"], en: ["Net profit, revenue and expenses", "Receivables, payables and aging", "Expenses by account"] }
  },
  {
    id: "sales",
    accent: "#3b9dff",
    title: { ar: "فاتورة المبيعات", en: "Sales invoice" },
    desc: { ar: "إصدار فاتورة المبيعات من شاشة واحدة واضحة.", en: "Issue a sales invoice from one clear screen." },
    points: { ar: ["العميل وقائمة الأسعار وتاريخ الاستحقاق", "مسح الباركود وتحديث المخزون", "احتساب الضريبة والإجمالي تلقائيًا"], en: ["Customer, price list and due date", "Barcode scanning and stock update", "Automatic VAT and totals"] }
  },
  {
    id: "purchases",
    accent: "#a98bff",
    title: { ar: "فاتورة المشتريات", en: "Purchase invoice" },
    desc: { ar: "تسجيل فواتير الموردين وربطها بالأصناف.", en: "Record supplier bills and tie them to items." },
    points: { ar: ["رقم فاتورة المورد وتاريخها", "الكميات المقبولة والأسعار", "مركز التكلفة والمشروع"], en: ["Supplier invoice number and date", "Accepted quantities and rates", "Cost center and project"] }
  },
  {
    id: "stock",
    only: "ar",
    accent: "#22b8cf",
    title: { ar: "لوحة المخازن", en: "Stock dashboard" },
    desc: { ar: "قيمة المخزون وحركته وحالاته في لوحة واحدة.", en: "Stock value, movement and status on one dashboard." },
    points: { ar: ["قيمة المخزون وتوزيعه على المستودعات", "حركة الوارد والصادر آخر 6 أشهر", "الأكثر صرفًا وحالات النقص"], en: ["Stock value by warehouse", "Incoming and outgoing over 6 months", "Top issued items and shortages"] }
  },
  {
    id: "hr",
    accent: "#2fbf71",
    title: { ar: "الموارد البشرية", en: "Human resources" },
    desc: { ar: "الموظفون والحضور والإجازات في لوحة واحدة.", en: "Employees, attendance and leave on one dashboard." },
    points: { ar: ["الموظفون النشطون والحضور اليومي", "طلبات الإجازة ومطالبات المصروفات", "توزيع الموظفين على الأقسام"], en: ["Active employees and daily attendance", "Leave requests and expense claims", "Employees by department"] }
  },
  {
    id: "pos",
    accent: "#14b8a6",
    title: { ar: "نقاط البيع", en: "Point of sale" },
    desc: { ar: "متابعة مبيعات الفروع ونقاط البيع لحظيًا.", en: "Follow branch and point of sale figures live." },
    points: { ar: ["مبيعات اليوم والشهر ومتوسط الفاتورة", "الورديات المفتوحة", "المبيعات حسب طريقة الدفع"], en: ["Daily and monthly sales, average invoice", "Open shifts", "Sales by payment method"] }
  },
  {
    id: "manufacturing",
    only: "ar",
    accent: "#f97352",
    title: { ar: "التصنيع", en: "Manufacturing" },
    desc: { ar: "متابعة أوامر العمل والإنتاج من لوحة واحدة.", en: "Follow work orders and output from one dashboard." },
    points: { ar: ["أوامر العمل المفتوحة والمتأخرة", "قوائم المواد النشطة", "الكمية المنتجة وأعلى الأصناف"], en: ["Open and late work orders", "Active bills of materials", "Produced quantity and top items"] }
  },
  {
    id: "reports",
    accent: "#6366f1",
    title: { ar: "التقارير والإحصاءات", en: "Reports and statistics" },
    desc: { ar: "إنشاء التقارير وتحليلها من مساحة عمل واحدة.", en: "Create and analyse reports from one workspace." },
    points: { ar: ["تقارير محفوظة ومفضلة", "مصادر بيانات متعددة", "متابعة نشاط تشغيل التقارير"], en: ["Saved and favorite reports", "Multiple data sources", "Report run activity"] }
  },
  {
    id: "chat",
    accent: "#f0a04b",
    title: { ar: "تواصل الفريق", en: "Team chat" },
    desc: { ar: "محادثات لحظية بين الفريق مرتبطة بتنفيذ المهام.", en: "Live team conversations linked to task work." },
    points: { ar: ["محادثات فردية وجماعية", "بحث في المحادثات", "متابعة تنفيذ التاسكات"], en: ["Direct and group chats", "Search across conversations", "Follow task execution"] }
  },
  {
    id: "tasks",
    accent: "#ff7a7a",
    title: { ar: "مدير التاسكات", en: "Task manager" },
    desc: { ar: "حالة المهام والتسليمات حسب صلاحيات كل حساب.", en: "Task and handover status, scoped to each account." },
    points: { ar: ["المهام المفتوحة والمتأخرة والمكتملة", "التسليمات ومعدل القبول", "المهام حسب الأولوية"], en: ["Open, overdue and completed tasks", "Handovers and acceptance rate", "Tasks by priority"] }
  }
];

const copy = {
  ar: {
    eyebrow: "ERPNext · ERP Circle · شاهد النظام وهو يعمل",
    title: "حلول ERP لإدارة الموارد",
    lead: "شاهد وحدات النظام من الداخل: تنقل بين الشاشات واضغط على أي شاشة لتكبيرها.",
    list: "شاشات النظام",
    prev: "الشاشة السابقة",
    next: "الشاشة التالية",
    play: "تشغيل العرض",
    pause: "إيقاف العرض",
    zoom: "تكبير الشاشة",
    close: "إغلاق",
    cta: "اطلب عرضًا حيًّا",
    arrow: "←"
  },
  en: {
    eyebrow: "ERPNext · ERP Circle · SEE IT IN ACTION",
    title: "ERP solutions for resource management",
    lead: "See the system modules from the inside. Move between the screens and press any one to enlarge it.",
    list: "System screens",
    prev: "Previous screen",
    next: "Next screen",
    play: "Play slideshow",
    pause: "Pause slideshow",
    zoom: "Enlarge screen",
    close: "Close",
    cta: "Request a live demo",
    arrow: "→"
  }
};

// Shortest circular distance from the active card: negative is behind, positive is ahead.
function offset(i: number, index: number, total: number) {
  const distance = (i - index + total) % total;
  return distance > total / 2 ? distance - total : distance;
}

export default function ScreensShowcase({ market, locale, content }: { market: MarketCode; locale: LocaleCode; content?: Stored }) {
  const base = copy[locale];
  // A saved lead written for the old video player does not fit the screens.
  const lead = content?.body && !/فيديو|video/i.test(content.body) ? content.body : base.lead;
  const t = { ...base, eyebrow: content?.eyebrow || base.eyebrow, title: content?.title || base.title, lead };
  const shown = screens.filter((screen) => !screen.only || screen.only === locale);
  const total = shown.length;
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState(false);
  const [paused, setPaused] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  const [zoomed, setZoomed] = useState(false);
  const active = shown[index];
  const running = visible && !hover && !paused && !zoomed;

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setSeen(true);
    }, { threshold: 0.3 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function go(step: number) {
    setIndex((current) => (current + step + total) % total);
  }

  function keys(event: ReactKeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const forward = locale === "ar" ? "ArrowLeft" : "ArrowRight";
    go(event.key === forward ? 1 : -1);
  }

  function press(i: number) {
    if (swiped.current) return;
    if (i !== index) {
      setIndex(i);
      return;
    }
    setZoomed(true);
    dialogRef.current?.showModal();
  }

  function down(event: ReactPointerEvent) {
    startX.current = event.clientX;
    swiped.current = false;
  }

  function up(event: ReactPointerEvent) {
    if (startX.current === null) return;
    const moved = event.clientX - startX.current;
    startX.current = null;
    if (Math.abs(moved) < 45) return;
    swiped.current = true;
    go((moved < 0 ? 1 : -1) * (locale === "ar" ? -1 : 1));
  }

  function tilt(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--px", String(((event.clientX - box.left) / box.width - 0.5) * 2));
    event.currentTarget.style.setProperty("--py", String(((event.clientY - box.top) / box.height - 0.5) * 2));
  }

  function untilt(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--px");
    event.currentTarget.style.removeProperty("--py");
    setHover(false);
  }

  return (
    <section className={styles.stage} id="erp-demo" aria-labelledby="erp-demo-title" style={{ "--accent": active.accent } as CSSProperties}>
      <div className={styles.bg} aria-hidden="true">
        <i className={styles.floor} />
        <i className={styles.glow} />
        {Array.from({ length: 14 }, (_, i) => <i key={i} className={styles.spark} style={{ "--i": i } as CSSProperties} />)}
      </div>
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h2 id="erp-demo-title">{t.title}</h2>
          <p className={styles.lead}>{t.lead}</p>
        </div>

        <div
          className={`${styles.deck} ${seen ? styles.seen : ""}`}
          ref={stageRef}
          role="group"
          aria-roledescription="carousel"
          aria-label={t.list}
          onKeyDown={keys}
          onPointerDown={down}
          onPointerUp={up}
          onPointerMove={tilt}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") setHover(true); }}
          onPointerLeave={untilt}
        >
          {shown.map((screen, i) => {
            const o = offset(i, index, total);
            return (
              <button
                type="button"
                key={screen.id}
                className={`${styles.card} ${o === 0 ? styles.front : ""}`}
                style={{ "--o": o, "--a": Math.abs(o), "--c": screen.accent, "--d": `${Math.abs(o) * 90}ms`, zIndex: total - Math.abs(o) } as CSSProperties}
                tabIndex={o === 0 ? 0 : -1}
                aria-hidden={Math.abs(o) > 2}
                aria-label={o === 0 ? `${t.zoom}: ${screen.title[locale]}` : screen.title[locale]}
                onClick={() => press(i)}
              >
                <span className={styles.bar}>
                  <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
                  <span className={styles.barTitle}>NDS ERP · {screen.title[locale]}</span>
                </span>
                <span className={styles.shot}>
                  <img src={`/images/screens/${locale}/${screen.id}.webp?v=2`} alt={screen.title[locale]} loading="lazy" decoding="async" draggable={false} />
                  <i className={styles.shine} aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>

        <div className={styles.caption} key={active.id} aria-live={running ? "off" : "polite"}>
          <h3>{active.title[locale]}</h3>
          <p>{active.desc[locale]}</p>
          <ul>{active.points[locale].map((point) => <li key={point}>{point}</li>)}</ul>
        </div>

        <div className={styles.nav}>
          <button type="button" className={styles.ctl} onClick={() => go(-1)} aria-label={t.prev}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={locale === "ar" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} /></svg>
          </button>
          <ol className={styles.steps}>
            {shown.map((screen, i) => (
              <li key={screen.id}>
                <button type="button" className={i === index ? styles.on : ""} aria-current={i === index ? "true" : undefined} aria-label={screen.title[locale]} onClick={() => setIndex(i)}>
                  {i === index && <i style={{ animationPlayState: running ? "running" : "paused" }} onAnimationEnd={() => go(1)} />}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className={styles.ctl} onClick={() => go(1)} aria-label={t.next}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={locale === "ar" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} /></svg>
          </button>
          <button type="button" className={styles.ctl} onClick={() => setPaused(!paused)} aria-label={paused ? t.play : t.pause} aria-pressed={paused}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M8 5v14M16 5v14"} /></svg>
          </button>
        </div>
        <a className={styles.cta} href={`/${market}/${locale}/request-proposal`}>{t.cta} <span aria-hidden="true">{t.arrow}</span></a>
      </div>

      <dialog ref={dialogRef} className={styles.zoom} onClose={() => setZoomed(false)} onClick={() => dialogRef.current?.close()} aria-label={active.title[locale]}>
        {zoomed && <img src={`/images/screens/${locale}/${active.id}.webp?v=2`} alt={active.title[locale]} />}
        <button type="button" className={styles.ctl} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </dialog>
    </section>
  );
}
