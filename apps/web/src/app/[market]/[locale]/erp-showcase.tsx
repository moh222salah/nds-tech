"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import styles from "./erp-showcase.module.css";
import type { Stored } from "@/lib/site-sections";

type Text = Record<LocaleCode, string>;
type Item = { id: string; src: string; icon: string; title: Text; desc: Text; points: Record<LocaleCode, string[]> };

const items: Item[] = [
  {
    id: "overview",
    src: "/videos/erp-overview.mp4",
    icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    title: { ar: "نظرة عامة على النظام", en: "System overview" },
    desc: { ar: "جولة سريعة في لوحة التحكم والوحدات المترابطة.", en: "A quick tour of the dashboard and the connected modules." },
    points: { ar: ["لوحات متابعة لحظية", "وحدات مترابطة ببيانات واحدة", "تقارير جاهزة للإدارة"], en: ["Live dashboards", "Connected modules on one dataset", "Management-ready reports"] }
  },
  {
    id: "zatca",
    src: "/videos/zatca-einvoice.mp4",
    icon: "M7 3h8l4 4v14H7zM15 3v4h4M10 14l2 2 4-4",
    title: { ar: "الفوترة الإلكترونية ZATCA", en: "ZATCA e-invoicing" },
    desc: { ar: "إصدار فواتير ضريبية إلكترونية متوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك.", en: "Issue electronic tax invoices that meet ZATCA requirements." },
    points: { ar: ["فواتير ضريبية إلكترونية جاهزة للامتثال", "رمز QR وتقارير الفاتورة", "ربط مباشر بالمبيعات والحسابات"], en: ["Compliance-ready tax invoices", "QR code and invoice reporting", "Directly linked to sales and accounts"] }
  },
  {
    id: "accounts",
    src: "/videos/accounts.mp4",
    icon: "M3 20h18M6 16v-5M11 16V6M16 16v-8",
    title: { ar: "الحسابات", en: "Accounts" },
    desc: { ar: "دفتر أستاذ وقيود وتقارير مالية تتحدث تلقائيًا مع كل عملية.", en: "Ledger, journal entries and financial reports that update with every transaction." },
    points: { ar: ["دليل حسابات وقيود يومية", "ميزان مراجعة وقوائم مالية", "ربط تلقائي بالمبيعات والمشتريات"], en: ["Chart of accounts and journal entries", "Trial balance and financial statements", "Automatically linked to sales and purchasing"] }
  },
  {
    id: "sales",
    src: "/videos/sales-invoice.mp4",
    icon: "M4 8h16l-1.5 12h-13zM9 8a3 3 0 0 1 6 0",
    title: { ar: "فاتورة المبيعات", en: "Sales invoice" },
    desc: { ar: "من عرض السعر إلى الفاتورة والتحصيل في مسار واحد واضح.", en: "From quotation to invoice and collection in one clear flow." },
    points: { ar: ["أوامر بيع وفواتير ضريبية", "متابعة التحصيل والمديونيات", "أثر مباشر على المخزون والحسابات"], en: ["Sales orders and tax invoices", "Collection and receivables tracking", "Direct effect on stock and accounts"] }
  },
  {
    id: "purchases",
    src: "/videos/purchase-invoice.mp4",
    icon: "M3 4h2l2 12h11l2-8H6M9 20h.01M17 20h.01",
    title: { ar: "فاتورة المشتريات", en: "Purchase invoice" },
    desc: { ar: "تسجيل فواتير الموردين وربطها بالاستلام والمدفوعات.", en: "Record supplier bills and tie them to receipts and payments." },
    points: { ar: ["أوامر شراء واستلام مخزني", "فواتير موردين ومدفوعات", "تكلفة دقيقة تنعكس على الحسابات"], en: ["Purchase orders and stock receipts", "Supplier bills and payments", "Accurate cost flowing into accounts"] }
  }
];

