"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getAdminLocale } from "./admin-tr";

export type SeoTranslation = { title: string | null; summary: string | null; seo_title: string | null; seo_description: string | null; body_excerpt?: string | null; words?: number };
export type SeoItem = { key: string; id: number; source: "page" | "content"; kind: string; slug: string; status: string; markets: string[]; updated_at?: string | null; published_at?: string | null; has_draft?: boolean; translations: Record<string, SeoTranslation> };
export type Level = "good" | "warn" | "bad";

export const LOCALES = ["ar", "en"] as const;
const POINTS: Record<Level, number> = { good: 1, warn: 0.5, bad: 0 };
const STATUS: Record<string, [string, string]> = { draft: ["مسودة", "Draft"], in_review: ["قيد المراجعة", "In review"], approved: ["معتمد", "Approved"], published: ["منشور", "Published"], archived: ["مؤرشف", "Archived"] };
const KIND: Record<string, [string, string]> = { page: ["صفحة", "Page"], service: ["خدمة", "Service"], industry: ["قطاع", "Industry"], project: ["مشروع", "Project"], news: ["خبر", "News"] };

const size = (value: string | null | undefined) => (value ?? "").trim().length;
export const titleLevel = (n: number): Level => (n === 0 ? "bad" : n >= 30 && n <= 60 ? "good" : "warn");
export const descLevel = (n: number): Level => (n === 0 ? "bad" : n >= 120 && n <= 160 ? "good" : "warn");
export const levelOfScore = (score: number): Level => (score >= 80 ? "good" : score >= 50 ? "warn" : "bad");

export function fieldLevels(item: SeoItem, locale: string): { title: Level; desc: Level; titleLen: number; descLen: number } | null {
  const trn = item.translations[locale];
  if (!trn) return null;
  const titleLen = size(trn.seo_title);
  const descLen = size(trn.seo_description);
  return { title: titleLevel(titleLen), desc: descLevel(descLen), titleLen, descLen };
}

export function scoreItem(item: SeoItem): number {
  let total = 0;
  for (const locale of LOCALES) {
    const f = fieldLevels(item, locale);
    if (f) total += POINTS[f.title] + POINTS[f.desc];
  }
  return Math.round((total / (LOCALES.length * 2)) * 100);
}

export function itemTitle(item: SeoItem, en: boolean): string {
  const order = en ? ["en", "ar"] : ["ar", "en"];
  for (const locale of order) {
    const value = item.translations[locale]?.title;
    if (value && value.trim()) return value.trim();
  }
  return item.slug || "—";
}

function kindText(item: SeoItem, en: boolean): string {
  const pair = KIND[item.kind] ?? (item.source === "page" ? KIND.page : [item.kind, item.kind]);
  return pair[en ? 1 : 0];
}

type Filter = "all" | "issues" | "ok";

