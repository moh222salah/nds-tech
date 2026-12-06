"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Icon } from "./admin-icons";
import { loadLeads, loadOverview, type LeadRow, type OverviewData } from "./admin-data";
import { useLeads } from "./admin-leads-live";
import type { AdminLocale } from "./admin-i18n";
import OvInsights from "./admin-insights";
import "./admin-command.css";

const STATUS = ["draft", "in_review", "approved", "scheduled", "published"] as const;
type StatusKey = (typeof STATUS)[number];
const LEAD_STATUS = ["new", "contacted", "qualified", "converted", "closed"] as const;
const LEAD_COLOR: Record<string, string> = { new: "#2bb3a9", contacted: "#38a3e8", qualified: "#7c6cd6", converted: "#1f9d62", closed: "#9fb0c4" };
const STATUS_COLOR: Record<StatusKey, string> = { draft: "#9fb0c4", in_review: "#e0a526", approved: "#2bb3a9", scheduled: "#7c6cd6", published: "#164e8f" };
const DAYS = 14;

const ar = {
  title: "مركز قيادة NDS", live: "مباشر", greetAm: "صباح الخير", greetPm: "مساء الخير", heroSub: "كل ما يحدث في موقعك، لحظة بلحظة.",
  orbPublish: "المحتوى المنشور", orbPublishHint: "{p} من {n} عنصر", orbTrans: "اكتمال الترجمة", orbTransHint: "عربي · English",
  orbNew: "طلبات بانتظارك", orbNewHint: "آخر 14 يومًا: {n}", refresh: "تحديث", retry: "إعادة المحاولة", error: "تعذر تحميل المؤشرات",
  pages: "الصفحات", content: "المحتوى", leads: "طلبات التواصل", media: "الوسائط", team: "الفريق", translation: "الترجمة",
  publishRate: "نسبة النشر", newWord: "جديد", total: "الإجمالي", peak: "الذروة", unit: "طلب",
  leadsTitle: "طلبات التواصل", last14: "آخر 14 يومًا", noLeads: "لا طلبات في هذه الفترة",
  pipeline: "مسار النشر", mix: "توزيع الحالات", draft: "مسودة", in_review: "مراجعة", approved: "معتمد", scheduled: "مجدول", published: "منشور",
  leadStatus: "حالة الطلبات", markets: "الأسواق", sa: "السعودية", eg: "مصر",
  new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل", closed: "مغلق",
  requests: "آخر الطلبات", noRequests: "لا توجد طلبات بعد", activity: "النشاط الأخير", queue: "قائمة النشر", quick: "اختصارات", empty: "لا شيء هنا بعد", locked: "غير متاح لحسابك", open: "فتح", system: "النظام",
  shortcuts: [
    { key: "pages", icon: "plus", label: "صفحة جديدة" }, { key: "media", icon: "upload", label: "رفع وسائط" },
    { key: "leads", icon: "inbox", label: "الطلبات" }, { key: "publishing", icon: "send", label: "النشر" },
    { key: "seo", icon: "link", label: "التحويلات" }, { key: "security", icon: "shield", label: "الأمان" }
  ]
};
const en: typeof ar = {
  title: "NDS Command Center", live: "Live", greetAm: "Good morning", greetPm: "Good evening", heroSub: "Everything happening on your site, in real time.",
  orbPublish: "Published content", orbPublishHint: "{p} of {n} items", orbTrans: "Translation coverage", orbTransHint: "Arabic · English",
  orbNew: "Requests waiting", orbNewHint: "Last 14 days: {n}", refresh: "Refresh", retry: "Retry", error: "Could not load the indicators",
  pages: "Pages", content: "Content", leads: "Contact requests", media: "Media", team: "Team", translation: "Translation",
  publishRate: "Publish rate", newWord: "new", total: "Total", peak: "Peak", unit: "requests",
  leadsTitle: "Contact requests", last14: "Last 14 days", noLeads: "No requests in this period",
  pipeline: "Publishing pipeline", mix: "Status mix", draft: "Draft", in_review: "Review", approved: "Approved", scheduled: "Scheduled", published: "Published",
  leadStatus: "Request status", markets: "Markets", sa: "Saudi Arabia", eg: "Egypt",
  new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed",
  requests: "Latest requests", noRequests: "No requests yet", activity: "Recent activity", queue: "Publishing queue", quick: "Shortcuts", empty: "Nothing here yet", locked: "Not available for your account", open: "Open", system: "System",
  shortcuts: [
    { key: "pages", icon: "plus", label: "New page" }, { key: "media", icon: "upload", label: "Upload media" },
    { key: "leads", icon: "inbox", label: "Requests" }, { key: "publishing", icon: "send", label: "Publishing" },
    { key: "seo", icon: "link", label: "Redirects" }, { key: "security", icon: "shield", label: "Security" }
  ]
};
const T = { ar, en };

