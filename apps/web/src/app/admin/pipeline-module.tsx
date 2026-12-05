"use client";

import { useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { LEAD_STATUSES, patchLead, refreshLeads, useLeads, type Lead, type LeadStatus } from "./admin-leads-live";
import LeadView from "./admin-lead-view";
import { formatDate, marketName, STATUS_NAMES } from "./growth-shared";
import "./admin-growth.css";

const T = {
  ar: { title: "مسار المبيعات", sub: "اسحب الطلب بين المراحل أو غيّر مرحلته من القائمة", refresh: "تحديث", markets: "كل الأسواق", search: "ابحث بالاسم أو الشركة", empty: "لا توجد طلبات", move: "نقل إلى", error: "تعذر تحميل الطلبات", failed: "تعذر نقل الطلب، حاول مرة أخرى", latest: "يعرض أحدث 100 طلب من إجمالي", win: "نسبة التحويل", open: "طلبات مفتوحة", total: "في المسار" },
  en: { title: "Sales pipeline", sub: "Drag a request between stages, or change its stage from the list", refresh: "Refresh", markets: "All markets", search: "Search by name or company", empty: "No requests", move: "Move to", error: "Could not load the requests", failed: "Could not move the request, try again", latest: "Showing the latest 100 requests out of", win: "Conversion rate", open: "Open requests", total: "In pipeline" }
};

export default function PipelineModule({ canManage }: { canManage: boolean }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const { leads, total, loaded, error } = useLeads();
  const [openId, setOpenId] = useState<number | null>(null);
  const [market, setMarket] = useState("");
  const [query, setQuery] = useState("");
  const [dragId, setDragId] = useState<number | null>(null);
  const [over, setOver] = useState<LeadStatus | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  async function move(id: number, status: LeadStatus) {
    const lead = leads.find((row) => row.id === id);
    if (!canManage || !lead || lead.status === status) return;
    setSaving(id);
    setFailed(false);
    patchLead({ ...lead, status });
    try {
      const response = await fetch(`/api/admin/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error("move");
      patchLead((await response.json()).data as Lead);
    } catch {
      patchLead(lead);
      setFailed(true);
    } finally {
      setSaving(null);
    }
  }

  if (openId !== null) return <LeadView id={openId} canManage={canManage} locale={locale} onBack={() => setOpenId(null)} onOpen={setOpenId} />;

  const term = query.trim().toLowerCase();
  const shown = leads.filter((lead) => (!market || lead.market === market) && (!term || `${lead.name} ${lead.company ?? ""} ${lead.email}`.toLowerCase().includes(term)));
  const converted = shown.filter((lead) => lead.status === "converted").length;
  const open = shown.filter((lead) => lead.status !== "converted" && lead.status !== "closed").length;

  return (
    <div className="lm gr">
      <div className="lm-head"><div><h2>{t.title}</h2><p>{t.sub}</p></div><button className="lm-refresh" onClick={() => void refreshLeads()} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button></div>
      <div className="gr-kpis">
        <div className="gr-kpi"><small>{t.total}</small><b>{shown.length}</b></div>
        <div className="gr-kpi"><small>{t.open}</small><b>{open}</b></div>
        <div className="gr-kpi"><small>{t.win}</small><b>{shown.length ? Math.round((converted / shown.length) * 100) : 0}%</b></div>
      </div>
      <div className="lm-tools">
        <label className="lm-search"><Icon name="search" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
        <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label={t.markets}><option value="">{t.markets}</option><option value="sa">{marketName("sa", locale)}</option><option value="eg">{marketName("eg", locale)}</option></select>
      </div>
      {total > leads.length && <p className="gr-note">{t.latest} {total}</p>}
      {(error || failed) && <p className="gr-note gr-bad" role="alert">{failed ? t.failed : t.error}</p>}
      {!loaded ? <div className="section-loading" /> : (
        <div className="gr-board">
          {LEAD_STATUSES.map((status) => {
            const cards = shown.filter((lead) => lead.status === status);
            return (
              <section key={status} className={`gr-col ls-${status} ${over === status ? "is-over" : ""}`}
                onDragOver={(event) => { if (canManage && dragId !== null) { event.preventDefault(); setOver(status); } }}
                onDragLeave={() => setOver(null)}
                onDrop={(event) => { event.preventDefault(); setOver(null); if (dragId !== null) void move(dragId, status); setDragId(null); }}>
                <header><strong>{STATUS_NAMES[locale][status]}</strong><span className="ls-badge">{cards.length}</span></header>
                {cards.length === 0 && <p className="gr-empty">{t.empty}</p>}
                {cards.map((lead) => (
                  <article key={lead.id} className={`gr-card ${saving === lead.id ? "is-saving" : ""}`} draggable={canManage} onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(lead.id)); setDragId(lead.id); }} onDragEnd={() => { setDragId(null); setOver(null); }}>
                    <button type="button" onClick={() => setOpenId(lead.id)}>
                      <strong>{lead.name}</strong>
                      <small>{lead.company || lead.email}</small>
                      {lead.service_interest && <span>{lead.service_interest}</span>}
                      <em>{marketName(lead.market, locale)} · {formatDate(lead.created_at, locale)}</em>
                    </button>
                    {canManage && (
                      <select value={lead.status} onChange={(event) => void move(lead.id, event.target.value as LeadStatus)} aria-label={`${t.move}: ${lead.name}`}>
                        {LEAD_STATUSES.map((item) => <option key={item} value={item}>{STATUS_NAMES[locale][item]}</option>)}
                      </select>
                    )}
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
