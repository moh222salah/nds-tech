"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import type { Lead } from "./admin-leads-live";
import LeadView from "./admin-lead-view";
import { downloadCsv, formatDate, loadAllLeads, marketName, STATUS_NAMES } from "./growth-shared";
import "./admin-growth.css";

const T = {
  ar: { title: "دليل العملاء", sub: "كل من تواصل معك، مجمّعًا حسب البريد الإلكتروني", refresh: "تحديث", markets: "كل الأسواق", search: "ابحث بالاسم أو الشركة أو البريد أو الهاتف", empty: "لا يوجد عملاء مطابقون", error: "تعذر تحميل العملاء", export: "تصدير Excel (CSV)", total: "العملاء", companies: "الشركات", repeat: "تواصلوا أكثر من مرة", won: "تم تحويلهم", requests: "طلبات", back: "كل العملاء", email: "مراسلة", call: "اتصال", whatsapp: "واتساب", history: "سجل الطلبات", first: "أول تواصل", last: "آخر تواصل", name: "الاسم", mail: "البريد", phone: "الهاتف", company: "الشركة", market: "السوق", count: "عدد الطلبات" },
  en: { title: "Contacts directory", sub: "Everyone who got in touch, grouped by email address", refresh: "Refresh", markets: "All markets", search: "Search name, company, email or phone", empty: "No matching contacts", error: "Could not load the contacts", export: "Export to Excel (CSV)", total: "Contacts", companies: "Companies", repeat: "Contacted more than once", won: "Converted", requests: "requests", back: "All contacts", email: "Email", call: "Call", whatsapp: "WhatsApp", history: "Request history", first: "First contact", last: "Last contact", name: "Name", mail: "Email", phone: "Phone", company: "Company", market: "Market", count: "Requests" }
};

type Contact = { email: string; name: string; company: string; phone: string; markets: string[]; requests: Lead[] };

function group(rows: Lead[]): Contact[] {
  const map = new Map<string, Contact>();
  // Newest first, so the latest name, company and phone win.
  for (const lead of [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const key = lead.email.trim().toLowerCase();
    const contact = map.get(key) ?? { email: key, name: lead.name, company: "", phone: "", markets: [], requests: [] };
    contact.company ||= lead.company ?? "";
    contact.phone ||= lead.phone ?? "";
    if (!contact.markets.includes(lead.market)) contact.markets.push(lead.market);
    contact.requests.push(lead);
    map.set(key, contact);
  }
  return [...map.values()];
}

export default function ContactsModule({ canManage }: { canManage: boolean }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const [rows, setRows] = useState<Lead[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [market, setMarket] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [leadId, setLeadId] = useState<number | null>(null);

  const refresh = useCallback(() => {
    setError(false);
    loadAllLeads().then((data) => setRows(data.rows)).catch(() => { setError(true); setRows((current) => current ?? []); });
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const contacts = useMemo(() => group(rows ?? []), [rows]);
  const term = query.trim().toLowerCase();
  const shown = contacts.filter((contact) => (!market || contact.markets.includes(market)) && (!term || `${contact.name} ${contact.company} ${contact.email} ${contact.phone}`.toLowerCase().includes(term)));
  const current = contacts.find((contact) => contact.email === email) ?? null;

  if (leadId !== null) return <LeadView id={leadId} canManage={canManage} locale={locale} onBack={() => { setLeadId(null); refresh(); }} onOpen={setLeadId} />;

  if (current) {
    const digits = current.phone.replace(/\D/g, "").replace(/^00/, "");
    return (
      <div className="lm gr">
        <button type="button" className="gr-btn gr-back" onClick={() => setEmail(null)}>{locale === "ar" ? "→" : "←"} {t.back}</button>
        <div className="gr-profile">
          <span className="gr-av">{current.name.trim().charAt(0).toUpperCase()}</span>
          <div><h2>{current.name}</h2><p>{current.company || "—"} · <bdi>{current.email}</bdi></p></div>
          <div className="gr-actions">
            <a className="gr-btn" href={`mailto:${current.email}`}><Icon name="mail" size={15} />{t.email}</a>
            {current.phone && <a className="gr-btn" href={`tel:${current.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" size={15} />{t.call}</a>}
            {digits.length > 7 && <a className="gr-btn gr-wa" href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer">{t.whatsapp}</a>}
          </div>
        </div>
        <div className="gr-kpis">
          <div className="gr-kpi"><small>{t.count}</small><b>{current.requests.length}</b></div>
          <div className="gr-kpi"><small>{t.first}</small><b className="gr-date">{formatDate(current.requests[current.requests.length - 1].created_at, locale)}</b></div>
          <div className="gr-kpi"><small>{t.last}</small><b className="gr-date">{formatDate(current.requests[0].created_at, locale)}</b></div>
          <div className="gr-kpi"><small>{t.phone}</small><b className="gr-date" dir="ltr">{current.phone || "—"}</b></div>
        </div>
        <div className="gr-panel">
          <h3>{t.history}</h3>
          <ul className="gr-list">
            {current.requests.map((lead) => (
              <li key={lead.id}><button type="button" onClick={() => setLeadId(lead.id)}>
                <span><strong>{lead.service_interest || lead.message.slice(0, 80)}</strong><small>{marketName(lead.market, locale)} · {formatDate(lead.created_at, locale)}</small></span>
                <span className={`ls-badge ls-${lead.status}`}>{STATUS_NAMES[locale][lead.status]}</span>
              </button></li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="lm gr">
      <div className="lm-head">
        <div><h2>{t.title}</h2><p>{t.sub}</p></div>
        <button type="button" className="gr-btn" disabled={!shown.length} onClick={() => downloadCsv("nds-contacts.csv", [[t.name, t.mail, t.phone, t.company, t.market, t.count, t.last], ...shown.map((c) => [c.name, c.email, c.phone, c.company, c.markets.map((m) => marketName(m, locale)).join(" / "), c.requests.length, c.requests[0].created_at.slice(0, 10)])])}><Icon name="upload" size={15} />{t.export}</button>
        <button className="lm-refresh" onClick={refresh} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button>
      </div>
      <div className="gr-kpis">
        <div className="gr-kpi"><small>{t.total}</small><b>{contacts.length}</b></div>
        <div className="gr-kpi"><small>{t.companies}</small><b>{new Set(contacts.map((c) => c.company.trim().toLowerCase()).filter(Boolean)).size}</b></div>
        <div className="gr-kpi"><small>{t.repeat}</small><b>{contacts.filter((c) => c.requests.length > 1).length}</b></div>
        <div className="gr-kpi"><small>{t.won}</small><b>{contacts.filter((c) => c.requests.some((r) => r.status === "converted")).length}</b></div>
      </div>
      <div className="lm-tools">
        <label className="lm-search"><Icon name="search" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search} /></label>
        <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label={t.markets}><option value="">{t.markets}</option><option value="sa">{marketName("sa", locale)}</option><option value="eg">{marketName("eg", locale)}</option></select>
      </div>
      {error && <p className="gr-note gr-bad" role="alert">{t.error}</p>}
      {rows === null ? <div className="section-loading" /> : shown.length === 0 ? <p className="gr-empty">{t.empty}</p> : (
        <ul className="gr-list gr-grid">
          {shown.map((contact) => (
            <li key={contact.email}><button type="button" onClick={() => setEmail(contact.email)}>
              <span className="gr-av">{contact.name.trim().charAt(0).toUpperCase()}</span>
              <span><strong>{contact.name}</strong><small>{contact.company || contact.email}</small></span>
              <span className="ls-badge">{contact.requests.length} {t.requests}</span>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
