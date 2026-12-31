"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import type { LocaleCode } from "@/lib/content-api";
import styles from "./screens-showcase.module.css";

type Text = Record<LocaleCode, string>;
type Screen = { id: string; only?: LocaleCode; accent: string; title: Text; desc: Text; tags: Record<LocaleCode, string[]> };

const screens: Screen[] = [
  {
    id: "home",
    accent: "#e05a9c",
    title: { ar: "الشاشة الرئيسية", en: "Home screen" },
    desc: { ar: "كل وحدات النظام والإجراءات السريعة في مكان واحد.", en: "Every module and quick action in one place." },
    tags: { ar: ["الوحدات", "إجراءات سريعة", "بحث موحد"], en: ["Modules", "Quick actions", "Unified search"] }
  },
  {
    id: "zatca",
    accent: "#d4af37",
    title: { ar: "التكامل مع زاتكا", en: "ZATCA integration" },
    desc: { ar: "متابعة الفواتير المقبولة والمرفوضة ومسار الفاتورة حتى الأرشفة.", en: "Track accepted and rejected invoices and the journey to the archive." },
    tags: { ar: ["فوترة إلكترونية", "رمز QR", "XML"], en: ["E-invoicing", "QR code", "XML"] }
  },
  {
    id: "accounts",
    accent: "#3fbf8f",
    title: { ar: "لوحة الحسابات", en: "Accounts dashboard" },
    desc: { ar: "الأرباح والإيرادات والمصروفات وأعمار الديون في شاشة واحدة.", en: "Profit, revenue, expenses and receivables aging on one screen." },
    tags: { ar: ["مؤشرات لحظية", "أعمار الديون", "رسوم بيانية"], en: ["Live indicators", "Aging", "Charts"] }
  },
  {
    id: "sales",
    accent: "#3b9dff",
    title: { ar: "فاتورة المبيعات", en: "Sales invoice" },
    desc: { ar: "إدخال سريع للأصناف مع احتساب الضريبة والإجمالي تلقائيًا.", en: "Fast item entry with automatic VAT and totals." },
    tags: { ar: ["مسح الباركود", "ضريبة VAT", "تحديث المخزون"], en: ["Barcode scan", "VAT", "Stock update"] }
  },
  {
    id: "purchases",
    accent: "#a98bff",
    title: { ar: "فاتورة المشتريات", en: "Purchase invoice" },
    desc: { ar: "فواتير الموردين وربطها بالأصناف والمدفوعات في مسار واضح.", en: "Supplier bills tied to items and payments in one clear flow." },
    tags: { ar: ["الموردين", "الأصناف", "المدفوعات"], en: ["Suppliers", "Items", "Payments"] }
  },
  {
    id: "stock",
    only: "ar",
    accent: "#22b8cf",
    title: { ar: "لوحة المخازن", en: "Stock dashboard" },
    desc: { ar: "قيمة المخزون وحركة الوارد والصادر وحالات النقص.", en: "Stock value, movement and shortages." },
    tags: { ar: ["المستودعات", "حركة المخزون", "إعادة الطلب"], en: ["Warehouses", "Movement", "Reorder"] }
  },
  {
    id: "hr",
    accent: "#2fbf71",
    title: { ar: "الموارد البشرية", en: "Human resources" },
    desc: { ar: "الموظفون والحضور والإجازات ومطالبات المصروفات.", en: "Employees, attendance, leave and expense claims." },
    tags: { ar: ["الحضور", "الإجازات", "الأقسام"], en: ["Attendance", "Leave", "Departments"] }
  },
  {
    id: "pos",
    accent: "#14b8a6",
    title: { ar: "نقاط البيع", en: "Point of sale" },
    desc: { ar: "مبيعات اليوم والشهر والورديات وطرق الدفع.", en: "Daily and monthly sales, shifts and payment methods." },
    tags: { ar: ["الورديات", "طرق الدفع", "مبيعات لحظية"], en: ["Shifts", "Payments", "Live sales"] }
  },
  {
    id: "manufacturing",
    only: "ar",
    accent: "#f97352",
    title: { ar: "التصنيع", en: "Manufacturing" },
    desc: { ar: "أوامر العمل وقوائم المواد والكميات المنتجة.", en: "Work orders, bills of materials and output." },
    tags: { ar: ["أوامر العمل", "قوائم المواد", "الإنتاج"], en: ["Work orders", "BOM", "Production"] }
  },
  {
    id: "reports",
    accent: "#6366f1",
    title: { ar: "التقارير والإحصاءات", en: "Reports and statistics" },
    desc: { ar: "أنشئ تقاريرك وتابع تشغيلها من مساحة واحدة.", en: "Build reports and follow their runs from one workspace." },
    tags: { ar: ["تقارير محفوظة", "مصادر البيانات", "تحليلات"], en: ["Saved reports", "Data sources", "Analytics"] }
  },
  {
    id: "chat",
    only: "ar",
    accent: "#f0a04b",
    title: { ar: "تواصل الفريق", en: "Team chat" },
    desc: { ar: "محادثات لحظية فردية وجماعية مرتبطة بتنفيذ المهام.", en: "Instant direct and group chats linked to task work." },
    tags: { ar: ["محادثات لحظية", "مجموعات", "متابعة المهام"], en: ["Instant chat", "Groups", "Task follow-up"] }
  },
  {
    id: "tasks",
    only: "ar",
    accent: "#ff7a7a",
    title: { ar: "مدير التاسكات", en: "Task manager" },
    desc: { ar: "حالة المهام والتسليمات وتدفق المسؤولية بين الفرق.", en: "Task status, handovers and responsibility across teams." },
    tags: { ar: ["المهام", "التسليمات", "الأولويات"], en: ["Tasks", "Handovers", "Priorities"] }
  }
];

