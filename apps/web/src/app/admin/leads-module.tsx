"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { LEAD_STATUSES, refreshLeads, useLeads, type Lead } from "./admin-leads-live";
import { takePendingLead } from "./admin-nav-state";
import LeadView from "./admin-lead-view";

const T = {
  ar: {
    title: "طلبات التواصل", sub: "تتحدث تلقائيًا كل بضع ثوانٍ", live: "مباشر", refresh: "تحديث",
    total: "الإجمالي", new: "جديد", contacted: "تم التواصل", qualified: "مؤهل", converted: "تحويل ناجح", closed: "مغلق",
    search: "ابحث بالاسم أو البريد أو الشركة أو الخدمة", markets: "كل الأسواق", sa: "السعودية", eg: "مصر",
    empty: "لا توجد طلبات مطابقة", error: "تعذر تحميل الطلبات", open: "فتح الطلب", none: "—", shown: "معروض",
    kinds: "نوع الطلب", kindAll: "كل الأنواع", kindTrial: "التجارب المجانية", kindRequest: "الطلبات والاستشارات", trialBadge: "تجربة 10 أيام", requestBadge: "طلب / استشارة"
  },
  en: {
    title: "Contact requests", sub: "Updates automatically every few seconds", live: "Live", refresh: "Refresh",
    total: "Total", new: "New", contacted: "Contacted", qualified: "Qualified", converted: "Converted", closed: "Closed",
    search: "Search by name, email, company or service", markets: "All markets", sa: "Saudi Arabia", eg: "Egypt",
    empty: "No matching requests", error: "Could not load the requests", open: "Open request", none: "—", shown: "shown",
    kinds: "Request type", kindAll: "All types", kindTrial: "Free trials", kindRequest: "Requests & consultations", trialBadge: "10-day trial", requestBadge: "Request / consultation"
  }
};

function ago(iso: string, locale: "ar" | "en"): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(diff)) return "";
  const f = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 3600000) return f.format(Math.round(diff / 60000), "minute");
  if (abs < 86400000) return f.format(Math.round(diff / 3600000), "hour");
  return f.format(Math.round(diff / 86400000), "day");
}

export default function LeadsModule({ canManage }: { canManage: boolean }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const { leads, total, loaded, error } = useLeads();
  const [openId, setOpenId] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [market, setMarket] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"" | "trial" | "request">("");

  useEffect(() => {
    const first = takePendingLead();
    if (first !== null) setOpenId(first);
    const onOpen = () => setOpenId(takePendingLead());
    window.addEventListener("nds-open-lead", onOpen);
    return () => window.removeEventListener("nds-open-lead", onOpen);
  }, []);

  function open(id: number) {
    try { window.history.replaceState(null, "", `#leads/${id}`); } catch {}
    setOpenId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function close() {
    try { window.history.replaceState(null, "", "#leads"); } catch {}
    setOpenId(null);
  }

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    leads.forEach((lead) => { out[lead.status] = (out[lead.status] ?? 0) + 1; });
    return out;
  }, [leads]);

  const isTrial = (lead: Lead) => lead.source === "trial";
  const kindCounts = useMemo(() => {
    const trial = leads.filter(isTrial).length;
    return { all: leads.length, trial, request: leads.length - trial };
  }, [leads]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead: Lead) =>
      (!status || lead.status === status) && (!market || lead.market === market) &&
      (!kind || (kind === "trial" ? isTrial(lead) : !isTrial(lead))) &&
      (!q || [lead.name, lead.email, lead.company, lead.phone, lead.service_interest, lead.message].some((v) => (v ?? "").toLowerCase().includes(q)))
    );
  }, [leads, status, market, query, kind]);

  if (openId !== null) return <LeadView id={openId} canManage={canManage} locale={locale} onBack={close} onOpen={open} />;

  return (
    <section className="lm">
      <header className="lm-head">
        <div><h2>{t.title}</h2><p>{t.sub}</p></div>
        <span className="lm-live"><i />{t.live}</span>
        <button type="button" className="lm-refresh" onClick={() => void refreshLeads()} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button>
      </header>

      <div className="lm-stats">
        <button type="button" className={`lm-stat ${status === "" ? "is-on" : ""}`} onClick={() => setStatus("")}><b>{loaded ? total : "…"}</b><small>{t.total}</small></button>
        {LEAD_STATUSES.map((key) => (
          <button type="button" key={key} className={`lm-stat ls-${key} ${status === key ? "is-on" : ""}`} onClick={() => setStatus(status === key ? "" : key)}>
            <b>{counts[key] ?? 0}</b><small>{t[key]}</small>
          </button>
        ))}
      </div>

      <div className="lm-kinds" role="group" aria-label={t.kinds}>
        {([["", t.kindAll, kindCounts.all], ["trial", t.kindTrial, kindCounts.trial], ["request", t.kindRequest, kindCounts.request]] as const).map(([key, label, n]) => (
          <button type="button" key={key} className={`lm-kind ${key ? `k-${key}` : ""} ${kind === key ? "is-on" : ""}`} aria-pressed={kind === key} onClick={() => setKind(key)}>
            {label}<b>{n}</b>
          </button>
        ))}
      </div>

      <div className="lm-tools">
        <label className="lm-search"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} /></label>
        <select value={market} onChange={(event) => setMarket(event.target.value)} aria-label={t.markets}>
          <option value="">{t.markets}</option><option value="sa">{t.sa}</option><option value="eg">{t.eg}</option>
        </select>
        <span className="lm-count">{rows.length} {t.shown}</span>
      </div>

      {error && !leads.length && <p className="lm-note err" role="alert">{t.error}</p>}
      {!loaded ? <div className="lm-skel"><i /><i /><i /></div> : rows.length === 0 ? (
        <p className="lm-note"><Icon name="inbox" size={22} />{t.empty}</p>
      ) : (
        <ul className="lm-list">
          {rows.map((lead) => (
            <li key={lead.id}>
              <a className={`lm-row ls-${lead.status}${isTrial(lead) ? " lm-trial" : ""}`} href={`#leads/${lead.id}`} title={t.open}>
                <span className="lm-av">{(lead.name || "?").trim().charAt(0).toUpperCase()}{lead.status === "new" && <i />}</span>
                <span className="lm-main"><strong>{lead.name}</strong><small>{[lead.company, lead.email].filter(Boolean).join(" · ")}</small></span>
                <span className="lm-svc">{isTrial(lead) ? <em className="lm-tag trial">{t.trialBadge}</em> : (lead.service_interest || t.none)}</span>
                <span className="lm-mk">{lead.market.toUpperCase()} · {lead.locale.toUpperCase()}</span>
                <span className="ls-badge">{t[lead.status]}</span>
                <span className="lm-time">{ago(lead.created_at, locale)}</span>
                <Icon name="arrow" size={15} className="lm-go" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
