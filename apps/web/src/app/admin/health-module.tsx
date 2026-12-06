"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import "./admin-growth.css";

const T = {
  ar: { title: "حالة الموقع والتكاملات", sub: "فحص مباشر لصفحات الموقع وخدمة البيانات وبيانات التواصل", run: "إعادة الفحص", score: "نتيجة الفحص", ok: "سليم", warn: "يحتاج انتباه", bad: "متوقف", details: "التفاصيل", pages: "صفحات الموقع", api: "خدمة البيانات (API)", contact: "بيانات التواصل الظاهرة للزوار", homeAr: "الصفحة الرئيسية (عربي)", homeEn: "الصفحة الرئيسية (إنجليزي)", proposal: "صفحة طلب عرض السعر", sitemap: "خريطة الموقع sitemap.xml", robots: "ملف robots.txt", dash: "اتصال لوحة التحكم بالخدمة", status: "رمز الاستجابة", time: "زمن الاستجابة", ms: "ملّي ثانية", slow: "الاستجابة بطيئة", missing: "ناقص", complete: "مكتمل", fix: "استكمال من «الأسواق واللغات»", denied: "لا تملك صلاحية قراءة الإعدادات", contact_email: "البريد الإلكتروني", contact_phone: "الهاتف", address: "العنوان", whatsapp_url: "رابط واتساب", linkedin_url: "رابط LinkedIn", instagram_url: "رابط Instagram", sa: "السعودية", eg: "مصر" },
  en: { title: "Site health & integrations", sub: "A live check of the site pages, the data service and contact details", run: "Run again", score: "Health score", ok: "Healthy", warn: "Needs attention", bad: "Down", details: "Details", pages: "Site pages", api: "Data service (API)", contact: "Contact details shown to visitors", homeAr: "Home page (Arabic)", homeEn: "Home page (English)", proposal: "Proposal request page", sitemap: "sitemap.xml", robots: "robots.txt", dash: "Dashboard connection to the service", status: "Response code", time: "Response time", ms: "ms", slow: "The response is slow", missing: "Missing", complete: "Complete", fix: "Fill it in under “Markets & languages”", denied: "You cannot read the settings", contact_email: "Email", contact_phone: "Phone", address: "Address", whatsapp_url: "WhatsApp link", linkedin_url: "LinkedIn link", instagram_url: "Instagram link", sa: "Saudi Arabia", eg: "Egypt" }
};

type Key = keyof (typeof T)["en"];
type State = "ok" | "warn" | "bad";
type Check = { id: string; group: "pages" | "api" | "contact"; label: Key; suffix?: Key; state: State; code?: number; ms?: number; missing?: Key[] };

const PAGES: Array<[Key, string]> = [["homeAr", "/"], ["homeEn", "/en"], ["proposal", "/sa/ar/request-proposal"]];
const ORDER: string[] = [...PAGES.map(([label]) => label), "dash", "sa", "eg"];
const FIELDS = ["contact_email", "contact_phone", "address", "whatsapp_url", "linkedin_url", "instagram_url"] as const;

async function probe(id: string, group: "pages" | "api", label: Key, url: string): Promise<Check> {
  const started = performance.now();
  try {
    const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    await response.text();
    const ms = Math.round(performance.now() - started);
    return { id, group, label, code: response.status, ms, state: !response.ok ? "bad" : ms > 2000 ? "warn" : "ok" };
  } catch {
    return { id, group, label, state: "bad" };
  }
}

async function contactCheck(market: "sa" | "eg"): Promise<Check | null> {
  try {
    const response = await fetch(`/api/admin/settings?market=${market}&locale=ar`, { cache: "no-store" });
    if (response.status === 403) return null;
    if (!response.ok) return { id: market, group: "contact", label: market, state: "bad", code: response.status };
    const settings = ((await response.json())?.data?.settings ?? {}) as Record<string, unknown>;
    const missing = FIELDS.filter((field) => !settings[field]);
    return { id: market, group: "contact", label: market, state: missing.length ? "warn" : "ok", missing };
  } catch {
    return { id: market, group: "contact", label: market, state: "bad" };
  }
}