/* ---------- helpers ---------- */
function curve(p: Array<[number, number]>): string {
  if (p.length < 2) return "";
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

function rel(iso: string | null | undefined, locale: AdminLocale): string {
  if (!iso) return "";
  const diff = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(diff)) return "";
  try {
    const f = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en", { numeric: "auto" });
    const abs = Math.abs(diff);
    if (abs < 3600000) return f.format(Math.round(diff / 60000), "minute");
    if (abs < 86400000) return f.format(Math.round(diff / 3600000), "hour");
    return f.format(Math.round(diff / 86400000), "day");
  } catch {
    return "";
  }
}

function actIcon(action: string): string {
  const a = action.toLowerCase();
  if (/delet|remov|destroy/.test(a)) return "trash";
  if (/publish|approv/.test(a)) return "send";
  if (/creat|stor|add|post/.test(a)) return "plus";
  if (/updat|edit|save|put|patch/.test(a)) return "edit";
  if (/login|auth|logout/.test(a)) return "shield";
  return "pulse";
}

function useCount(value: number): number {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = value; setShown(value); return; }
    const start = performance.now();
    const origin = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - start) / 900);
      const v = Math.round(origin + (value - origin) * (1 - (1 - p) ** 3));
      from.current = v;
      setShown(v);
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

function Num({ value, suffix = "" }: { value: number; suffix?: string }) {
  return <>{useCount(value).toLocaleString("en-US")}{suffix}</>;
}

function useReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(f); }, []);
  return ready;
}

/* ---------- charts (pure SVG) ---------- */
function Ring({ value, size = 112, stroke = 10, from, to, children }: { value: number; size?: number; stroke?: number; from: string; to: string; children?: ReactNode }) {
  const id = useId().replace(/:/g, "");
  const ready = useReady();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="ov-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="ov-ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeOpacity={v ? 1 : 0}
          strokeDasharray={c} strokeDashoffset={ready ? c * (1 - v / 100) : c} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ov-ring-fg" />
      </svg>
      <div className="ov-ring-c">{children}</div>
    </div>
  );
}

