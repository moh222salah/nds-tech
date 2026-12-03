"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Icon } from "./admin-icons";
import { loadOverview, type OverviewData } from "./admin-data";
import { useLeads } from "./admin-leads-live";
import type { AdminLocale } from "./admin-i18n";

type SeoRow = { translations?: Record<string, { seo_title?: string | null; seo_description?: string | null } | undefined> };
type Seo = { state: "loading" | "denied" | "error" } | { state: "ready"; fields: number; filled: number };
type Level = "high" | "medium" | "low";
type Alert = { key: string; level: Level; text: string; go: string };

const ar = {
  band: "القراءة التنفيذية", score: "مؤشر جاهزية الموقع", scoreSub: "من بيانات فعلية فقط",
  publish: "نسبة النشر", translation: "اكتمال الترجمة", seo: "اكتمال حقول SEO", leads: "معالجة الطلبات",
  formula: "المتوسط البسيط للعوامل المتاحة فقط. أي عامل غير متاح لا يُحتسب.", noScore: "بيانات غير كافية للحساب",
  alerts: "التنبيهات والإجراءات", alertsSub: "من بيانات اللوحة نفسها", noAlerts: "لا توجد تنبيهات الآن.",
  high: "عالية", medium: "متوسطة", low: "منخفضة", open: "فتح",
  aLeads: "{n} طلبات جديدة لم تتم متابعتها", aReview: "{n} عناصر تنتظر المراجعة", aSeo: "{n} حقول SEO ناقصة", aDraft: "{n} مسودات لم تُرسل للمراجعة",
  seoTitle: "تحسين الـ SEO والظهور", missing: "حقل ناقص", ofFields: "من {n} حقل", complete: "اكتمال",
  denied: "غير متاح لحسابك", error: "تعذر تحميل بيانات SEO", loading: "جارٍ الفحص…", openSeo: "فتح تحسين الـ SEO",
  integ: "التكاملات", notConnected: "غير مربوط", noNumbers: "لا تُعرض أرقام تخمينية قبل ربط المصدر."
};
const en: typeof ar = {
  band: "Executive reading", score: "Site readiness index", scoreSub: "Real data only",
  publish: "Publish rate", translation: "Translation coverage", seo: "SEO field completeness", leads: "Requests handled",
  formula: "Simple average of the available factors only. A missing factor is not counted.", noScore: "Not enough data to calculate",
  alerts: "Alerts & actions", alertsSub: "From the dashboard's own data", noAlerts: "No alerts right now.",
  high: "High", medium: "Medium", low: "Low", open: "Open",
  aLeads: "{n} new requests not followed up", aReview: "{n} items waiting for review", aSeo: "{n} SEO fields missing", aDraft: "{n} drafts not sent for review",
  seoTitle: "SEO & visibility", missing: "missing fields", ofFields: "of {n} fields", complete: "complete",
  denied: "Not available for your account", error: "Could not load SEO data", loading: "Checking…", openSeo: "Open SEO",
  integ: "Integrations", notConnected: "Not connected", noNumbers: "No estimated numbers are shown before a source is connected."
};
const T = { ar, en };
const R = 52;
const C = 2 * Math.PI * R;

function useCount(value: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - start) / 1000);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

