"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { tr, getAdminLocale } from "./admin-tr";
import "./admin-activity.css";

type Client = {
  ip?: string | null;
  device?: string | null;
  os?: string | null;
  browser?: string | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
};

type Activity = {
  id: number;
  action: string;
  subject_type: string | null;
  subject_id: string | null;
  description: string;
  metadata: { status_code?: number; parameters?: Record<string, unknown>; ip?: string; client?: Client } | null;
  created_at: string;
  actor?: { id: number; name: string; email: string } | null;
};

type Pair = [string, string];
type Kind = "create" | "edit" | "delete" | "auth" | "other";

const SPECIAL: Record<string, { text: Pair; kind: Kind }> = {
  LOGIN: { text: ["تسجيل دخول", "Sign-in"], kind: "auth" },
  LOGIN_FAILED: { text: ["محاولة دخول فاشلة", "Failed sign-in"], kind: "auth" },
  LOGOUT: { text: ["تسجيل خروج", "Sign-out"], kind: "auth" },
  MFA_ENABLED: { text: ["تفعيل التحقق بخطوتين", "Two-step verification on"], kind: "auth" },
  MFA_DISABLED: { text: ["إيقاف التحقق بخطوتين", "Two-step verification off"], kind: "auth" }
};
const VERBS: Record<string, { text: Pair; kind: Kind }> = {
  POST: { text: ["إضافة", "Create"], kind: "create" },
  PUT: { text: ["تعديل", "Update"], kind: "edit" },
  PATCH: { text: ["تعديل", "Update"], kind: "edit" },
  DELETE: { text: ["حذف", "Delete"], kind: "delete" }
};
const EXTRA: Array<[string, Pair]> = [
  ["unpublish", ["إلغاء نشر", "Unpublish"]],
  ["publish", ["نشر", "Publish"]],
  ["schedule", ["جدولة", "Schedule"]],
  ["restore", ["استرجاع", "Restore"]],
  ["upload", ["رفع", "Upload"]]
];
const SUBJECTS: Record<string, Pair> = {
  pages: ["صفحة", "page"],
  content: ["محتوى", "content"],
  media: ["ملف وسائط", "media file"],
  leads: ["طلب تواصل", "lead"],
  users: ["مستخدم", "user"],
  redirects: ["تحويل", "redirect"],
  settings: ["إعدادات", "settings"]
};
const DEVICES: Record<string, Pair> = {
  desktop: ["حاسوب", "Desktop"],
  mobile: ["هاتف", "Phone"],
  tablet: ["جهاز لوحي", "Tablet"],
  bot: ["آلي", "Automated"]
};
const PRIVATE_IP = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fe80:|fc|fd)/i;

function describe(item: Activity, en: boolean): { title: string; target: string; kind: Kind } {
  const pick = (pair: Pair) => (en ? pair[1] : pair[0]);
  const special = SPECIAL[item.action];
  if (special) return { title: pick(special.text), target: item.description.slice(item.action.length).trim(), kind: special.kind };
  const [method = "", route = ""] = item.action.split(" ");
  const verb = VERBS[method];
  if (!verb) return { title: item.description, target: "", kind: "other" };
  const extra = EXTRA.find(([key]) => route.includes(key));
  const subject = item.subject_type ? SUBJECTS[item.subject_type] : undefined;
  const base = pick(extra ? extra[1] : verb.text);
  return {
    title: subject ? base + " " + pick(subject) : base,
    target: item.subject_id ? "#" + item.subject_id : "",
    kind: extra ? "edit" : verb.kind
  };
}

function place(client: Client | undefined, ip: string, en: boolean): { code: string; text: string } | null {
  const code = client?.country?.toUpperCase() ?? "";
  if (code) {
    let country = code;
    try { country = new Intl.DisplayNames([en ? "en" : "ar"], { type: "region" }).of(code) ?? code; } catch { /* keep the code */ }
    return { code, text: [client?.city, country].filter(Boolean).join(en ? ", " : "، ") };
  }
  if (ip && PRIVATE_IP.test(ip)) return { code: "", text: en ? "Local network" : "شبكة محلية" };
  return null;
}

function when(value: string, lang: string): { day: string; time: string } {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: "—", time: "" };
  return {
    day: new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(date),
    time: new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(date)
  };
}