const copy = {
  ar: {
    eyebrow: "NDS ERP · من داخل النظام",
    title: "شاشات حقيقية تدير أعمالك",
    lead: "من الفوترة الإلكترونية إلى متابعة الفريق: تنقل بين الشاشات واضغط على أي شاشة لتكبيرها.",
    list: "شاشات النظام",
    prev: "الشاشة السابقة",
    next: "الشاشة التالية",
    play: "تشغيل العرض",
    pause: "إيقاف العرض",
    zoom: "تكبير الشاشة",
    close: "إغلاق"
  },
  en: {
    eyebrow: "NDS ERP · INSIDE THE SYSTEM",
    title: "Real screens that run your business",
    lead: "From e-invoicing to team follow-up: move between the screens and press any one to enlarge it.",
    list: "System screens",
    prev: "Previous screen",
    next: "Next screen",
    play: "Play slideshow",
    pause: "Pause slideshow",
    zoom: "Enlarge screen",
    close: "Close"
  }
};

// Shortest circular distance from the active card: negative is behind, positive is ahead.
function offset(i: number, index: number, total: number) {
  const distance = (i - index + total) % total;
  return distance > total / 2 ? distance - total : distance;
}

export default function ScreensShowcase({ locale }: { locale: LocaleCode }) {
  const t = copy[locale];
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
    <section className={styles.stage} id="erp-screens" aria-labelledby="erp-screens-title" style={{ "--accent": active.accent } as CSSProperties}>
      <div className={styles.bg} aria-hidden="true">
        <i className={styles.floor} />
        <i className={styles.glow} />
        {Array.from({ length: 14 }, (_, i) => <i key={i} className={styles.spark} style={{ "--i": i } as CSSProperties} />)}
      </div>
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h2 id="erp-screens-title">{t.title}</h2>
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
                  <img src={`/images/screens/${locale}/${screen.id}.webp`} alt={screen.title[locale]} loading="lazy" decoding="async" draggable={false} />
                  <i className={styles.shine} aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>

        <div className={styles.caption} key={active.id} aria-live={running ? "off" : "polite"}>
          <h3>{active.title[locale]}</h3>
          <p>{active.desc[locale]}</p>
          <ul>{active.tags[locale].map((tag) => <li key={tag}>{tag}</li>)}</ul>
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
      </div>

      <dialog ref={dialogRef} className={styles.zoom} onClose={() => setZoomed(false)} onClick={() => dialogRef.current?.close()} aria-label={active.title[locale]}>
        {zoomed && <img src={`/images/screens/${locale}/${active.id}.webp`} alt={active.title[locale]} />}
        <button type="button" className={styles.ctl} aria-label={t.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </dialog>
    </section>
  );
}
