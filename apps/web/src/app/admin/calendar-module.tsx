"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { extractRows } from "./admin-data";
import { formatDate, marketName } from "./growth-shared";
import "./admin-growth.css";

const T = {
  ar: { title: "تقويم المحتوى", sub: "المجدول والمنشور وآخر التعديلات على مدار الشهر", refresh: "تحديث", error: "تعذر تحميل جزء من المحتوى", prev: "الشهر السابق", next: "الشهر التالي", today: "اليوم", scheduled: "مجدول", published: "منشور", edited: "تعديل", day: "عناصر اليوم", empty: "لا توجد عناصر في هذا اليوم", upcoming: "القادم للنشر", none: "لا يوجد محتوى مجدول", open: "فتح القسم", page: "صفحة", service: "خدمة", industry: "قطاع", project: "مشروع", article: "مقال", markets: "السوق", slug: "الرابط", updated: "آخر تعديل" },
  en: { title: "Content calendar", sub: "Scheduled, published and recently edited items across the month", refresh: "Refresh", error: "Some content could not be loaded", prev: "Previous month", next: "Next month", today: "Today", scheduled: "Scheduled", published: "Published", edited: "Edited", day: "Items on this day", empty: "Nothing on this day", upcoming: "Coming up", none: "Nothing is scheduled", open: "Open section", page: "Page", service: "Service", industry: "Industry", project: "Project", article: "Article", markets: "Market", slug: "Slug", updated: "Last edit" }
};

type Kind = "page" | "service" | "industry" | "project" | "article";
type Record_ = { id: number; slug: string; status: string; market_scope?: string[]; published_at?: string | null; updated_at?: string; translations?: Array<{ locale: string; title: string }> };
type Item = { key: string; kind: Kind; at: Date; type: "scheduled" | "published" | "edited"; record: Record_ };

const SECTION: Record<Kind, string> = { page: "pages", service: "services", industry: "industries", project: "projects", article: "news" };
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export default function CalendarModule({ onNavigate }: { onNavigate: (key: string) => void }) {
  const locale = useAdminLocale();
  const t = T[locale];
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState(false);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selected, setSelected] = useState(() => dayKey(new Date()));

  const refresh = useCallback(async () => {
    setError(false);
    const sources: Array<[Kind, string]> = [["page", "/api/admin/pages?per_page=100"], ...(["service", "industry", "project", "article"] as const).map((kind): [Kind, string] => [kind, `/api/admin/content?kind=${kind}&per_page=100`])];
    const lists = await Promise.all(sources.map(async ([kind, url]) => {
      try {
        const response = await fetch(url, { cache: "no-store" });
        // No permission for this type: leave it out quietly.
        if (response.status === 403) return [];
        if (!response.ok) throw new Error("load");
        return extractRows<Record_>(await response.json()).map((record): Item => {
          const type = record.status === "scheduled" ? "scheduled" : record.status === "published" && record.published_at ? "published" : "edited";
          return { key: `${kind}-${record.id}`, kind, type, record, at: new Date((type === "edited" ? record.updated_at : record.published_at ?? record.updated_at) ?? "") };
        });
      } catch {
        setError(true);
        return [];
      }
    }));
    setItems(lists.flat().filter((item) => !Number.isNaN(item.at.getTime())));
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const language = locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  const title = (record: Record_) => record.translations?.find((row) => row.locale === locale)?.title || record.translations?.[0]?.title || record.slug;
  const byDay = new Map<string, Item[]>();
  for (const item of items ?? []) byDay.set(dayKey(item.at), [...(byDay.get(dayKey(item.at)) ?? []), item]);
  const first = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay());
  const days = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const upcoming = (items ?? []).filter((item) => item.type === "scheduled").sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 6);
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  const row = (item: Item) => (
    <li key={item.key}><button type="button" onClick={() => onNavigate(SECTION[item.kind])} title={t.open}>
      <span><strong>{title(item.record)}</strong><small>{t[item.kind]} · {formatDate(item.at.toISOString(), locale)} · {(item.record.market_scope ?? []).map((m) => marketName(m, locale)).join(" / ")}</small></span>
      <span className={`ls-badge gr-${item.type}`}>{t[item.type]}</span>
    </button></li>
  );

  return (
    <div className="lm gr">
      <div className="lm-head"><div><h2>{t.title}</h2><p>{t.sub}</p></div><button className="lm-refresh" onClick={() => void refresh()} aria-label={t.refresh} title={t.refresh}><Icon name="refresh" size={15} /></button></div>
      {error && <p className="gr-note gr-bad" role="alert">{t.error}</p>}
      {items === null ? <div className="section-loading" /> : (
        <div className="gr-cal-wrap">
          <div className="gr-panel">
            <div className="gr-cal-head">
              <button type="button" className="gr-btn" onClick={() => shift(-1)} aria-label={t.prev}>{locale === "ar" ? "›" : "‹"}</button>
              <h3>{month.toLocaleDateString(language, { month: "long", year: "numeric" })}</h3>
              <button type="button" className="gr-btn" onClick={() => shift(1)} aria-label={t.next}>{locale === "ar" ? "‹" : "›"}</button>
              <button type="button" className="gr-btn" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelected(dayKey(now)); }}>{t.today}</button>
            </div>
            <div className="gr-cal">
              {days.slice(0, 7).map((day) => <span className="gr-dow" key={day.getDay()}>{day.toLocaleDateString(language, { weekday: "short" })}</span>)}
              {days.map((day) => {
                const key = dayKey(day);
                const list = byDay.get(key) ?? [];
                return (
                  <button type="button" key={key} className={`gr-day ${day.getMonth() !== month.getMonth() ? "is-out" : ""} ${key === dayKey(new Date()) ? "is-today" : ""} ${key === selected ? "is-on" : ""}`} aria-pressed={key === selected} aria-label={`${formatDate(day.toISOString(), locale)}: ${list.length}`} onClick={() => setSelected(key)}>
                    <span>{day.getDate()}</span>
                    <i>{list.slice(0, 3).map((item) => <b key={item.key} className={`gr-${item.type}`} />)}{list.length > 3 && <em>+{list.length - 3}</em>}</i>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="gr-stack">
            <div className="gr-panel"><h3>{t.day}</h3>{byDay.get(selected)?.length ? <ul className="gr-list">{byDay.get(selected)!.map(row)}</ul> : <p className="gr-empty">{t.empty}</p>}</div>
            <div className="gr-panel"><h3>{t.upcoming}</h3>{upcoming.length ? <ul className="gr-list">{upcoming.map(row)}</ul> : <p className="gr-empty">{t.none}</p>}</div>
          </div>
        </div>
      )}
    </div>
  );
}