export default function OvInsights({ onNavigate, locale }: { onNavigate: (key: string) => void; locale: AdminLocale }) {
  const t = T[locale];
  const live = useLeads();
  const [data, setData] = useState<OverviewData | null>(null);
  const [seo, setSeo] = useState<Seo>({ state: "loading" });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadOverview(false).then((d) => { if (alive) setData(d); }).catch(() => undefined);
    void (async () => {
      try {
        const response = await fetch("/api/admin/seo", { cache: "no-store" });
        if (!alive) return;
        if (response.status === 401 || response.status === 403) { setSeo({ state: "denied" }); return; }
        if (!response.ok) { setSeo({ state: "error" }); return; }
        const payload = await response.json() as { data?: SeoRow[] };
        let fields = 0;
        let filled = 0;
        for (const item of payload.data ?? []) {
          for (const locale of ["ar", "en"]) {
            const trn = item.translations?.[locale];
            if (!trn) continue;
            fields += 2;
            if ((trn.seo_title ?? "").trim()) filled += 1;
            if ((trn.seo_description ?? "").trim()) filled += 1;
          }
        }
        if (alive) setSeo({ state: "ready", fields, filled });
      } catch {
        if (alive) setSeo({ state: "error" });
      }
    })();
    const frame = requestAnimationFrame(() => setReady(true));
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, []);

  const calc = useMemo(() => {
    const factors: Array<{ key: string; label: string; value: number }> = [];
    const total = (data?.pages?.total ?? 0) + (data?.content?.total ?? 0);
    const published = (data?.pages?.published ?? 0) + (data?.content?.published ?? 0);
    if (data && total > 0) {
      factors.push({ key: "publish", label: t.publish, value: Math.round((published / total) * 100) });
      factors.push({ key: "translation", label: t.translation, value: Math.max(0, Math.min(100, data.translation_completion)) });
    }
    if (seo.state === "ready" && seo.fields > 0) factors.push({ key: "seo", label: t.seo, value: Math.round((seo.filled / seo.fields) * 100) });
    const newLeads = live.leads.filter((lead) => lead.status === "new").length;
    if (live.loaded && live.leads.length > 0) factors.push({ key: "leads", label: t.leads, value: Math.round(((live.leads.length - newLeads) / live.leads.length) * 100) });
    const score = factors.length >= 2 ? Math.round(factors.reduce((sum, f) => sum + f.value, 0) / factors.length) : null;

    const alerts: Alert[] = [];
    if (newLeads > 0) alerts.push({ key: "leads", level: "high", text: t.aLeads.replace("{n}", String(newLeads)), go: "leads" });
    if (seo.state === "ready" && seo.fields - seo.filled > 0) alerts.push({ key: "seo", level: "high", text: t.aSeo.replace("{n}", String(seo.fields - seo.filled)), go: "seo" });
    const review = data?.pending_review ?? 0;
    if (review > 0) alerts.push({ key: "review", level: "medium", text: t.aReview.replace("{n}", String(review)), go: "publishing" });
    const drafts = (data?.pages?.draft ?? 0) + (data?.content?.draft ?? 0);
    if (drafts > 0) alerts.push({ key: "draft", level: "low", text: t.aDraft.replace("{n}", String(drafts)), go: "publishing" });
    return { factors, score, alerts };
  }, [data, seo, live.leads, live.loaded, t]);

  const shown = useCount(calc.score ?? 0);
  const tone = calc.score === null ? "oi-warn" : calc.score >= 80 ? "oi-good" : calc.score >= 50 ? "oi-warn" : "oi-bad";
  const rise = (i: number) => ({ "--i": i } as CSSProperties);
  const missing = seo.state === "ready" ? seo.fields - seo.filled : 0;
  const seoPct = seo.state === "ready" && seo.fields > 0 ? Math.round((seo.filled / seo.fields) * 100) : 0;

  return (
    <section className="oi" aria-label={t.band}>
      <article className={`oi-card oi-score ${tone}`} style={rise(0)}>
        <header className="oi-head"><h3>{t.score}</h3><small>{t.scoreSub}</small></header>
        <div className="oi-ringwrap">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r={R} className="oi-ring-bg" />
            <circle cx="60" cy="60" r={R} className="oi-ring-fg" strokeDasharray={C} strokeDashoffset={ready && calc.score !== null ? C * (1 - calc.score / 100) : C} transform="rotate(-90 60 60)" />
          </svg>
          <b dir="ltr">{calc.score === null ? "—" : shown}</b>
        </div>
        {calc.score === null && <p className="oi-note">{t.noScore}</p>}
        <ul className="oi-factors">
          {calc.factors.map((f) => (
            <li key={f.key}><span>{f.label}</span><span className="oi-bar"><i style={{ width: `${ready ? f.value : 0}%` }} /></span><b dir="ltr">{f.value}%</b></li>
          ))}
        </ul>
        <p className="oi-note">{t.formula}</p>
      </article>

      <article className="oi-card oi-alerts" style={rise(1)}>
        <header className="oi-head"><h3>{t.alerts}</h3><small>{t.alertsSub}</small></header>
        {calc.alerts.length === 0 ? <p className="oi-empty"><Icon name="check" size={18} />{t.noAlerts}</p> : (
          <ul className="oi-alist">
            {calc.alerts.map((a) => (
              <li key={a.key} className={`lv-${a.level}`}>
                <i aria-hidden="true" />
                <span>{a.text}<small>{t[a.level]}</small></span>
                <button type="button" onClick={() => onNavigate(a.go)}>{t.open}<Icon name="arrow" size={13} /></button>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="oi-card oi-seo" style={rise(2)}>
        <header className="oi-head"><h3>{t.seoTitle}</h3><small>{t.integ}</small></header>
        {seo.state === "loading" && <p className="oi-note">{t.loading}</p>}
        {seo.state === "denied" && <p className="oi-note">{t.denied}</p>}
        {seo.state === "error" && <p className="oi-note">{t.error}</p>}
        {seo.state === "ready" && (
          <div className="oi-seonum">
            <strong dir="ltr">{missing}</strong>
            <span>{t.missing}<small>{t.ofFields.replace("{n}", String(seo.fields))}</small></span>
            <span className="oi-bar wide"><i style={{ width: `${ready ? seoPct : 0}%` }} /></span>
            <b dir="ltr">{seoPct}% {t.complete}</b>
          </div>
        )}
        <div className="oi-int">
          {["Search Console", "Google Analytics 4", "Bing Webmaster"].map((name) => (
            <span key={name}><i aria-hidden="true" />{name}<em>{t.notConnected}</em></span>
          ))}
        </div>
        <p className="oi-note">{t.noNumbers}</p>
        <button type="button" className="oi-cta" onClick={() => onNavigate("seo")}>{t.openSeo}<Icon name="arrow" size={14} /></button>
      </article>
    </section>
  );
}