export default function SeoAudit({ items, loading, error, onRetry, onPreview }: {
  items: SeoItem[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onPreview: (item: SeoItem) => void;
}) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(10);

  const rows = useMemo(() => items.map((item) => ({ item, score: scoreItem(item) })), [items]);
  const counts = useMemo(() => ({ all: rows.length, issues: rows.filter((row) => row.score < 100).length, ok: rows.filter((row) => row.score === 100).length }), [rows]);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows
      .filter((row) => filter === "all" || (filter === "issues" ? row.score < 100 : row.score === 100))
      .filter((row) => !needle || [row.item.slug, itemTitle(row.item, en), row.item.translations.ar?.title, row.item.translations.en?.title].join(" ").toLowerCase().includes(needle))
      .sort((a, b) => a.score - b.score);
  }, [rows, filter, query, en]);
  const shown = visible.slice(0, limit);

  const localeCell = (item: SeoItem, locale: string) => {
    const f = fieldLevels(item, locale);
    if (!f) return <span className="sx-chip bad">{t("لا توجد ترجمة", "No translation")}</span>;
    return <div className="sx-chips">
      <span className={"sx-chip " + f.title} title={t("المثالي 30–60 حرفًا", "Ideal 30–60 characters")}>{t("العنوان", "Title")} <b>{f.titleLen}</b>/60</span>
      <span className={"sx-chip " + f.desc} title={t("المثالي 120–160 حرفًا", "Ideal 120–160 characters")}>{t("الوصف", "Desc")} <b>{f.descLen}</b>/160</span>
    </div>;
  };

  const tabs: Array<[Filter, string, number]> = [["all", t("الكل", "All"), counts.all], ["issues", t("تحتاج تحسين", "Needs work"), counts.issues], ["ok", t("مكتملة", "Complete"), counts.ok]];

  return <div className="sx-card sx-audit">
    <div className="sx-head">
      <div><h3>{t("مركز تدقيق SEO", "SEO audit center")}<em className="sx-count">{rows.length}</em></h3><p>{t("عنوان ووصف كل صفحة ومحتوى بالعربية والإنجليزية مع تقييم تلقائي.", "Title and description of every page and entry in Arabic and English, scored automatically.")}</p></div>
      <label className="sx-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(10); }} placeholder={t("بحث بالعنوان أو الرابط...", "Search title or slug...")} /></label>
    </div>
    <div className="sx-tabs" role="tablist">{tabs.map(([key, label, n]) => <button key={key} type="button" role="tab" aria-selected={filter === key} className={"sx-tab" + (filter === key ? " on" : "")} onClick={() => { setFilter(key); setLimit(10); }}>{label}<em>{n}</em></button>)}</div>
    {loading ? <div className="sx-skels"><i className="sx-skel" /><i className="sx-skel" /><i className="sx-skel" /></div>
      : error ? <div className="sx-empty"><p>{error}</p><button type="button" className="sx-mini" onClick={onRetry}>{t("إعادة المحاولة", "Retry")}</button></div>
      : shown.length === 0 ? <p className="sx-empty">{rows.length === 0 ? t("لا توجد صفحات أو محتوى للتدقيق بعد.", "No pages or content to audit yet.") : t("لا توجد نتائج مطابقة.", "No matching results.")}</p>
      : <div className="sx-wrap"><table className="sx-table sx-t-audit">
        <thead><tr><th>{t("الصفحة", "Page")}</th><th>{t("النوع", "Type")}</th><th>{t("العربية", "Arabic")}</th><th>English</th><th>{t("التقييم", "Score")}</th><th>{t("معاينة", "Preview")}</th></tr></thead>
        <tbody>{shown.map(({ item, score }) => <tr key={item.key}>
          <td><div className="sx-page"><strong>{itemTitle(item, en)}</strong><small dir="ltr">/{item.slug.replace(/^\/+/, "")}</small></div></td>
          <td data-label={t("النوع", "Type")}><div className="sx-stack"><span className="sx-badge info">{kindText(item, en)}</span><span className={"sx-badge " + (item.status === "published" ? "ok" : "mute")}>{(STATUS[item.status] ?? [item.status, item.status])[en ? 1 : 0]}</span></div></td>
          <td data-label={t("العربية", "Arabic")}>{localeCell(item, "ar")}</td>
          <td data-label="English">{localeCell(item, "en")}</td>
          <td data-label={t("التقييم", "Score")}><span className={"sx-sring " + levelOfScore(score)} style={{ "--p": score } as CSSProperties}><em>{score}</em></span></td>
          <td data-label={t("معاينة", "Preview")}><button type="button" className="sx-mini" onClick={() => onPreview(item)}>{t("تحرير ومعاينة", "Edit & preview")}</button></td>
        </tr>)}</tbody>
      </table></div>}
    {visible.length > 10 && <button type="button" className="sx-more" onClick={() => setLimit((value) => (value >= visible.length ? 10 : value + 10))}>{limit >= visible.length ? t("عرض أقل", "Show less") : t("عرض المزيد ...", "Show more ...") + " (" + (visible.length - limit) + ")"}</button>}
  </div>;
}