function Donut({ segs, size = 132, stroke = 16, children }: { segs: Array<{ value: number; color: string }>; size?: number; stroke?: number; children?: ReactNode }) {
  const ready = useReady();
  const total = segs.reduce((a, s) => a + s.value, 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = total > 1 ? 3 : 0;
  let acc = 0;
  return (
    <div className="ov-ring" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="ov-ring-bg" />
        {total > 0 && segs.map((s, i) => {
          if (!s.value) return null;
          const share = (s.value / total) * c;
          const len = Math.max(0, share - gap);
          const offset = -acc;
          acc += share;
          return <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={`${ready ? len : 0} ${c}`} strokeDashoffset={offset} transform={`rotate(-90 ${size / 2} ${size / 2})`} className="ov-seg-arc" />;
        })}
      </svg>
      <div className="ov-ring-c">{children}</div>
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, "");
  const w = 120;
  const h = 36;
  const max = Math.max(1, ...values);
  const pts: Array<[number, number]> = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - (v / max) * (h - 8)]);
  const line = curve(pts);
  return (
    <svg className="ov-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".35" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function AreaChart({ values, labels, empty, emptyText, unit }: { values: number[]; labels: string[]; empty: boolean; emptyText: string; unit: string }) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 600, h: 220 });
  useEffect(() => {
    const el = plot.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setBox({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = box.w;
  const H = box.h;
  const padT = 20;
  const padB = 8;
  const max = Math.max(3, ...values);
  const x = (i: number) => (i / (values.length - 1)) * W;
  const y = (v: number) => H - padB - (v / max) * (H - padT - padB);
  const pts: Array<[number, number]> = values.map((v, i) => [x(i), y(v)]);
  const line = curve(pts);

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const r = (event.clientX - box.left) / box.width;
    setHover(Math.max(0, Math.min(values.length - 1, Math.round(r * (values.length - 1)))));
  }

  const px = hover === null ? 0 : (x(hover) / W) * 100;
  const tipLeft = Math.min(88, Math.max(12, px));
  return (
    <div className="ov-chart" dir="ltr">
      <div className="ov-plot" ref={plot} onPointerMove={move} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="ov-area-svg" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2bb3a9" stopOpacity=".38" /><stop offset="1" stopColor="#2bb3a9" stopOpacity="0" /></linearGradient>
            <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#164e8f" /><stop offset="1" stopColor="#2bb3a9" /></linearGradient>
          </defs>
          {[0, 1, 2, 3].map((g) => <line key={g} x1="0" x2={W} y1={padT + g * ((H - padT - padB) / 3)} y2={padT + g * ((H - padT - padB) / 3)} className="ov-grid" />)}
          <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${id}a)`} className="ov-area" />
          <path d={line} fill="none" stroke={`url(#${id}s)`} strokeWidth="3.2" strokeLinecap="round" pathLength={1} className="ov-line" />
        </svg>
        {hover !== null && !empty && (
          <>
            <i className="ov-cross" style={{ left: `${px}%` }} />
            <i className="ov-dot" style={{ left: `${px}%`, top: `${(y(values[hover]) / H) * 100}%` }} />
            <div className="ov-tip" style={{ left: `${tipLeft}%` }}><b>{values[hover]}</b> {unit}<small>{labels[hover]}</small></div>
          </>
        )}
        {empty && <div className="ov-empty-chart"><Icon name="inbox" size={22} />{emptyText}</div>}
      </div>
      <div className="ov-axis"><span>{labels[0]}</span><span>{labels[Math.floor(values.length / 2)]}</span><span>{labels[values.length - 1]}</span></div>
    </div>
  );
}

function Mix({ src }: { src: OverviewData["pages"] }) {
  if (!src || !src.total) return <span className="ov-mini"><i className="empty" /></span>;
  return <span className="ov-mini">{STATUS.map((k) => (src[k] ? <i key={k} className={`st-${k} ov-grow`} style={{ flexGrow: src[k] }} /> : null))}</span>;
}

function Bars({ label, icon, src, t }: { label: string; icon: string; src: OverviewData["pages"]; t: typeof ar }) {
  const total = src?.total ?? 0;
  return (
    <div className="ov-bar-row">
      <span className="ov-bar-label"><Icon name={icon} size={15} />{label}<b>{src ? total : "—"}</b></span>
      <span className="ov-seg">
        {src && total
          ? STATUS.map((k) => (src[k] ? <i key={k} className={`st-${k} ov-grow`} style={{ flexGrow: src[k] }} title={`${t[k]}: ${src[k]}`} /> : null))
          : <i className="empty" />}
      </span>
    </div>
  );
}

function Orb({ i, tone, icon, label, value, suffix = "", hint, gauge, spark, onClick }: {
  i: number; tone: string; icon: string; label: string; value: number; suffix?: string; hint: string; gauge?: number; spark?: number[]; onClick: () => void;
}) {
  const id = useId().replace(/:/g, "");
  const ready = useReady();
  const v = Math.max(0, Math.min(100, gauge ?? 0));
  const arc = "M10 54 A40 40 0 0 1 90 54";
  return (
    <button type="button" className={`ov-orb tone-${tone}`} style={{ "--i": i } as CSSProperties} onClick={onClick}>
      <span className="ov-orb-ic"><Icon name={icon} size={18} /></span>
      <span className="ov-orb-tx"><small>{label}</small><b dir="ltr"><Num value={value} suffix={suffix} /></b><em>{hint}</em></span>
      <span className="ov-orb-vis">
        {gauge !== undefined ? (
          <svg viewBox="0 0 100 60" aria-hidden="true">
            <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" style={{ stopColor: "var(--c1)" }} /><stop offset="1" style={{ stopColor: "var(--c2)" }} /></linearGradient></defs>
            <path d={arc} pathLength={100} className="ov-g-bg" />
            <path d={arc} pathLength={100} className="ov-g-fg" stroke={`url(#${id})`} strokeDasharray="100" strokeDashoffset={ready ? 100 - v : 100} strokeOpacity={v ? 1 : 0} />
          </svg>
        ) : spark ? <Spark values={spark} /> : null}
      </span>
      <Icon name="arrow" size={14} className="ov-orb-go" />
    </button>
  );
}

function Kpi({ i, icon, tone, label, value, suffix, badge, newWord, loading, onGo, children }: {
  i: number; icon: string; tone: string; label: string; value: number | undefined; suffix?: string; badge?: number; newWord: string; loading: boolean; onGo: () => void; children?: ReactNode;
}) {
  const n = useCount(value ?? 0);
  return (
    <button type="button" className={`ov-card ov-kpi tone-${tone}`} style={{ "--i": i } as CSSProperties} onClick={onGo}>
      <span className="ov-kpi-top">
        <span className="ov-chip"><Icon name={icon} size={18} /></span>
        {badge !== undefined && badge > 0 && <span className="ov-pill"><i />{badge} {newWord}</span>}
      </span>
      <strong className="ov-num" dir="ltr">{loading ? "…" : value === undefined ? "—" : `${n.toLocaleString("en-US")}${suffix ?? ""}`}</strong>
      <small>{label}</small>
      <span className="ov-kpi-vis">{children}</span>
    </button>
  );
}

function Head({ icon, tone, title, sub, onGo, open }: { icon: string; tone: string; title: string; sub?: string; onGo?: () => void; open?: string }) {
  return (
    <header className="ov-head">
      <span className={`ov-chip tone-${tone}`}><Icon name={icon} size={16} /></span>
      <div><h3>{title}</h3>{sub ? <small>{sub}</small> : null}</div>
      {onGo && <button type="button" className="ov-go" onClick={onGo} aria-label={open} title={open}><Icon name="arrow" size={15} className="ov-arrow" /></button>}
    </header>
  );
}

/* ---------- dashboard ---------- */
export default function Overview({ analytics, onNavigate, locale, userName = "" }: { onNavigate: (key: string) => void; locale: AdminLocale; userName?: string ; analytics?: ReactNode}) {
  const t = T[locale];
  const intlLocale = locale === "ar" ? "ar-EG-u-nu-latn" : "en-US";
  const [data, setData] = useState<OverviewData | null>(null);
  const live = useLeads();
  const leads = live.leads;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);
  const alive = useRef(true);

  const run = useCallback(async (force: boolean) => {
    setRefreshing(true);
    try {
      const overview = await loadOverview(force);
      if (!alive.current) return;
      setData(overview);
      setError(false);
      setUpdated(new Date());
    } catch {
      if (alive.current) setError(true);
    } finally {
      if (alive.current) { setLoading(false); setRefreshing(false); }
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void run(false);
    const id = window.setInterval(() => void run(true), 60000);
    return () => { alive.current = false; window.clearInterval(id); };
  }, [run]);

  const stats = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const base = start.getTime() - (DAYS - 1) * 864e5;
    const series = Array.from({ length: DAYS }, () => 0);
    const byStatus: Record<string, number> = {};
    const byMarket: Record<string, number> = {};
    for (const lead of leads) {
      if (lead.status) byStatus[lead.status] = (byStatus[lead.status] ?? 0) + 1;
      if (typeof lead.market === "string") byMarket[lead.market] = (byMarket[lead.market] ?? 0) + 1;
      const ts = lead.created_at ? new Date(lead.created_at).getTime() : NaN;
      if (Number.isNaN(ts)) continue;
      const idx = Math.floor((ts - base) / 864e5);
      if (idx >= 0 && idx < DAYS) series[idx] += 1;
    }
    const fmt = new Intl.DateTimeFormat(intlLocale, { day: "numeric", month: "short" });
    return {
      series,
      labels: series.map((_, i) => fmt.format(new Date(base + i * 864e5 + 432e5))),
      byStatus,
      byMarket,
      sum: series.reduce((a, b) => a + b, 0),
      peak: Math.max(0, ...series)
    };
  }, [leads, intlLocale]);

  const pages = data?.pages ?? null;
  const content = data?.content ?? null;
  const count = (k: StatusKey) => (pages?.[k] ?? 0) + (content?.[k] ?? 0);
  const totalAll = (pages?.total ?? 0) + (content?.total ?? 0);
  const publishRate = totalAll ? Math.round((count("published") / totalAll) * 100) : 0;
  const translation = data?.translation_completion ?? 0;
  const newLeads = live.loaded ? leads.filter((lead) => lead.status === "new").length : (data?.leads?.new ?? 0);
  const review = data?.pending_review ?? 0;
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { weekday: "long", day: "numeric", month: "long" }), [intlLocale]);
  const timeFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { hour: "2-digit", minute: "2-digit" }), [intlLocale]);
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(intlLocale, { month: "short" }), [intlLocale]);
  const go = onNavigate;
  const first = userName.trim().split(/\s+/)[0] || "NDS";
  const greet = new Date().getHours() < 12 ? t.greetAm : t.greetPm;
  const activity = (data?.activity ?? []).slice(0, 6);
  const queue = (data?.scheduled ?? []).slice(0, 5);
  const recent = leads.slice(0, 6);
  const flow = [
    { k: "draft", icon: "edit" }, { k: "in_review", icon: "clock" }, { k: "approved", icon: "check" },
    { k: "scheduled", icon: "calendar" }, { k: "published", icon: "send" }
  ] as const;
  const leadSegs = LEAD_STATUS.map((k) => ({ k, value: stats.byStatus[k] ?? 0, color: LEAD_COLOR[k] }));
  const marketTotal = (stats.byMarket.sa ?? 0) + (stats.byMarket.eg ?? 0);
  const rise = (i: number) => ({ "--i": i } as CSSProperties);

  return (
    <div className="ov">
      {error && (
        <div className="ov-error" role="alert"><Icon name="x" size={16} /><span>{t.error}</span><button type="button" onClick={() => void run(true)}>{t.retry}</button></div>
      )}

      <div className="ov-first">
      <section className="ov-hero" style={rise(0)}>
        <i className="ov-blob a" aria-hidden="true" />
        <i className="ov-blob b" aria-hidden="true" />
        <div className="ov-hero-main">
          <span className="ov-eyebrow"><i className="ov-live" /><b>{t.title}</b><em suppressHydrationWarning>{dateFmt.format(new Date())}</em></span>
          <h2 suppressHydrationWarning>{greet}{locale === "ar" ? "،" : ","} <span className="ov-name">{first}</span><Icon name="sparkles" size={22} className="ov-spk" /></h2>
          <p className="ov-hero-sub">{t.heroSub}</p>
          <div className="ov-hero-meta">
            <button type="button" className="ov-chipbtn hot" onClick={() => go("leads")}><Icon name="inbox" size={14} />{newLeads} {t.newWord}</button>
            <button type="button" className="ov-chipbtn" onClick={() => go("publishing")}><Icon name="clock" size={14} />{review} {t.in_review}</button>
            <span className="ov-meta"><Icon name="clock" size={14} />{updated ? timeFmt.format(updated) : "…"}</span>
            <button type="button" className={`ov-refresh ${refreshing ? "spin" : ""}`} onClick={() => void run(true)} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button>
          </div>
        </div>
        <div className="ov-orbs">
          <Orb i={1} tone="blue" icon="send" label={t.orbPublish} value={publishRate} suffix="%" gauge={publishRate} hint={t.orbPublishHint.replace("{p}", String(count("published"))).replace("{n}", String(totalAll))} onClick={() => go("publishing")} />
          <Orb i={2} tone="amber" icon="translate" label={t.orbTrans} value={translation} suffix="%" gauge={translation} hint={t.orbTransHint} onClick={() => go("pages")} />
          <Orb i={3} tone="teal" icon="inbox" label={t.orbNew} value={newLeads} spark={stats.series} hint={t.orbNewHint.replace("{n}", String(stats.sum))} onClick={() => go("leads")} />
        </div>
      </section>

      <div className="ov-kpis">
        <Kpi i={1} icon="file" tone="blue" label={t.pages} value={pages?.total} loading={loading} newWord={t.newWord} onGo={() => go("pages")}><Mix src={pages} /></Kpi>
        <Kpi i={2} icon="layers" tone="violet" label={t.content} value={content?.total} loading={loading} newWord={t.newWord} onGo={() => go("services")}><Mix src={content} /></Kpi>
        <Kpi i={3} icon="inbox" tone="teal" label={t.leads} value={live.loaded && data?.leads ? live.total : data?.leads?.total} badge={newLeads} loading={loading} newWord={t.newWord} onGo={() => go("leads")}>{leads.length > 0 ? <Spark values={stats.series} /> : <span className="ov-mini"><i className="empty" /></span>}</Kpi>
        <Kpi i={4} icon="image" tone="amber" label={t.media} value={data?.media?.total} loading={loading} newWord={t.newWord} onGo={() => go("media")}><span className="ov-mini"><i className="empty" /></span></Kpi>
        <Kpi i={5} icon="users" tone="rose" label={t.team} value={data?.users?.total} loading={loading} newWord={t.newWord} onGo={() => go("users")}><span className="ov-mini"><i className="empty" /></span></Kpi>
        <Kpi i={6} icon="translate" tone="green" label={t.translation} value={data ? translation : undefined} suffix="%" loading={loading} newWord={t.newWord} onGo={() => go("pages")}>
          <span className="ov-mini"><i className="ov-grow" style={{ flexGrow: translation, background: "linear-gradient(90deg,#1f9d62,#6fd9a0)" }} /><i className="empty" style={{ flexGrow: Math.max(0.001, 100 - translation) }} /></span>
        </Kpi>
      </div>

      <div className="ov-screen">
<section className="ov-card ov-c-leads" style={rise(7)}>
          <Head icon="trend" tone="teal" title={t.leadsTitle} sub={t.last14} onGo={() => go("leads")} open={t.open} />
          <div className="ov-stats">
            <span><b><Num value={stats.sum} /></b><small>{t.total}</small></span>
            <span><b><Num value={stats.peak} /></b><small>{t.peak}</small></span>
          </div>
          {loading ? <div className="ov-skel" style={{ height: 230 }} /> : <AreaChart values={stats.series} labels={stats.labels} empty={stats.sum === 0} emptyText={data?.leads ? t.noLeads : t.locked} unit={t.unit} />}
        </section>
<section className="ov-card ov-c-mix" style={rise(8)}>
          <Head icon="sparkles" tone="violet" title={t.mix} sub={`${totalAll}`} />
          <div className="ov-mixwrap">
            <Donut segs={STATUS.map((k) => ({ value: count(k), color: STATUS_COLOR[k] }))} size={148} stroke={17}>
              <b className="ov-big"><Num value={publishRate} suffix="%" /></b><small>{t.published}</small>
            </Donut>
            <ul className="ov-legend">
              {STATUS.map((k) => <li key={k}><i style={{ background: STATUS_COLOR[k] }} />{t[k]}<b>{count(k)}</b></li>)}
            </ul>
          </div>
        </section>
<section className="ov-card ov-c-status" style={rise(10)}>
          <Head icon="inbox" tone="teal" title={t.leadStatus} sub={data?.leads ? `${data.leads.total}` : undefined} onGo={() => go("leads")} open={t.open} />
          <div className="ov-mixwrap">
            <Donut segs={leadSegs} size={116} stroke={14}>
              <b className="ov-big"><Num value={data?.leads?.total ?? 0} /></b>
            </Donut>
            <ul className="ov-legend">
              {leadSegs.map((s) => <li key={s.k}><i style={{ background: s.color }} />{t[s.k]}<b>{s.value}</b></li>)}
            </ul>
          </div>
          {marketTotal > 0 && (
            <div className="ov-markets">
              <span className="ov-market"><Icon name="globe" size={14} />{t.sa}<b>{stats.byMarket.sa ?? 0}</b></span>
              <span className="ov-split"><i className="ov-grow" style={{ flexGrow: stats.byMarket.sa ?? 0 }} /><i className="ov-grow eg" style={{ flexGrow: stats.byMarket.eg ?? 0 }} /></span>
              <span className="ov-market"><Icon name="globe" size={14} />{t.eg}<b>{stats.byMarket.eg ?? 0}</b></span>
            </div>
          )}
        </section>
<section className="ov-card ov-c-pipe" style={rise(9)}>
          <Head icon="send" tone="blue" title={t.pipeline} onGo={() => go("publishing")} open={t.open} />
          <ol className="ov-flow">
            {flow.map((s) => (
              <li key={s.k} className={`st-${s.k}`}>
                <span className="ov-node"><Icon name={s.icon} size={17} /></span>
                <b><Num value={count(s.k)} /></b>
                <small>{t[s.k]}</small>
              </li>
            ))}
          </ol>
          <div className="ov-bars">
            <Bars label={t.pages} icon="file" src={pages} t={t} />
            <Bars label={t.content} icon="layers" src={content} t={t} />
          </div>
        </section>
<section className="ov-card ov-c-quick" style={rise(13)}>
          <Head icon="sparkles" tone="amber" title={t.quick} />
          <div className="ov-quick">
            {t.shortcuts.map((s, index) => (
              <button type="button" key={s.key} className={`ov-q tone-${["blue", "amber", "teal", "violet", "rose", "green"][index % 6]}`} onClick={() => go(s.key)}>
                <span className="ov-chip"><Icon name={s.icon} size={18} /></span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
      </div>
{analytics}
<section className="ov-card ov-req" style={rise(11)}>
        <Head icon="inbox" tone="teal" title={t.requests} sub={`${live.loaded ? live.total : "…"}`} onGo={() => go("leads")} open={t.open} />
        <span className="ov-livepill"><i />{t.live}</span>
        {!live.loaded ? <div className="ov-skel" style={{ height: 120 }} /> : recent.length === 0 ? (
          <p className="ov-empty"><Icon name="inbox" size={22} />{t.noRequests}</p>
        ) : (
          <ul className="ov-reqlist">
            {recent.map((lead) => (
              <li key={lead.id}>
                <a className={`ov-reqrow ls-${lead.status}`} href={`#leads/${lead.id}`}>
                  <span className="ov-reqav">{(lead.name || "?").trim().charAt(0).toUpperCase()}{lead.status === "new" && <i />}</span>
                  <span className="ov-reqtx"><strong>{lead.name}</strong><small>{lead.service_interest || lead.company || lead.email}</small></span>
                  <span className="ls-badge">{t[lead.status]}</span>
                  <span className="ov-reqtime">{rel(lead.created_at, locale)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
      <OvInsights onNavigate={onNavigate} locale={locale} />

      <div className="ov-below">
<section className="ov-card" style={rise(11)}>
          <Head icon="pulse" tone="rose" title={t.activity} onGo={() => go("activity")} open={t.open} />
          {loading ? <div className="ov-skel" style={{ height: 180 }} /> : activity.length === 0 ? (
            <p className="ov-empty"><Icon name="pulse" size={22} />{t.empty}</p>
          ) : (
            <ol className="ov-timeline">
              {activity.map((item, index) => (
                <li key={item.id} style={{ animationDelay: `${index * 70}ms` }}>
                  <span className="ov-tl-dot"><Icon name={actIcon(item.action)} size={13} /></span>
                  <div><strong>{item.description}</strong><small>{item.actor === "النظام" ? t.system : item.actor} · {rel(item.created_at, locale)}</small></div>
                </li>
              ))}
            </ol>
          )}
        </section>
<section className="ov-card" style={rise(12)}>
          <Head icon="calendar" tone="violet" title={t.queue} onGo={() => go("publishing")} open={t.open} />
          {loading ? <div className="ov-skel" style={{ height: 180 }} /> : queue.length === 0 ? (
            <p className="ov-empty"><Icon name="calendar" size={22} />{t.empty}</p>
          ) : (
            <ul className="ov-queue">
              {queue.map((item) => {
                const d = item.publish_at ? new Date(item.publish_at) : null;
                return (
                  <li key={item.id}>
                    <span className="ov-date"><b>{d ? d.getDate() : "—"}</b><small>{d ? monthFmt.format(d) : ""}</small></span>
                    <div><strong>{item.title}</strong><small>{item.kind} · {rel(item.publish_at, locale)}</small></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
