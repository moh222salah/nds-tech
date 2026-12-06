"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { LEAD_STATUSES, parseLead, type Lead } from "./admin-leads-live";
import LeadView from "./admin-lead-view";
import { downloadCsv, formatDate, loadAllLeads, marketName, STATUS_NAMES } from "./growth-shared";
import "./admin-growth.css";

const T = {
  ar: { title: "التقارير والتحليلات", sub: "أرقام محسوبة من طلبات التواصل الفعلية", refresh: "تحديث", error: "تعذر تحميل البيانات", export: "تصدير CSV", print: "طباعة / PDF", r30: "آخر 30 يومًا", r90: "آخر 90 يومًا", r365: "آخر سنة", all: "كل الفترات", markets: "كل الأسواق", total: "إجمالي الطلبات", rate: "نسبة التحويل", open: "طلبات مفتوحة", weekly: "متوسط أسبوعي", trend: "الطلبات عبر الوقت", status: "حسب المرحلة", market: "حسب السوق", services: "الحلول الأكثر طلبًا", sectors: "القطاعات", sources: "مصدر الطلب", empty: "لا توجد بيانات في هذه الفترة", details: "التفاصيل", close: "إغلاق", hint: "اضغط أي شريط لعرض طلباته", name: "الاسم", mail: "البريد", company: "الشركة", service: "الخدمة", date: "التاريخ", back: "العودة للتقرير" },
  en: { title: "Reports & analytics", sub: "Figures calculated from your real contact requests", refresh: "Refresh", error: "Could not load the data", export: "Export CSV", print: "Print / PDF", r30: "Last 30 days", r90: "Last 90 days", r365: "Last year", all: "All time", markets: "All markets", total: "Total requests", rate: "Conversion rate", open: "Open requests", weekly: "Weekly average", trend: "Requests over time", status: "By stage", market: "By market", services: "Most requested solutions", sectors: "Industries", sources: "Request source", empty: "No data in this period", details: "Details", close: "Close", hint: "Select any bar to list its requests", name: "Name", mail: "Email", company: "Company", service: "Service", date: "Date", back: "Back to the report" }
};

type Row = { label: string; items: Lead[] };

function tally(leads: Lead[], keys: (lead: Lead) => string[]): Row[] {
  const map = new Map<string, Lead[]>();
  for (const lead of leads) for (const key of keys(lead)) map.set(key, [...(map.get(key) ?? []), lead]);
  return [...map].map(([label, items]) => ({ label, items })).sort((a, b) => b.items.length - a.items.length);
}