export function SerpModal({ item, onClose }: { item: SeoItem; onClose: () => void }) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const first = LOCALES.find((locale) => item.translations[locale]) ?? "ar";
  const [loc, setLoc] = useState<string>(first);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [copied, setCopied] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { title: string; desc: string }>>(() => {
    const start: Record<string, { title: string; desc: string }> = {};
    for (const locale of LOCALES) {
      const trn = item.translations[locale];
      start[locale] = { title: trn?.seo_title ?? "", desc: trn?.seo_description ?? "" };
    }
    return start;
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [onClose]);

  const base = item.translations[loc];
  const draft = drafts[loc] ?? { title: "", desc: "" };
  const shownTitle = draft.title.trim() || base?.title || item.slug;
  const shownDesc = draft.desc.trim() || base?.summary || "";
  const tl = size(draft.title);
  const dl = size(draft.desc);
  const cut = (value: string, n: number) => (value.length > n ? value.slice(0, n - 1).trimEnd() + "…" : value);
  const host = typeof window !== "undefined" ? window.location.host : "";
  const path = (loc === "en" ? "/en" : "") + "/" + item.slug.replace(/^\/+/, "");
  const dir = loc === "ar" ? "rtl" : "ltr";
  const update = (key: "title" | "desc", value: string) => setDrafts((current) => ({ ...current, [loc]: { ...(current[loc] ?? { title: "", desc: "" }), [key]: value } }));

  const tips: Array<[Level, string]> = [];
  if (tl === 0) tips.push(["bad", t("لا يوجد عنوان SEO: يعرض جوجل عنوان الصفحة العادي. اكتب عنوانًا من 30 إلى 60 حرفًا.", "No SEO title: Google falls back to the page title. Write 30–60 characters.")]);
  else if (tl > 60) tips.push(["warn", t("العنوان أطول من 60 حرفًا وقد يُقتطع في النتيجة.", "The title is over 60 characters and may be truncated.")]);
  else if (tl < 30) tips.push(["warn", t("العنوان قصير؛ أضف كلمات مفتاحية أو اسم العلامة.", "The title is short; add keywords or the brand name.")]);
  else tips.push(["good", t("طول العنوان مثالي.", "The title length is ideal.")]);
  if (dl === 0) tips.push(["bad", t("لا يوجد وصف SEO: اكتب وصفًا من 120 إلى 160 حرفًا يشجع على النقر.", "No SEO description: write 120–160 characters that invite the click.")]);
  else if (dl > 160) tips.push(["warn", t("الوصف أطول من 160 حرفًا وسيُقتطع.", "The description is over 160 characters and will be cut.")]);
  else if (dl < 120) tips.push(["warn", t("الوصف قصير؛ استغل المساحة حتى 160 حرفًا.", "The description is short; use up to 160 characters.")]);
  else tips.push(["good", t("طول الوصف مثالي.", "The description length is ideal.")]);

  async function copy(key: string, value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(key); window.setTimeout(() => setCopied(""), 1500); } catch { setCopied(""); }
  }

  return <div className="sx-ov" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="sx-modal" role="dialog" aria-modal="true" aria-label={t("معاينة جوجل", "Google preview")}>
      <div className="sx-mhead">
        <div><h3>{itemTitle(item, en)}</h3><small dir="ltr">/{item.slug.replace(/^\/+/, "")}</small></div>
        <button type="button" className="sx-mclose" onClick={onClose} aria-label={t("إغلاق", "Close")}>×</button>
      </div>
      <div className="sx-mbody">
        <div className="sx-seg">
          {LOCALES.map((locale) => <button key={locale} type="button" className={loc === locale ? "on" : ""} onClick={() => setLoc(locale)}>{locale === "ar" ? t("العربية", "Arabic") : "English"}</button>)}
          <span className="sx-seg-gap" />
          <button type="button" className={device === "desktop" ? "on" : ""} onClick={() => setDevice("desktop")}>{t("حاسوب", "Desktop")}</button>
          <button type="button" className={device === "mobile" ? "on" : ""} onClick={() => setDevice("mobile")}>{t("هاتف", "Mobile")}</button>
        </div>
        <div className={"sx-serp " + device} dir={dir}>
          <div className="sx-serp-url"><span className="sx-fav">N</span><div><b dir="ltr">{host || "nds-tech"}</b><small dir="ltr">{host ? "https://" + host : ""}{path}</small></div></div>
          <div className="sx-serp-title">{cut(shownTitle, device === "mobile" ? 55 : 60)}</div>
          <div className="sx-serp-desc">{shownDesc ? cut(shownDesc, device === "mobile" ? 120 : 160) : <span className="sx-muted">{t("لا يوجد وصف: سيختار جوجل مقتطفًا من الصفحة.", "No description: Google will pick a snippet from the page.")}</span>}</div>
        </div>
        <p className="sx-hint">{t("جرّب الصياغة هنا؛ المعاينة تجريبية ولا تُحفظ. انسخ النص ثم عدّله في شاشة الصفحات أو المحتوى.", "Try wording here; the preview is experimental and is not saved. Copy the text and apply it in the Pages or Content screen.")}</p>
        <div className="sx-fields">
          <label className="sx-field">{t("عنوان SEO", "SEO title")}<input className="sx-input" dir={dir} value={draft.title} onChange={(e) => update("title", e.target.value)} placeholder={base?.title ?? ""} />
            <span className="sx-fmeta"><span className={"sx-meter " + titleLevel(tl)}><i style={{ width: Math.min(100, (tl / 60) * 100) + "%" }} /></span><b>{tl}/60</b><button type="button" className="sx-link" onClick={() => void copy("t", draft.title)}>{copied === "t" ? t("تم النسخ", "Copied") : t("نسخ", "Copy")}</button></span></label>
          <label className="sx-field">{t("وصف SEO", "SEO description")}<textarea className="sx-input sx-ta" dir={dir} rows={3} value={draft.desc} onChange={(e) => update("desc", e.target.value)} placeholder={base?.summary ?? ""} />
            <span className="sx-fmeta"><span className={"sx-meter " + descLevel(dl)}><i style={{ width: Math.min(100, (dl / 160) * 100) + "%" }} /></span><b>{dl}/160</b><button type="button" className="sx-link" onClick={() => void copy("d", draft.desc)}>{copied === "d" ? t("تم النسخ", "Copied") : t("نسخ", "Copy")}</button></span></label>
        </div>
        <ul className="sx-tips">{tips.map(([level, text]) => <li key={text} className={level}><i>{level === "good" ? "✓" : "!"}</i>{text}</li>)}</ul>
      </div>
    </div>
  </div>;
}