const copy = {
  ar: {
    eyebrow: "ERPNext · ERP Circle · شاهد النظام وهو يعمل",
    title: "حلول ERP لإدارة الموارد",
    lead: "شاهد وحدات النظام وهي تعمل: اختر وحدة ليعرض الفيديو مسارها خطوة بخطوة.",
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    mute: "كتم الصوت",
    unmute: "تشغيل الصوت",
    enterFs: "ملء الشاشة",
    exitFs: "إنهاء ملء الشاشة",
    seek: "التقدم في الفيديو",
    failed: "تعذر تحميل الفيديو.",
    list: "فيديوهات النظام",
    extras: "وحدات أخرى ضمن النظام:",
    more: ["الموارد البشرية", "المخزون والمستودعات", "التصنيع", "إدارة العملاء CRM"],
    cta: "اطلب عرضًا حيًّا",
    arrow: "←"
  },
  en: {
    eyebrow: "ERPNext · ERP Circle · SEE IT IN ACTION",
    title: "ERP solutions for resource management",
    lead: "Watch the system modules at work. Pick a module and the video walks through its flow, step by step.",
    play: "Play",
    pause: "Pause",
    mute: "Mute",
    unmute: "Unmute",
    enterFs: "Full screen",
    exitFs: "Exit full screen",
    seek: "Video progress",
    failed: "Unable to load the video.",
    list: "System videos",
    extras: "More modules in the system:",
    more: ["Human resources", "Inventory & warehouses", "Manufacturing", "Customer relations (CRM)"],
    cta: "Request a live demo",
    arrow: "→"
  }
};

type FullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export default function ErpShowcase({ market, locale, content }: { market: MarketCode; locale: LocaleCode; content?: Stored }) {
  const base = copy[locale];
  const t = { ...base, eyebrow: content?.eyebrow || base.eyebrow, title: content?.title || base.title, lead: content?.body || base.lead };
  const [index, setIndex] = useState(0);
  const [intent, setIntent] = useState(false);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const active = items[index];

  // Autoplay (muted) only when the visitor has not asked for reduced motion.
  useEffect(() => {
    setIntent(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Play only while the player is on screen.
  useEffect(() => {
    const node = deckRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    if (visible && intent) video.play().catch(() => setPlaying(false));
    else video.pause();
  }, [index, visible, intent, muted]);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === screenRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function select(next: number) {
    if (next !== index) {
      setProgress(0);
      setLoading(true);
      setFailed(false);
      setPlaying(false);
    }
    setIndex(next);
    setIntent(true);
  }

  function ended() {
    if (index < items.length - 1) {
      select(index + 1);
      return;
    }
    // End of the playlist: back to the first video, paused.
    setIntent(false);
    setPlaying(false);
    setProgress(0);
    setLoading(true);
    setIndex(0);
  }

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      setIntent(false);
      video.pause();
    } else {
      setIntent(true);
      video.play().catch(() => undefined);
    }
  }

  function seek(value: number) {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = (value / 1000) * video.duration;
    setProgress(value / 1000);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const screen = screenRef.current;
    if (screen && screen.requestFullscreen) screen.requestFullscreen().catch(() => undefined);
    else (videoRef.current as FullscreenVideo | null)?.webkitEnterFullscreen?.();
  }

  function tilt(event: ReactPointerEvent<HTMLDivElement>) {
    const frame = frameRef.current;
    if (!frame || fullscreen || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    frame.style.setProperty("--px", String(((event.clientX - box.left) / box.width - 0.5) * 2));
    frame.style.setProperty("--py", String(((event.clientY - box.top) / box.height - 0.5) * 2));
  }

  function untilt() {
    frameRef.current?.style.removeProperty("--px");
    frameRef.current?.style.removeProperty("--py");
  }

  const percent = Math.max(0, Math.min(100, progress * 100));

  return (
    <section className={styles.stage} id="erp-demo" aria-labelledby="erp-demo-title">
      <div className={styles.bg} aria-hidden="true">
        <i className={styles.grid} />
        <i className={`${styles.orb} ${styles.orbA}`} />
        <i className={`${styles.orb} ${styles.orbB}`} />
      </div>
      <div className={styles.wrap}>
        <div className={styles.head}>
          <p className={styles.eyebrow}>{t.eyebrow}</p>
          <h2 id="erp-demo-title">{t.title}</h2>
          <p className={styles.lead}>{t.lead}</p>
        </div>

        <div className={styles.layout}>
          <div className={styles.deck} ref={deckRef} onPointerMove={tilt} onPointerLeave={untilt}>
            <div className={styles.frame} ref={frameRef}>
              <div className={styles.bar}>
                <span className={styles.dots} aria-hidden="true"><i /><i /><i /></span>
                <span className={styles.barTitle}>NDS ERP · {active.title[locale]}</span>
                <span className={styles.count} dir="ltr">{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
              </div>
              <div className={styles.screen} ref={screenRef}>
                <video
                  key={active.id}
                  ref={videoRef}
                  className={styles.video}
                  src={active.src}
                  aria-label={active.title[locale]}
                  preload="metadata"
                  playsInline
                  muted
                  controlsList="nodownload"
                  onClick={toggle}
                  onTimeUpdate={() => {
                    const video = videoRef.current;
                    if (video && video.duration) setProgress(video.currentTime / video.duration);
                  }}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onPlaying={() => { setLoading(false); setPlaying(true); }}
                  onWaiting={() => setLoading(true)}
                  onCanPlay={() => setLoading(false)}
                  onError={() => { setFailed(true); setLoading(false); }}
                  onEnded={ended}
                />
                {loading && !failed && <span className={styles.loader} aria-hidden="true"><i /></span>}
                {failed && <p className={styles.failed} role="alert">{t.failed}</p>}
                <div className={styles.thin} aria-hidden="true"><i style={{ width: `${percent}%` }} /></div>
                <div className={`${styles.controls} ${playing ? "" : styles.show}`}>
                  <button type="button" className={styles.ctl} onClick={toggle} aria-label={playing ? t.pause : t.play}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      {playing ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
                    </svg>
                  </button>
                  <input
                    className={styles.seek}
                    type="range"
                    min={0}
                    max={1000}
                    step={1}
                    value={Math.round(progress * 1000)}
                    onChange={(event) => seek(Number(event.target.value))}
                    aria-label={t.seek}
                    style={{ "--p": `${percent}%` } as CSSProperties}
                  />
                  <button type="button" className={styles.ctl} onClick={() => setMuted(!muted)} aria-label={muted ? t.unmute : t.mute} aria-pressed={muted}>
                    <svg className={styles.stroke} viewBox="0 0 24 24" aria-hidden="true">
                      {muted
                        ? <path d="M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6" />
                        : <path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
                    </svg>
                  </button>
                  <button type="button" className={styles.ctl} onClick={toggleFullscreen} aria-label={fullscreen ? t.exitFs : t.enterFs}>
                    <svg className={styles.stroke} viewBox="0 0 24 24" aria-hidden="true">
                      {fullscreen
                        ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                        : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <ol className={styles.list} aria-label={t.list}>
            {items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`${styles.item} ${i === index ? styles.itemActive : ""}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => select(i)}
                >
                  <span className={styles.icon}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} /></svg>
                  </span>
                  <span className={styles.itemText}>
                    <strong className={styles.itemTitle}>{item.title[locale]}</strong>
                    <span className={styles.desc}>{item.desc[locale]}</span>
                    <span className={styles.more}>
                      <span className={styles.points}>
                        {item.points[locale].map((point) => <span key={point}>{point}</span>)}
                      </span>
                    </span>
                  </span>
                  {i === index && <span className={styles.meter} style={{ width: `${percent}%` }} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.extras}>
          <span className={styles.extrasLabel}>{t.extras}</span>
          <ul className={styles.chips}>{t.more.map((name) => <li key={name}>{name}</li>)}</ul>
          <a className={styles.cta} href={`/${market}/${locale}/request-proposal`}>{t.cta} <span aria-hidden="true">{t.arrow}</span></a>
        </div>
      </div>
    </section>
  );
}