export default function ReportsModule({ canManage, embedded = false }: { canManage: boolean; embedded?: boolean }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const [rows, setRows] = useState<Lead[] | null>(null);
  const [error, setError] = useState(false);
  const [days, setDays] = useState(90);
  const [market, setMarket] = useState("");
  const [drill, setDrill] = useState<{ title: string; ids: number[] } | null>(null);
  const [leadId, setLeadId] = useState<number | null>(null);

  const refresh = useCallback(() => {
    setError(false);
    loadAllLeads().then((data) => setRows(data.rows)).catch(() => { setError(true); setRows((current) => current ?? []); });
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  if (leadId !== null) return <LeadView id={leadId} canManage={canManage} locale={locale} onBack={() => { setLeadId(null); refresh(); }} onOpen={setLeadId} />;

  const now = Date.now();
  const leads = (rows ?? []).filter((lead) => (!market || lead.market === market) && (!days || now - new Date(lead.created_at).getTime() <= days * 86400000));

  if (drill) {
    const list = (rows ?? []).filter((lead) => drill.ids.includes(lead.id));
    return (
      <div className="lm gr">
        <button type="button" className="gr-btn gr-back" onClick={() => setDrill(null)}>{locale === "ar" ? "→" : "←"} {t.back}</button>
        <div className="gr-panel">
          <h3>{drill.title} ({list.length})</h3>
          <ul className="gr-list">
            {list.map((lead) => (
              <li key={lead.id}><button type="button" onClick={() => setLeadId(lead.id)}>
                <span><strong>{lead.name}</strong><small>{lead.company || lead.email} · {formatDate(lead.created_at, locale)}</small></span>
                <span className={`ls-badge ls-${lead.status}`}>{STATUS_NAMES[locale][lead.status]}</span>
              </button></li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  // Daily buckets for a month, weekly up to a quarter, monthly beyond that.
  const oldest = leads.reduce((min, lead) => Math.min(min, new Date(lead.created_at).getTime()), now);
  const span = days || Math.max(30, Math.ceil((now - oldest) / 86400000) + 1);
  const step = span <= 30 ? 1 : span <= 90 ? 7 : 30;
  const trend = Array.from({ length: Math.min(36, Math.ceil(span / step)) }, (_, i) => {
    const end = now - i * step * 86400000;
    const start = end - step * 86400000;
    const items = leads.filter((lead) => { const at = new Date(lead.created_at).getTime(); return at > start && at <= end; });
    return { label: formatDate(new Date(start + 86400000).toISOString(), locale), items };
  }).reverse();
  const peak = Math.max(1, ...trend.map((bucket) => bucket.items.length));

  const converted = leads.filter((lead) => lead.status === "converted").length;
  const open = leads.filter((lead) => lead.status !== "converted" && lead.status !== "closed").length;

  const bars = (title: string, data: Row[]) => {
    const max = Math.max(1, ...data.map((row) => row.items.length));
    return (
      <div className="gr-panel">
        <h3>{title}</h3>
        {data.length === 0 ? <p className="gr-empty">{t.empty}</p> : (
          <ul className="gr-bars">
            {data.slice(0, 8).map((row) => (
              <li key={row.label}><button type="button" onClick={() => setDrill({ title: `${title}: ${row.label}`, ids: row.items.map((lead) => lead.id) })}>
                <span>{row.label}</span><i><b style={{ width: `${(row.items.length / max) * 100}%` }} /></i><em>{row.items.length}</em>
              </button></li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className={embedded ? "lm gr gr-embedded" : "lm gr"}>
      {/* embedded-trimmed */}
      {!embedded && <>
      <div className="lm-head">
        {embedded ? <div><h3 className="gr-embed-title">{t.title}</h3><p>{t.sub}</p></div> : <div><h2>{t.title}</h2><p>{t.sub}</p></div>}
        <button type="button" className="gr-btn" disabled={!leads.length} onClick={() => downloadCsv("nds-requests.csv", [[t.date, t.name, t.mail, t.company, t.market, t.status, t.service], ...leads.map((l) => [l.created_at.slice(0, 10), l.name, l.email, l.company ?? "", marketName(l.market, locale), STATUS_NAMES[locale][l.status], l.service_interest ?? ""])])}><Icon name="upload" size={15} />{t.export}</button>
        <button type="button" className="gr-btn" onClick={() => window.print()}>{t.print}</button>
        <button className="lm-refresh" onClick={refresh} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button>
      </div>
      <div className="lm-tools">
        <select value={days} onChange={(event) => setDays(Number(event.target.value))} aria-label={t.date}><option value={30}>{t.r30}</option><option value={90}>{t.r90}</option><option value={365}>{t.r365}</option><option value={0}>{t.all}</option></select>
        <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label={t.markets}><option value="">{t.markets}</option><option value="sa">{marketName("sa", locale)}</option><option value="eg">{marketName("eg", locale)}</option></select>
        <span className="lm-count">{t.hint}</span>
      </div>
            </>}
      {error && <p className="gr-note gr-bad" role="alert">{t.error}</p>}
      {rows === null ? <div className="section-loading" /> : <>
        {!embedded && <>
        <div className="gr-kpis">
          <div className="gr-kpi"><small>{t.total}</small><b>{leads.length}</b></div>
          <div className="gr-kpi"><small>{t.rate}</small><b>{leads.length ? Math.round((converted / leads.length) * 100) : 0}%</b></div>
          <div className="gr-kpi"><small>{t.open}</small><b>{open}</b></div>
          <div className="gr-kpi"><small>{t.weekly}</small><b>{(leads.length / (span / 7)).toFixed(1)}</b></div>
        </div>
        <div className="gr-panel">
          <h3>{t.trend}</h3>
          <div className="gr-trend" dir="ltr">
            {trend.map((bucket, i) => (
              <button type="button" key={i} title={`${bucket.label}: ${bucket.items.length}`} aria-label={`${bucket.label}: ${bucket.items.length}`} disabled={!bucket.items.length} onClick={() => setDrill({ title: bucket.label, ids: bucket.items.map((lead) => lead.id) })}>
                <b style={{ height: `${(bucket.items.length / peak) * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="gr-axis" dir="ltr"><bdi dir="auto">{trend[0]?.label}</bdi><bdi dir="auto">{trend[trend.length - 1]?.label}</bdi></div>
        </div>
        </>}
        <div className="gr-two">
          {bars(t.status, LEAD_STATUSES.map((status) => ({ label: STATUS_NAMES[locale][status], items: leads.filter((lead) => lead.status === status) })))}
          {bars(t.services, tally(leads, (lead) => parseLead(lead).solutions))}
          {bars(t.sectors, tally(leads, (lead) => parseLead(lead).sectors))}
        </div>
      </>}
    </div>
  );
}
