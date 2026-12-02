"use client";

import { Fragment, useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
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
  lat?: number | null;
  lng?: number | null;
  gps?: Gps | null;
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

type Gps = { lat: number; lng: number; acc: number };

/** Google Maps satellite view of the city or country the request came from (taken from the IP). */
function mapLink(client: Client | undefined): string | null {
  const lat = client?.lat;
  const lng = client?.lng;
  if (typeof lat === "number" && typeof lng === "number") {
    const at = lat.toFixed(4) + "," + lng.toFixed(4);
    return "https://www.google.com/maps/place/" + at + "/@" + at + ",15z/data=!3m1!1e3";
  }
  const code = (client?.country ?? "").toUpperCase();
  if (!code) return null;
  let name = code;
  try { name = new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { /* keep the code */ }
  return "https://www.google.com/maps/place/" + encodeURIComponent([client?.city, name].filter(Boolean).join(", ")) + "/data=!3m1!1e3";
}

/** Satellite view centred on the exact position the device reported. */
function preciseLink(g: Gps): string {
  const at = g.lat.toFixed(6) + "," + g.lng.toFixed(6);
  return "https://www.google.com/maps/place/" + at + "/@" + at + ",19z/data=!3m1!1e3";
}

function ago(value: string, lang: string): string {
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  if (Number.isNaN(diff)) return "—";
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const minutes = Math.round(diff / 60);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(diff / 3600);
  if (Math.abs(hours) < 48) return rtf.format(hours, "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

const CELL_PATH = {
  ip: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  pin: "M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z",
  clock: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
  start: "M5 4h14a1 1 0 011 1v15a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM4 9h16M9 2v4M15 2v4",
  login: "M15 3h4a1 1 0 011 1v16a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3",
  list: "M4 6h16M4 12h16M4 18h10"
};

type Live = { id: number; label: string | null; browser: string | null; os: string | null; device: string | null; ip: string | null; city?: string | null; country?: string | null; lat?: number | null; lng?: number | null; gps?: Gps | null; created_at: string; last_used_at: string | null; expires_at: string | null; current: boolean };
type DeviceRow = { key: string; live: Live | null; client: Client; ip: string; name: string; last: string; ops: number; logins: number };
type Notice = { kind: "ok" | "bad"; text: string };

function dayLabel(value: string, lang: string, en: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(date)) / 86400000);
  if (diff === 0) return en ? "Today" : "اليوم";
  if (diff === 1) return en ? "Yesterday" : "أمس";
  return new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
}

export default function ActivityModule() {
  const en = getAdminLocale() === "en";
  const lang = en ? "en-GB" : "ar-EG";
  const head = (ar: string, english: string) => (en ? english : ar);
  const [items, setItems] = useState<Activity[]>([]);
  const [sessions, setSessions] = useState<Live[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [showAllEv, setShowAllEv] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(async (silent: boolean) => {
    if (!silent) setLoading(true);
    try {
      const [response, secResponse] = await Promise.all([
        fetch("/api/admin/activity?per_page=100", { cache: "no-store" }),
        fetch("/api/auth/security", { cache: "no-store" }).catch(() => null)
      ]);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? tr("تعذر تحميل سجل النشاط."));
      setItems(Array.isArray(payload.data) ? payload.data : []);
      if (secResponse && secResponse.ok) {
        const sec = await secResponse.json().catch(() => null) as { data?: { sessions?: Live[] } } | null;
        if (sec?.data?.sessions) setSessions(sec.data.sessions);
      }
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

  const base = useMemo(() => items.map((item) => {
    const client = item.metadata?.client;
    const ip = client?.ip ?? item.metadata?.ip ?? "";
    const d = describe(item, en);
    const where = place(client, ip, en);
    const name = item.actor?.name ?? (d.kind === "auth" && d.target ? d.target : client ? tr("مستخدم محذوف") : en ? "System" : "النظام");
    return { item, client, ip, d, where, name };
  }), [items, en]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return base
      .filter((row) => filter === "all" || row.item.subject_type === filter)
      .filter((row) => !needle || [row.d.title, row.d.target, row.name, row.ip, row.where?.text, row.client?.browser, row.client?.os].join(" ").toLowerCase().includes(needle));
  }, [base, filter, query]);

  const devices = useMemo(() => {
    const groups = new Map<string, { client: Client; ip: string; name: string; last: string; ops: number; logins: number }>();
    for (const row of base) {
      const c = row.client;
      if (!c || (!c.browser && !c.os)) continue;
      const key = [c.browser, c.os, row.ip].join("|");
      const found = groups.get(key);
      const isLogin = row.item.action === "LOGIN" ? 1 : 0;
      if (found) {
        found.ops += 1;
        found.logins += isLogin;
        if (!found.client.gps && c.gps) found.client = { ...found.client, gps: c.gps };
        continue;
      }
      groups.set(key, { client: c, ip: row.ip, name: row.name, last: row.item.created_at, ops: 1, logins: isLogin });
    }
    const owner = base.find((row) => row.item.actor)?.item.actor?.name ?? "—";
    const liveKeys = new Set<string>();
    const live: DeviceRow[] = [...sessions]
      .sort((x, y) => Number(y.current) - Number(x.current) || new Date(y.last_used_at ?? y.created_at).getTime() - new Date(x.last_used_at ?? x.created_at).getTime())
      .map((session) => {
        const key = [session.browser, session.os, session.ip ?? ""].join("|");
        liveKeys.add(key);
        const group = groups.get(key);
        const client: Client = { ip: session.ip, device: session.device, os: session.os, browser: session.browser, country: session.country, city: session.city, lat: session.lat, lng: session.lng, gps: session.gps ?? group?.client.gps ?? null };
        return { key: "s" + session.id, live: session, client, ip: session.ip ?? "", name: owner, last: session.last_used_at ?? session.created_at, ops: group?.ops ?? 0, logins: group?.logins ?? 0 };
      });
    const past: DeviceRow[] = Array.from(groups.entries())
      .filter(([key]) => !liveKeys.has(key))
      .map(([key, group]) => ({ key: "p" + key, live: null, client: group.client, ip: group.ip, name: group.name, last: group.last, ops: group.ops, logins: group.logins }));
    const needle = query.trim().toLowerCase();
    return [...live, ...past].filter((row) => !needle || [row.name, row.ip, row.client.browser, row.client.os, row.client.city, row.client.country].join(" ").toLowerCase().includes(needle));
  }, [base, sessions, query]);

  const others = sessions.filter((session) => !session.current).length;

  async function run(url: string, method: string, key: string, okText: string) {
    setBusy(key);
    setNotice(null);
    try {
      const response = await fetch(url, { method, headers: { Accept: "application/json" } });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { message?: string };
        setNotice({ kind: "bad", text: payload.message ?? head("تعذر تنفيذ الطلب.", "The request could not be completed.") });
        return;
      }
      setNotice({ kind: "ok", text: okText });
      await load(true);
    } catch {
      setNotice({ kind: "bad", text: head("تعذر الاتصال بالخدمة.", "Could not reach the service.") });
    } finally {
      setBusy("");
    }
  }

  function endSession(id: number) { void run("/api/auth/sessions/" + id, "DELETE", "s" + id, head("تم إنهاء الجلسة.", "Session ended.")); }
  function endOthers() {
    if (!window.confirm(head("إنهاء كل الجلسات الأخرى؟", "End all other sessions?"))) return;
    void run("/api/auth/sessions/others", "DELETE", "so", head("تم إنهاء باقي الجلسات.", "Other sessions ended."));
  }

  function locate() {
    if (!("geolocation" in navigator)) { setNotice({ kind: "bad", text: head("المتصفح لا يدعم تحديد الموقع.", "This browser does not support geolocation.") }); return; }
    setBusy("geo");
    setNotice(null);
    try { window.sessionStorage.removeItem("nds_geo_denied"); } catch { /* storage blocked */ }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch("/api/auth/location", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ lat: position.coords.latitude, lng: position.coords.longitude, accuracy: position.coords.accuracy })
          });
          setNotice(response.ok ? { kind: "ok", text: head("تم تحديد موقع هذا الجهاز بدقة.", "This device's location was captured.") } : { kind: "bad", text: head("تعذر حفظ الموقع.", "Could not save the location.") });
          if (response.ok) await load(true);
        } catch {
          setNotice({ kind: "bad", text: head("تعذر حفظ الموقع.", "Could not save the location.") });
        } finally {
          setBusy("");
        }
      },
      (failure) => {
        setBusy("");
        setNotice({ kind: "bad", text: failure.code === failure.PERMISSION_DENIED
          ? head("تم رفض إذن الموقع. فعّله من أيقونة القفل بجوار العنوان ثم أعد المحاولة.", "Location permission was denied. Allow it from the lock icon next to the address and try again.")
          : head("تعذر تحديد الموقع الآن.", "Could not get the location right now.") });
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  }

  const locButton = (client: Client | undefined, small: boolean) => {
    const cls = "act-loc" + (small ? " sm" : "");
    const gps = client?.gps;
    if (gps) return <a className={cls + " live"} href={preciseLink(gps)} target="_blank" rel="noopener noreferrer" title={head("موقع فعلي من الجهاز: ", "Real device location: ") + gps.lat.toFixed(5) + ", " + gps.lng.toFixed(5)}><i />{head("الموقع", "Location")}<em>{"±" + gps.acc + (en ? " m" : " م")}</em></a>;
    const map = mapLink(client);
    if (map) return <a className={cls + " live"} href={map} target="_blank" rel="noopener noreferrer" title={head("فتح الموقع على خرائط جوجل (قمر صناعي)", "Open on Google Maps (satellite)")}><i />{head("الموقع", "Location")}</a>;
    return <span className={cls + " off"}><i />{head("الموقع", "Location")}<em>{head("لم يُحدَّد", "not captured")}</em></span>;
  };

  const devicesShown = devices.slice(0, 10);
  const eventsShown = showAllEv ? rows : rows.slice(0, 10);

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
    {notice ? <div className={"act-notice " + notice.kind} role="status">{notice.text}</div> : null}
    {loading ? <p className="act-empty">{tr("جارٍ تحميل السجل...")}</p> : error ? <p className="act-error">{error}</p> : rows.length === 0 && devices.length === 0 ? <p className="act-empty">{tr("لا توجد عمليات مسجلة لهذا التصنيف.")}</p> : <div className="act-duo">
      <div className="act-card act-panel">
        <div className="act-head"><h3>{head("الجلسات النشطة والأجهزة", "Active sessions & devices")}<em className="act-n">{devices.length > 10 ? "10/" + devices.length : devices.length}</em></h3>{others > 0 && <button type="button" className="act-btn" disabled={busy === "so"} onClick={() => endOthers()}>{head("إنهاء كل الجلسات الأخرى", "End all other sessions")}</button>}</div>
        <div className="act-scroll">{devices.length === 0 ? <p className="act-muted">—</p> : <>
          {devicesShown.map((dv) => {
            const s = dv.live;
            const deviceKey = dv.client.device ?? "";
            const fresh = s?.last_used_at ? Date.now() - new Date(s.last_used_at).getTime() < 300000 : false;
            const where = place(dv.client, dv.ip, en);
            const title = [dv.client.browser, dv.client.os].filter(Boolean).join(" · ");
            let pct = 0;
            if (s?.expires_at) {
              const started = new Date(s.created_at).getTime();
              const ends = new Date(s.expires_at).getTime();
              pct = ends > started ? Math.max(0, Math.min(100, Math.round(((ends - Date.now()) / (ends - started)) * 100))) : 0;
            }
            return <article key={dv.key} className={"act-ses dc " + (s ? (s.current ? "now" : "live") : "past")}>
              <div className="dc-top">
                <span className="dc-ico"><Glyph d={DEVICE_PATH[deviceKey] ?? DEVICE_PATH.desktop} />{fresh ? <i className="dc-pulse" /> : null}</span>
                <div className="dc-id">
                  <strong>{title || head("جلسة بدون تفاصيل الجهاز", "Session without device details")}</strong>
                  <span>{DEVICES[deviceKey] ? (en ? DEVICES[deviceKey][1] : DEVICES[deviceKey][0]) : head("جهاز", "Device")}</span>
                </div>
                {s && !s.current && <button type="button" className="act-btn" disabled={busy === "s" + s.id} onClick={() => endSession(s.id)}>{head("إنهاء", "End")}</button>}
              </div>
              <div className="dc-pills">
                {s?.current && <span className="dc-pill ok">{head("هذه الجلسة", "This session")}</span>}
                {fresh && <span className="dc-pill live"><i />{head("نشطة الآن", "Active now")}</span>}
                {s && !s.current && !fresh && <span className="dc-pill live">{head("جلسة نشطة", "Active session")}</span>}
                {!s && <span className="dc-pill">{head("جهاز سابق", "Past device")}</span>}
              </div>
              {(dv.logins > 0 || dv.ops > 0) && <div className="dc-stats">
                <div className="dc-stat"><span className="dc-sic"><Glyph d={CELL_PATH.login} /></span><div><b>{dv.logins}</b><span>{head("دخول", "sign-ins")}</span></div></div>
                <div className="dc-stat"><span className="dc-sic"><Glyph d={CELL_PATH.list} /></span><div><b>{dv.ops}</b><span>{head("عملية", "events")}</span></div></div>
              </div>}
              <ul className="dc-list">
                <li><span className="dc-lic"><Glyph d={CELL_PATH.ip} /></span><span className="dc-lab">{head("عنوان IP", "IP address")}</span><span className="dc-val">{dv.ip ? <span className="act-ip" dir="ltr">{dv.ip}</span> : "—"}</span></li>
                <li><span className="dc-lic"><Glyph d={CELL_PATH.user} /></span><span className="dc-lab">{head("المستخدم", "User")}</span><span className="dc-val">{dv.name}</span></li>
                <li><span className="dc-lic"><Glyph d={CELL_PATH.pin} /></span><span className="dc-lab">{head("الموقع", "Location")}</span><span className="dc-val">{where ? <>{where.code ? <span className="act-code">{where.code}</span> : null}{" "}{where.text}</> : "—"}</span></li>
              </ul>
              <div className="dc-actions">{locButton(dv.client, false)}{s?.current && !dv.client.gps ? <button type="button" className="act-locate" disabled={busy === "geo"} onClick={() => locate()}><i />{head("حدّد موقعي الآن", "Locate me now")}</button> : null}</div>
              {s?.expires_at && <div className="dc-foot"><span className={"dc-ring" + (pct < 15 ? " low" : "")} style={{ "--p": pct } as CSSProperties}><em>{pct}</em></span><div className="dc-fcopy"><strong>{head("انتهاء الجلسة", "Session expiry")}</strong><span>{ago(s.expires_at, lang)}</span></div></div>}
              {s && !s.browser && !s.os && <p className="act-note">{head("جلسة سُجّلت قبل تتبع تفاصيل الجهاز، فلا تتوفر بياناتها.", "Created before device details were tracked, so none are available.")}</p>}
            </article>;
          })}
        </>}</div>
      </div>

      <div className="act-card act-panel act-wide">
        <div className="act-head"><h3>{head("سجل العمليات", "Operations log")}<em className="act-n">{rows.length}</em></h3><span className="act-live"><i />{head("مباشر", "Live")}</span></div>
        {rows.length === 0 ? <p className="act-muted">{tr("لا توجد عمليات مسجلة لهذا التصنيف.")}</p> : <div className={"act-wrap" + (showAllEv ? " open" : "")}><table className="act-table">
          <thead><tr><th>{head("العملية", "Operation")}</th><th>{head("المستخدم", "User")}</th><th>{head("الجهاز", "Device")}</th><th>{head("عنوان IP", "IP address")}</th><th>{head("الموقع", "Location")}</th><th>{head("النتيجة", "Result")}</th><th>{head("الوقت", "Time")}</th></tr></thead>
          <tbody>{eventsShown.map(({ item, client, ip, d, where, name }, index) => {
            const code = item.metadata?.status_code;
            const failed = /FAIL/i.test(item.action) || (code ?? 0) >= 400;
            const stamp = when(item.created_at, lang);
            const deviceKey = client?.device ?? "";
            const deviceName = [client?.browser, client?.os].filter(Boolean).join(" · ");
            const scope = item.subject_type ? SUBJECTS[item.subject_type] : undefined;
            return <Fragment key={item.id}>
              <tr className={failed ? "act-rowbad" : undefined} title={item.action}>
                <td data-label={head("العملية", "Operation")}><div className="act-op"><span className={"act-ic act-" + d.kind}><Glyph d={OP_PATH[d.kind]} /></span><div><strong>{d.title}</strong>{d.target ? <small dir="ltr">{d.target}</small> : null}{scope ? <span className="act-scope">{en ? scope[1] : scope[0]}</span> : null}</div></div></td>
                <td data-label={head("المستخدم", "User")}><div className="act-user"><span className="act-avatar">{name.trim().charAt(0).toUpperCase() || "?"}</span><div><strong>{name}</strong>{item.actor?.email ? <small dir="ltr">{item.actor.email}</small> : null}</div></div></td>
                <td data-label={head("الجهاز", "Device")}>{deviceKey || deviceName ? <div className="act-dev"><span className="act-devic"><Glyph d={DEVICE_PATH[deviceKey] ?? DEVICE_PATH.desktop} /></span><div><strong>{deviceName || "—"}</strong>{DEVICES[deviceKey] ? <small>{en ? DEVICES[deviceKey][1] : DEVICES[deviceKey][0]}</small> : null}</div></div> : <span className="act-muted">—</span>}</td>
                <td data-label={head("عنوان IP", "IP address")}>{ip ? <span className="act-ip" dir="ltr">{ip}</span> : <span className="act-muted">—</span>}</td>
                <td data-label={head("الموقع", "Location")}><div className="act-tdloc">{where ? <span className="act-where">{where.code ? <span className="act-code">{where.code}</span> : null}{where.text}</span> : null}{locButton(client, true)}</div></td>
                <td data-label={head("النتيجة", "Result")}><span className={"act-res " + (failed ? "bad" : "ok")}>{code ?? (failed ? head("فشل", "Failed") : head("نجاح", "OK"))}</span></td>
                <td data-label={head("الوقت", "Time")}><div className="act-time"><strong>{stamp.day}</strong><small>{stamp.time + " · " + ago(item.created_at, lang)}</small></div></td>
              </tr>
            </Fragment>;
          })}</tbody>
        </table></div>}
        {rows.length > 10 && <button type="button" className="act-more" onClick={() => setShowAllEv((value) => !value)}>{showAllEv ? head("عرض أقل", "Show less") : head("عرض المزيد ...", "Show more ...") + " (" + (rows.length - 10) + ")"}</button>}
      </div>
    </div>}
  </section>;
}