export default function HealthModule({ onNavigate, embedded = false }: { onNavigate: (key: string) => void; embedded?: boolean }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [running, setRunning] = useState(true);

  const run = useCallback(() => {
    setChecks([]);
    setRunning(true);
    const tasks: Array<Promise<Check | null>> = [
      ...PAGES.map(([label, url]) => probe(label, "pages", label, url)),
      probe("dash", "api", "dash", "/api/admin/dashboard/overview"),
      // The public site shows Saudi Arabia only; Egypt settings are still edited in the dashboard.
      contactCheck("sa"),
      contactCheck("eg")
    ];
    let pending = tasks.length;
    tasks.forEach((task) => task.then((item) => {
      if (item) setChecks((current) => [...(current ?? []), item]);
      pending -= 1;
      if (!pending) setRunning(false);
    }));
  }, []);
  useEffect(() => { void run(); }, [run]);

  const ordered = [...(checks ?? [])].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const score = checks?.length ? Math.round((checks.reduce((sum, check) => sum + (check.state === "ok" ? 1 : check.state === "warn" ? 0.5 : 0), 0) / checks.length) * 100) : 0;

  if (embedded) {
    const contactWord = locale === "ar" ? "بيانات التواصل" : "Contact details";
    return (
      <div className="sx-card sx-hlive">
        <div className="sx-head"><h3>{t.title}</h3><button type="button" className="sx-mini" disabled={running} onClick={run}>{t.run}</button></div>
        <ul className="sx-hlive-list">
          {ORDER.map((id) => {
            const check = ordered.find((item) => item.id === id);
            if (!check && !running) return null;
            const label = (id === "sa" || id === "eg" ? contactWord + " · " : "") + t[id as Key];
            if (!check) return <li key={id} className="wait"><i>…</i><span>{label}</span></li>;
            const detail = check.state === "bad" ? String(check.code ?? "—") : check.missing?.length ? `${t.missing}: ${check.missing.length}` : check.ms !== undefined ? `${check.ms} ${t.ms}` : "";
            return <li key={id} className={check.state === "ok" ? "ok" : check.state === "warn" ? "warn" : ""}><i>{check.state === "ok" ? "✓" : "!"}</i><span>{label}</span><em>{detail}</em></li>;
          })}
        </ul>
        {ordered.some((check) => check.missing?.length) && <button type="button" className="sx-mini" onClick={() => onNavigate("markets")}>{t.fix}</button>}
      </div>
    );
  }

  return (
    <div className="lm gr">
      <div className="lm-head"><div><h2>{t.title}</h2><p>{t.sub}</p></div><button type="button" className="gr-btn" disabled={running} onClick={() => void run()}><Icon name="refresh" size={15} />{t.run}</button></div>
      {!checks || (running && !checks.length) ? <div className="section-loading" /> : <>
        <div className="gr-kpis">
          <div className="gr-kpi"><small>{t.score}</small><b>{score}%</b></div>
          {(["ok", "warn", "bad"] as const).map((state) => <div className={`gr-kpi gr-${state}`} key={state}><small>{t[state]}</small><b>{checks.filter((check) => check.state === state).length}</b></div>)}
        </div>
        {(["pages", "api", "contact"] as const).map((group) => {
          const items = ordered.filter((check) => check.group === group);
          return items.length ? (
            <div className="gr-panel" key={group}>
              <h3>{t[group]}</h3>
              <ul className="gr-list">
                {items.map((check) => (
                  <li key={check.id}>
                    <button type="button" aria-expanded={open === check.id} onClick={() => setOpen(open === check.id ? null : check.id)}>
                      <span><strong>{t[check.label]}</strong><small>{check.ms !== undefined ? `${check.ms} ${t.ms}` : check.missing?.length ? `${t.missing}: ${check.missing.length}` : check.missing ? t.complete : t.details}</small></span>
                      <span className={`ls-badge gr-${check.state}`}>{t[check.state]}</span>
                    </button>
                    {open === check.id && (
                      <dl className="gr-detail">
                        {check.code !== undefined && <><dt>{t.status}</dt><dd>{check.code}</dd></>}
                        {check.ms !== undefined && <><dt>{t.time}</dt><dd>{check.ms} {t.ms}{check.ms > 2000 ? ` — ${t.slow}` : ""}</dd></>}
                        {check.missing && <><dt>{t.missing}</dt><dd>{check.missing.length ? check.missing.map((field) => t[field]).join(" · ") : "—"}</dd></>}
                        {check.missing && check.missing.length > 0 && <><dt /><dd><button type="button" className="gr-btn" onClick={() => onNavigate("markets")}>{t.fix}</button></dd></>}
                      </dl>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null;
        })}
      </>}
    </div>
  );
}