function Glyph({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}

const OP_PATH: Record<Kind, string> = {
  create: "M12 5v14M5 12h14",
  edit: "M4 20h4l10-10-4-4L4 16v4z",
  delete: "M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3",
  auth: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  other: "M12 8v4l3 2M12 3a9 9 0 100 18 9 9 0 000-18z"
};
const DEVICE_PATH: Record<string, string> = {
  desktop: "M3 6a2 2 0 012-2h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM8 21h8M12 17v4",
  mobile: "M8 2h8a1 1 0 011 1v18a1 1 0 01-1 1H8a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  tablet: "M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM11 17h2",
  bot: "M7 8h10a2 2 0 012 2v7a2 2 0 01-2 2H7a2 2 0 01-2-2v-7a2 2 0 012-2zM12 4v4M9 13h.01M15 13h.01"
};

export default function ActivityModule() {
  const en = getAdminLocale() === "en";
  const lang = en ? "en-GB" : "ar-EG";
  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async (silent: boolean) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/admin/activity?per_page=100", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل سجل النشاط."));
      setItems(Array.isArray(payload.data) ? payload.data : []);
      setError("");
    } catch (cause) {
      if (!silent) setError(cause instanceof Error ? cause.message : tr("تعذر تحميل سجل النشاط."));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    const timer = window.setInterval(() => { if (!document.hidden) void load(true); }, 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items
      .filter((item) => filter === "all" || item.subject_type === filter)
      .map((item) => {
        const client = item.metadata?.client;
        const ip = client?.ip ?? item.metadata?.ip ?? "";
        const d = describe(item, en);
        const where = place(client, ip, en);
        const name = item.actor?.name ?? (d.kind === "auth" && d.target ? d.target : client ? tr("مستخدم محذوف") : en ? "System" : "النظام");
        return { item, client, ip, d, where, name };
      })
      .filter((row) => !needle || [row.d.title, row.d.target, row.name, row.ip, row.where?.text, row.client?.browser, row.client?.os].join(" ").toLowerCase().includes(needle));
  }, [items, filter, query, en]);

  const head = (ar: string, english: string) => (en ? english : ar);

  return <section className="activity-module">
    <div className="act-bar">
      <div className="act-count"><strong>{rows.length}</strong><span>{head("عملية", "events")}</span></div>
      <span className="act-live"><i />{head("مباشر", "Live")}</span>
      <label className="act-search">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={head("ابحث بالمستخدم أو الـ IP أو الموقع", "Search user, IP or location")} aria-label={head("بحث", "Search")} />
      </label>
      <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={head("تصنيف", "Category")}>
        <option value="all">{tr("كل الأنشطة")}</option><option value="pages">{tr("الصفحات")}</option><option value="content">{tr("المحتوى")}</option><option value="media">{tr("الوسائط")}</option><option value="users">{tr("المستخدمون")}</option><option value="redirects">{tr("التحويلات")}</option><option value="settings">{tr("الإعدادات")}</option>
      </select>
      <button type="button" className="act-refresh" onClick={() => void load(false)} aria-label={head("تحديث", "Refresh")} title={head("تحديث", "Refresh")}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 11-2.3-5.6M20 4v5h-5" /></svg>
      </button>
    </div>
    {loading ? <p className="act-empty">{tr("جارٍ تحميل السجل...")}</p> : error ? <p className="act-error">{error}</p> : rows.length === 0 ? <p className="act-empty">{tr("لا توجد عمليات مسجلة لهذا التصنيف.")}</p> : <div className="act-wrap"><table className="act-table">
      <thead><tr><th>{head("العملية", "Operation")}</th><th>{head("المستخدم", "User")}</th><th>{head("الجهاز", "Device")}</th><th>{head("عنوان IP", "IP address")}</th><th>{head("الموقع", "Location")}</th><th>{head("النتيجة", "Result")}</th><th>{head("الوقت", "Time")}</th></tr></thead>
      <tbody>{rows.map(({ item, client, ip, d, where, name }) => {
        const code = item.metadata?.status_code;
        const failed = /FAIL/i.test(item.action) || (code ?? 0) >= 400;
        const stamp = when(item.created_at, lang);
        const deviceKey = client?.device ?? "";
        const deviceName = [client?.browser, client?.os].filter(Boolean).join(" · ");
        return <tr key={item.id}>
          <td data-label={head("العملية", "Operation")}><div className="act-op"><span className={"act-ic act-" + d.kind}><Glyph d={OP_PATH[d.kind]} /></span><div><strong>{d.title}</strong>{d.target ? <small dir="ltr">{d.target}</small> : null}</div></div></td>
          <td data-label={head("المستخدم", "User")}><div className="act-user"><span className="act-avatar">{name.trim().charAt(0).toUpperCase() || "?"}</span><div><strong>{name}</strong>{item.actor?.email ? <small dir="ltr">{item.actor.email}</small> : null}</div></div></td>
          <td data-label={head("الجهاز", "Device")}>{deviceKey || deviceName ? <div className="act-dev"><span className="act-devic"><Glyph d={DEVICE_PATH[deviceKey] ?? DEVICE_PATH.desktop} /></span><div><strong>{deviceName || "—"}</strong>{DEVICES[deviceKey] ? <small>{en ? DEVICES[deviceKey][1] : DEVICES[deviceKey][0]}</small> : null}</div></div> : <span className="act-muted">—</span>}</td>
          <td data-label={head("عنوان IP", "IP address")}>{ip ? <span className="act-ip" dir="ltr">{ip}</span> : <span className="act-muted">—</span>}</td>
          <td data-label={head("الموقع", "Location")}>{where ? <div className="act-loc">{where.code ? <span className="act-code">{where.code}</span> : null}<strong>{where.text}</strong></div> : <span className="act-muted">—</span>}</td>
          <td data-label={head("النتيجة", "Result")}><span className={"act-res " + (failed ? "bad" : "ok")}>{code ?? (failed ? head("فشل", "Failed") : head("نجاح", "OK"))}</span></td>
          <td data-label={head("الوقت", "Time")}><div className="act-time"><strong>{stamp.day}</strong><small>{stamp.time}</small></div></td>
        </tr>;
      })}</tbody>
    </table></div>}
  </section>;
}
