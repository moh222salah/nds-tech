"use client";

import { useCallback, useEffect, useState } from "react";

type Trial = {
  id: number;
  name: string;
  email: string;
  company: string;
  market: string;
  status: string;
  site_name: string | null;
  site_url: string | null;
  trial_ends_at: string | null;
  paid_at: string | null;
  last_error: string | null;
  created_at: string;
};

const STATUSES = ["pending_verification", "verified", "provisioning", "active", "expired", "suspended", "converted", "failed", "cancelled", "deleted"];

const T = {
  ar: {
    title: "التجارب المجانية", back: "← لوحة التحكم", all: "كل الحالات", search: "ابحث بالاسم أو البريد أو الشركة أو الموقع",
    company: "الشركة", site: "النظام", ends: "تنتهي", status: "الحالة", actions: "إجراءات", empty: "لا توجد تجارب", error: "تعذر تحميل البيانات",
    daysLeft: (n: number) => (n >= 0 ? `متبقي ${n} يوم` : `انتهت منذ ${-n} يوم`),
    extend: "تمديد", suspend: "إيقاف", reactivate: "إعادة تشغيل", paid: "تم الدفع",
    askDays: "عدد أيام التمديد؟", askPaid: "تأكيد استلام الدفع لهذا العميل؟ سيُعاد تشغيل النظام إن كان متوقفًا.", askSuspend: "إيقاف النظام الآن؟",
    failed: "تعذر تنفيذ الإجراء",
    s: { pending_verification: "بانتظار التأكيد", verified: "بانتظار التجهيز", provisioning: "قيد التجهيز", active: "تجربة نشطة", expired: "انتهت", suspended: "موقوف", converted: "مشترك", failed: "فشل التجهيز", cancelled: "ملغي", deleted: "محذوف" } as Record<string, string>
  },
  en: {
    title: "Free trials", back: "← Dashboard", all: "All statuses", search: "Search by name, email, company or site",
    company: "Company", site: "System", ends: "Ends", status: "Status", actions: "Actions", empty: "No trials", error: "Could not load the data",
    daysLeft: (n: number) => (n >= 0 ? `${n} day(s) left` : `ended ${-n} day(s) ago`),
    extend: "Extend", suspend: "Suspend", reactivate: "Reopen", paid: "Mark paid",
    askDays: "Extend by how many days?", askPaid: "Confirm that payment was received? The system is reopened if it was paused.", askSuspend: "Suspend the system now?",
    failed: "The action failed",
    s: { pending_verification: "Awaiting confirmation", verified: "Awaiting setup", provisioning: "Setting up", active: "Trial running", expired: "Expired", suspended: "Suspended", converted: "Subscribed", failed: "Setup failed", cancelled: "Cancelled", deleted: "Deleted" } as Record<string, string>
  }
};

function daysLeft(iso: string | null): number | null {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Number.isNaN(diff) ? null : Math.ceil(diff / 86400000);
}

export default function TrialsAdmin({ locale, canManage, embedded = false }: { locale: "ar" | "en"; canManage: boolean; embedded?: boolean }) {
  const t = T[locale];
  const [rows, setRows] = useState<Trial[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ per_page: "100" });
    if (status) params.set("status", status);
    if (query.trim()) params.set("q", query.trim());
    try {
      const response = await fetch(`/api/admin/trials?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const payload = await response.json() as { data: Trial[] };
      setRows(payload.data);
      setError("");
    } catch {
      setError(t.error);
    } finally {
      setLoaded(true);
    }
  }, [status, query, t.error]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function act(trial: Trial, action: string, body: Record<string, unknown> = {}) {
    setBusy(trial.id);
    try {
      const response = await fetch(`/api/admin/trials/${trial.id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body)
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { message?: string };
        window.alert(payload.message || t.failed);
      }
      await load();
    } finally {
      setBusy(null);
    }
  }

  function extend(trial: Trial) {
    const input = window.prompt(t.askDays, "7");
    const days = Number(input);
    if (input && Number.isInteger(days) && days >= 1 && days <= 60) void act(trial, "extend", { days });
  }

  return (
    <main className="tr" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      {!embedded && (
        <header className="tr-head">
          <h1>{t.title}</h1>
          <a href="/admin">{t.back}</a>
        </header>
      )}

      <div className="tr-tools">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} />
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label={t.status}>
          <option value="">{t.all}</option>
          {STATUSES.map((key) => <option key={key} value={key}>{t.s[key]}</option>)}
        </select>
      </div>

      {error && <p className="tr-note tr-err" role="alert">{error}</p>}
      {loaded && !rows.length && !error && <p className="tr-note">{t.empty}</p>}

      {rows.length > 0 && (
        <div className="tr-scroll">
          <table>
            <thead>
              <tr><th>{t.company}</th><th>{t.site}</th><th>{t.ends}</th><th>{t.status}</th>{canManage && <th>{t.actions}</th>}</tr>
            </thead>
            <tbody>
              {rows.map((trial) => {
                const left = trial.status === "active" ? daysLeft(trial.trial_ends_at) : null;
                const canPay = ["active", "expired", "suspended"].includes(trial.status);
                return (
                  <tr key={trial.id}>
                    <td><strong>{trial.company}</strong><small>{trial.name} · {trial.email} · {trial.market.toUpperCase()}</small></td>
                    <td dir="ltr">{trial.site_url ? <a href={trial.site_url} target="_blank" rel="noreferrer">{trial.site_name}</a> : "—"}</td>
                    <td>{trial.trial_ends_at ? trial.trial_ends_at.slice(0, 10) : "—"}{left !== null && <small>{t.daysLeft(left)}</small>}</td>
                    <td><span className={`tr-badge tr-${trial.status}`}>{t.s[trial.status] ?? trial.status}</span>{trial.last_error && <small className="tr-errline" title={trial.last_error}>{trial.last_error}</small>}</td>
                    {canManage && (
                      <td className="tr-actions">
                        {["active", "expired", "suspended"].includes(trial.status) && <button type="button" disabled={busy === trial.id} onClick={() => extend(trial)}>{t.extend}</button>}
                        {["active", "converted"].includes(trial.status) && <button type="button" disabled={busy === trial.id} onClick={() => window.confirm(t.askSuspend) && void act(trial, "suspend")}>{t.suspend}</button>}
                        {["expired", "suspended"].includes(trial.status) && <button type="button" disabled={busy === trial.id} onClick={() => void act(trial, "reactivate")}>{t.reactivate}</button>}
                        {canPay && <button type="button" className="tr-go" disabled={busy === trial.id} onClick={() => window.confirm(t.askPaid) && void act(trial, "mark-paid")}>{t.paid}</button>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
