"use client";

import type { CSSProperties, FormEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getAdminLocale } from "./admin-tr";
import SeoAudit, { LOCALES, fieldLevels, itemTitle, levelOfScore, scoreItem, type SeoItem } from "./seo-audit";
import SeoEditor, { SeoIssues, type SeoPatch } from "./seo-editor";
import "./admin-seo.css";

type Redirect = { id: number; source_path: string; destination: string; status_code: number; is_active: boolean; created_at: string };
type Notice = { kind: "ok" | "bad"; text: string };
type Trace = { path: string[]; codes: number[]; loop: boolean; external: boolean };
type RuleLike = { source_path: string; destination: string; status_code: number; is_active: boolean };
type RuleFilter = "all" | "active" | "inactive" | "301" | "302" | "issues";

const ICON = {
  link: "M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1",
  doc: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  field: "M4 6h16M4 12h10M4 18h7M17 15l4 4M21 15l-4 4",
  warn: "M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  globe: "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"
};
const DEST_RE = /^(?:\/(?!\/)[A-Za-z0-9_\/.\-]*(?:#[A-Za-z0-9_\-]*)?|https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:\/[A-Za-z0-9_\/.\-]*(?:#[A-Za-z0-9_\-]*)?)?)$/;

function Glyph({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}

const norm = (value: string): string => {
  const base = value.split("#")[0].split("?")[0].trim();
  return base.length > 1 ? (base.replace(/\/+$/, "") || "/") : base;
};

function trace(start: string, rules: RuleLike[]): Trace {
  const map = new Map<string, RuleLike>();
  for (const rule of rules) if (rule.is_active) map.set(norm(rule.source_path), rule);
  let current = norm(start);
  const visited = new Set<string>([current]);
  const path = [current];
  const codes: number[] = [];
  let loop = false;
  let external = false;
  for (let i = 0; i < 10; i += 1) {
    const rule = map.get(current);
    if (!rule) break;
    codes.push(rule.status_code);
    if (!rule.destination.startsWith("/")) { path.push(rule.destination); external = true; break; }
    const next = norm(rule.destination);
    path.push(next);
    if (visited.has(next)) { loop = true; break; }
    visited.add(next);
    current = next;
  }
  return { path, codes, loop, external };
}

async function getJson(url: string): Promise<{ ok: boolean; body: { data?: unknown; message?: string } | null } | null> {
  try {
    const response = await fetch(url, { cache: "no-store" });
    return { ok: response.ok, body: await response.json().catch(() => null) };
  } catch {
    return null;
  }
}

export default function RedirectsModule({ permissions }: { permissions: string[] }) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const lang = en ? "en-GB" : "ar-EG";
  const canManage = permissions.includes("seo.manage");

  const [items, setItems] = useState<Redirect[]>([]);
  const [seo, setSeo] = useState<SeoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [seoError, setSeoError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState("");
  const [mounted, setMounted] = useState(false);
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [statusCode, setStatusCode] = useState<"301" | "302">("301");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RuleFilter>("all");
  const [limit, setLimit] = useState(10);
  const [testPath, setTestPath] = useState("");
  const [preview, setPreview] = useState<SeoItem | null>(null);
  const [copied, setCopied] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setSeoError("");
    const [rules, overview] = await Promise.all([getJson("/api/admin/redirects?per_page=100"), getJson("/api/admin/seo")]);
    if (rules && rules.ok && Array.isArray(rules.body?.data)) setItems(rules.body.data as Redirect[]);
    else setLoadError(rules?.body?.message ?? t("تعذر تحميل التحويلات.", "Could not load redirects."));
    if (overview && overview.ok && Array.isArray(overview.body?.data)) setSeo(overview.body.data as SeoItem[]);
    else setSeoError(overview?.body?.message ?? t("تعذر تحميل بيانات SEO.", "Could not load SEO data."));
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void load();
    const id = window.setTimeout(() => setMounted(true), 120);
    return () => window.clearTimeout(id);
  }, [load]);

  const metrics = useMemo(() => {
    const total = seo.length;
    let missingTitle = 0; let missingDesc = 0; let longTitle = 0; let longDesc = 0; let noTranslation = 0; let scoreSum = 0;
    const filled: Record<string, { title: number; desc: number }> = { ar: { title: 0, desc: 0 }, en: { title: 0, desc: 0 } };
    for (const item of seo) {
      scoreSum += scoreItem(item);
      for (const locale of LOCALES) {
        const f = fieldLevels(item, locale);
        if (!f) { noTranslation += 1; continue; }
        if (f.titleLen === 0) missingTitle += 1; else { filled[locale].title += 1; if (f.titleLen > 60) longTitle += 1; }
        if (f.descLen === 0) missingDesc += 1; else { filled[locale].desc += 1; if (f.descLen > 160) longDesc += 1; }
      }
    }
    const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
    const market = (code: string) => {
      const list = seo.filter((item) => (item.markets ?? []).includes(code));
      return { count: list.length, score: list.length ? Math.round(list.reduce((sum, item) => sum + scoreItem(item), 0) / list.length) : 0 };
    };
    return {
      total, missingTitle, missingDesc, longTitle, longDesc, noTranslation,
      score: total ? Math.round(scoreSum / total) : 0,
      needWork: seo.filter((item) => scoreItem(item) < 100).length,
      bars: [
        { label: t("العربية · العنوان", "Arabic · Title"), value: pct(filled.ar.title) },
        { label: t("العربية · الوصف", "Arabic · Description"), value: pct(filled.ar.desc) },
        { label: t("الإنجليزية · العنوان", "English · Title"), value: pct(filled.en.title) },
        { label: t("الإنجليزية · الوصف", "English · Description"), value: pct(filled.en.desc) }
      ],
      markets: [{ code: "sa", label: t("السعودية", "Saudi Arabia"), ...market("sa") }, { code: "eg", label: t("مصر", "Egypt"), ...market("eg") }]
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seo, en]);

  const flagged = useMemo(() => items.map((rule) => {
    const result = rule.is_active ? trace(rule.source_path, items) : null;
    return { rule, loop: Boolean(result?.loop), chain: Boolean(result && !result.loop && result.codes.length > 1), external: !rule.destination.startsWith("/") };
  }), [items]);

  const stats = useMemo(() => {
    const active = items.filter((rule) => rule.is_active);
    return {
      active: active.length,
      inactive: items.length - active.length,
      c301: active.filter((rule) => rule.status_code === 301).length,
      c302: active.filter((rule) => rule.status_code === 302).length,
      loops: flagged.filter((row) => row.loop).length,
      chains: flagged.filter((row) => row.chain).length
    };
  }, [items, flagged]);

  const checks = [
    { ok: metrics.total > 0 && metrics.missingTitle === 0, label: t("كل الصفحات لها عنوان SEO", "Every page has an SEO title"), n: metrics.missingTitle },
    { ok: metrics.total > 0 && metrics.missingDesc === 0, label: t("كل الصفحات لها وصف SEO", "Every page has an SEO description"), n: metrics.missingDesc },
    { ok: metrics.total > 0 && metrics.longTitle === 0, label: t("العناوين لا تتجاوز 60 حرفًا", "Titles stay within 60 characters"), n: metrics.longTitle },
    { ok: metrics.total > 0 && metrics.longDesc === 0, label: t("الأوصاف لا تتجاوز 160 حرفًا", "Descriptions stay within 160 characters"), n: metrics.longDesc },
    { ok: metrics.total > 0 && metrics.noTranslation === 0, label: t("كل المحتوى متوفر باللغتين", "All content exists in both languages"), n: metrics.noTranslation },
    { ok: stats.loops === 0, label: t("لا توجد حلقات تحويل", "No redirect loops"), n: stats.loops },
    { ok: stats.chains === 0, label: t("لا توجد سلاسل تحويل", "No redirect chains"), n: stats.chains }
  ];

  const form = useMemo(() => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const src = source.trim();
    const dst = destination.trim();
    if (src) {
      if (!src.startsWith("/") || src.startsWith("//")) errors.push(t("المسار القديم يجب أن يبدأ بـ / واحدة.", "The old path must start with a single /."));
      else if (/\s/.test(src) || src.includes("..")) errors.push(t("المسار القديم يحتوي على مسافات أو ..", "The old path contains spaces or .."));
      else if (items.some((rule) => norm(rule.source_path) === norm(src))) errors.push(t("توجد قاعدة بالفعل لهذا المسار.", "A rule already exists for this path."));
    }
    if (dst) {
      if (!DEST_RE.test(dst) || dst.includes("..")) errors.push(t("الوجهة غير صالحة: مسار داخلي أو رابط HTTPS فقط.", "Invalid destination: an internal path or an HTTPS URL only."));
      else if (src && dst.startsWith("/") && norm(dst) === norm(src)) errors.push(t("لا يمكن تحويل المسار إلى نفسه.", "A path cannot redirect to itself."));
    }
    if (src && dst && errors.length === 0) {
      const result = trace(src, [...items, { source_path: src, destination: dst, status_code: Number(statusCode), is_active: true }]);
      if (result.loop) errors.push(t("هذه القاعدة ستنشئ حلقة تحويل لا تنتهي.", "This rule would create an endless redirect loop."));
      else if (result.codes.length > 1) warnings.push(t("ستكوّن سلسلة تحويل تنتهي عند: ", "This creates a redirect chain ending at: ") + result.path[result.path.length - 1]);
      if (statusCode === "302") warnings.push(t("التحويل المؤقت 302 لا ينقل قوة الروابط؛ استخدم 301 للنقل الدائم.", "A temporary 302 does not pass link equity; use 301 for permanent moves."));
    }
    return { errors, warnings, valid: Boolean(src && dst && errors.length === 0) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, destination, statusCode, items, en]);

  const test = useMemo(() => (testPath.trim() ? trace(testPath, items) : null), [testPath, items]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return flagged
      .filter((row) => filter === "all" || (filter === "active" && row.rule.is_active) || (filter === "inactive" && !row.rule.is_active) || (filter === "301" && row.rule.status_code === 301) || (filter === "302" && row.rule.status_code === 302) || (filter === "issues" && (row.chain || row.loop)))
      .filter((row) => !needle || (row.rule.source_path + " " + row.rule.destination).toLowerCase().includes(needle));
  }, [flagged, filter, query]);

  const priorities = useMemo(() => seo.map((item) => ({ item, score: scoreItem(item) })).filter((row) => row.score < 100).sort((a, b) => a.score - b.score).slice(0, 5), [seo]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.valid) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ source_path: source.trim(), destination: destination.trim(), status_code: Number(statusCode), is_active: true })
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const details = payload?.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload?.message;
        throw new Error(details ?? t("تعذر إنشاء التحويل.", "Could not create the redirect."));
      }
      setSource(""); setDestination(""); setStatusCode("301");
      setNotice({ kind: "ok", text: t("تم حفظ قاعدة التحويل. ستُطبّق عند الطلب التالي.", "Redirect saved. It applies on the next request.") });
      await load();
    } catch (cause) {
      setNotice({ kind: "bad", text: cause instanceof Error ? cause.message : t("تعذر إنشاء التحويل.", "Could not create the redirect.") });
    } finally {
      setSaving(false);
    }
  }

  async function mutate(rule: Redirect, method: "PATCH" | "DELETE", key: string, okText: string, failText: string) {
    setNotice(null);
    setBusy(key + rule.id);
    try {
      const response = await fetch("/api/admin/redirects/" + rule.id, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        ...(method === "PATCH" ? { body: JSON.stringify({ is_active: !rule.is_active }) } : {})
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) { setNotice({ kind: "bad", text: payload?.message ?? failText }); return; }
      setNotice({ kind: "ok", text: okText });
      await load();
    } catch {
      setNotice({ kind: "bad", text: t("تعذر الاتصال بالخدمة.", "Could not reach the service.") });
    } finally {
      setBusy("");
    }
  }

  function remove(rule: Redirect) {
    if (!window.confirm(t("حذف قاعدة التحويل نهائيًا؟", "Delete this redirect rule permanently?"))) return;
    void mutate(rule, "DELETE", "d", t("تم حذف قاعدة التحويل.", "Redirect deleted."), t("تعذر حذف التحويل.", "Could not delete the redirect."));
  }

  async function copy(key: string, value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(key); window.setTimeout(() => setCopied(""), 1500); } catch { setCopied(""); }
  }

  function dateText(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function applySaved(key: string, patch: SeoPatch) {
    setSeo((current) => current.map((item) => {
      if (item.key !== key) return item;
      const next = { ...item.translations };
      for (const [locale, values] of Object.entries(patch)) {
        if (next[locale]) next[locale] = { ...next[locale], seo_title: values.seo_title, seo_description: values.seo_description };
      }
      return { ...item, translations: next };
    }));
  }
  const previewItem = preview ? (seo.find((item) => item.key === preview.key) ?? preview) : null;

  const tone = levelOfScore(metrics.score);
  const ringColor = tone === "good" ? "#2bb3a9" : tone === "warn" ? "#d4af37" : "#e5646a";
  const segs = [
    { n: stats.c301, color: "#164e8f", label: t("دائم 301", "Permanent 301") },
    { n: stats.c302, color: "#d4af37", label: t("مؤقت 302", "Temporary 302") },
    { n: stats.inactive, color: "#c3ccd8", label: t("معطّل", "Disabled") }
  ];
  const segTotal = segs.reduce((sum, seg) => sum + seg.n, 0);
  let offset = 0;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const filters: Array<[RuleFilter, string]> = [["all", t("الكل", "All")], ["active", t("نشطة", "Active")], ["inactive", t("معطّلة", "Disabled")], ["301", "301"], ["302", "302"], ["issues", t("بها مشاكل", "Issues")]];

  return <section className="sx">
    <div className="sx-kpis">
      <div className="sx-kpi"><span className="sx-kpi-ic"><Glyph d={ICON.link} /></span><div><strong>{stats.active}</strong><span>{t("قواعد تحويل نشطة", "Active redirect rules")}</span><small>{t("من إجمالي ", "of ") + items.length}</small></div></div>
      <div className={"sx-kpi" + (metrics.needWork > 0 ? " gold" : " ok")}><span className="sx-kpi-ic"><Glyph d={ICON.doc} /></span><div><strong>{metrics.needWork}</strong><span>{t("عناصر تحتاج تحسين", "Items needing work")}</span><small>{t("من أصل ", "out of ") + metrics.total}</small></div></div>
      <div className={"sx-kpi" + (metrics.missingTitle + metrics.missingDesc > 0 ? " bad" : " ok")}><span className="sx-kpi-ic"><Glyph d={ICON.field} /></span><div><strong>{metrics.missingTitle + metrics.missingDesc}</strong><span>{t("حقول SEO ناقصة", "Missing SEO fields")}</span><small>{metrics.missingTitle + " " + t("عنوان", "titles") + " · " + metrics.missingDesc + " " + t("وصف", "descriptions")}</small></div></div>
      <div className={"sx-kpi" + (stats.loops + stats.chains > 0 ? " bad" : " ok")}><span className="sx-kpi-ic"><Glyph d={ICON.warn} /></span><div><strong>{stats.loops + stats.chains}</strong><span>{t("مشاكل التحويلات", "Redirect issues")}</span><small>{stats.loops + " " + t("حلقة", "loops") + " · " + stats.chains + " " + t("سلسلة", "chains")}</small></div></div>
    </div>

    {notice && <div className={"sx-notice " + notice.kind} role="status">{notice.text}</div>}

    <div className="sx-row">
      <div className="sx-card sx-score">
        <div className="sx-orb" aria-hidden="true" />
        <h3>{t("مؤشر صحة SEO", "SEO health")}</h3>
        <div className="sx-ring" style={{ color: ringColor }}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="bg" cx="50" cy="50" r="44" /><circle className="fg" cx="50" cy="50" r="44" stroke={ringColor} strokeDasharray={(mounted ? metrics.score * 2.7646 : 0) + " 276.46"} /></svg>
          <b>{metrics.score}%</b>
        </div>
        <ul className="sx-checks">{checks.map((check) => <li key={check.label} className={check.ok ? "ok" : ""}><i>{check.ok ? "✓" : "!"}</i><span>{check.label}</span>{!check.ok && check.n > 0 ? <em>{check.n}</em> : null}</li>)}</ul>
      </div>

      <div className="sx-card sx-charts">
        <div className="sx-head"><div><h3>{t("اكتمال حقول SEO", "SEO field completeness")}</h3><p>{t("نسبة العناصر التي تملك عنوانًا ووصفًا لكل لغة.", "Share of items that have a title and description per language.")}</p></div><span className="sx-live"><i />{t("بيانات حية", "Live data")}</span></div>
        <div className="sx-bars">{metrics.bars.map((bar) => <div key={bar.label} className="sx-bar"><div><span>{bar.label}</span><b>{bar.value}%</b></div><span className={"sx-track " + levelOfScore(bar.value)}><i style={{ width: (mounted ? bar.value : 0) + "%" }} /></span></div>)}</div>
        <div className="sx-sub">{t("متوسط التقييم حسب السوق", "Average score by market")}</div>
        <div className="sx-bars">{metrics.markets.map((market) => <div key={market.code} className="sx-bar"><div><span>{market.label}<small>{market.count + " " + t("عنصر", "items")}</small></span><b>{market.score}%</b></div><span className={"sx-track " + levelOfScore(market.score)}><i style={{ width: (mounted ? market.score : 0) + "%" }} /></span></div>)}</div>
      </div>
    </div>

    <div className="sx-grid3">
      <div className="sx-card">
        <div className="sx-head"><h3>{t("توزيع التحويلات", "Redirect mix")}</h3></div>
        <div className="sx-donut">
          <div className="sx-dwrap">
            <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9155" fill="none" stroke="#e8eef5" strokeWidth="4" />
              {segTotal > 0 && segs.map((seg) => {
                const pct = (seg.n / segTotal) * 100;
                const node = <circle key={seg.label} cx="18" cy="18" r="15.9155" fill="none" stroke={seg.color} strokeWidth="4" strokeDasharray={(mounted ? pct : 0) + " " + (100 - (mounted ? pct : 0))} strokeDashoffset={25 - offset} />;
                offset += pct;
                return node;
              })}
            </svg>
            <b>{items.length}</b>
          </div>
          <ul className="sx-legend">{segs.map((seg) => <li key={seg.label}><i style={{ background: seg.color }} /><span>{seg.label}</span><b>{seg.n}</b></li>)}</ul>
        </div>
      </div>

      <div className="sx-card">
        <div className="sx-head"><h3>{t("أولويات التحسين", "Improvement priorities")}</h3></div>
        {priorities.length === 0 ? <p className="sx-empty sm">{metrics.total === 0 ? t("لا توجد بيانات بعد.", "No data yet.") : t("كل العناصر مكتملة. عمل ممتاز!", "Everything is complete. Great work!")}</p> : <ul className="sx-prio">{priorities.map(({ item, score }) => <li key={item.key}><button type="button" onClick={() => setPreview(item)}>
          <span className={"sx-sring sm " + levelOfScore(score)} style={{ "--p": score } as CSSProperties}><em>{score}</em></span>
          <span className="sx-ptxt"><strong>{itemTitle(item, en)}</strong><small dir="ltr">/{item.slug.replace(/^\/+/, "")}</small></span>
          <span className="sx-go">{t("تحرير", "Edit")}</span></button></li>)}</ul>}
      </div>

      <div className="sx-card">
        <div className="sx-head"><h3>{t("ملفات الفهرسة", "Indexing files")}</h3></div>
        <p className="sx-sub2">{t("الملفان اللذان تقرؤهما محركات البحث لاكتشاف صفحات الموقع.", "The two files search engines read to discover your pages.")}</p>
        <div className="sx-files">{["/sitemap.xml", "/robots.txt"].map((file) => <div key={file} className="sx-file">
          <span className="sx-fic"><Glyph d={ICON.globe} /></span><code dir="ltr">{file}</code>
          <a className="sx-mini" href={file} target="_blank" rel="noopener noreferrer">{t("فتح", "Open")}</a>
          <button type="button" className="sx-mini" onClick={() => void copy(file, origin + file)}>{copied === file ? t("تم", "Done") : t("نسخ الرابط", "Copy URL")}</button>
        </div>)}</div>
      </div>
    </div>

    <SeoIssues items={seo} canManage={canManage} onOpen={setPreview} onApplied={applySaved} />

    <SeoAudit items={seo} loading={loading} error={seoError} onRetry={() => void load()} onPreview={setPreview} />

    <div className="sx-row2">
      {canManage && <form className="sx-card sx-form" onSubmit={create}>
        <div className="sx-head"><div><h3>{t("إضافة تحويل جديد", "Add a redirect")}</h3><p>{t("مسار داخلي للمصدر، ووجهة داخلية أو رابط HTTPS.", "An internal source path and an internal or HTTPS destination.")}</p></div><span className="sx-tag">NEW REDIRECT</span></div>
        <div className="sx-fields2">
          <label className="sx-field">{t("المسار القديم", "Old path")}<input className="sx-input" dir="ltr" value={source} onChange={(e) => setSource(e.target.value)} placeholder="/old-page" required maxLength={2048} /></label>
          <label className="sx-field">{t("الوجهة الجديدة", "New destination")}<input className="sx-input" dir="ltr" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="/new-page" required maxLength={2048} /></label>
        </div>
        <div className="sx-codes">{(["301", "302"] as const).map((code) => <button key={code} type="button" aria-pressed={statusCode === code} className={"sx-code" + (statusCode === code ? " on" : "")} onClick={() => setStatusCode(code)}><b>{code}</b><span>{code === "301" ? t("دائم · ينقل قوة الروابط", "Permanent · passes link equity") : t("مؤقت · للتجارب والصيانة", "Temporary · tests and maintenance")}</span></button>)}</div>
        {(form.errors.length > 0 || form.warnings.length > 0) && <ul className="sx-msgs">{form.errors.map((m) => <li key={m} className="bad"><i>!</i>{m}</li>)}{form.warnings.map((m) => <li key={m} className="warn"><i>i</i>{m}</li>)}</ul>}
        {form.valid && form.errors.length === 0 && <p className="sx-okline"><i>✓</i>{t("القاعدة صالحة وجاهزة للحفظ.", "The rule is valid and ready to save.")}</p>}
        <div className="sx-actions"><button className="sx-btn" disabled={saving || !form.valid}>{saving ? t("جارٍ الحفظ...", "Saving...") : t("حفظ قاعدة التحويل", "Save redirect")}</button></div>
      </form>}

      <div className="sx-card sx-tester">
        <div className="sx-head"><div><h3>{t("اختبار مسار", "Path tester")}</h3><p>{t("اكتب أي مسار لترى أين سيصل الزائر.", "Type any path to see where a visitor would land.")}</p></div></div>
        <label className="sx-field">{t("المسار", "Path")}<input className="sx-input" dir="ltr" value={testPath} onChange={(e) => setTestPath(e.target.value)} placeholder="/old-page" /></label>
        {!test ? <p className="sx-hint">{t("ستظهر هنا سلسلة التحويل خطوة بخطوة.", "The redirect chain appears here step by step.")}</p>
          : test.codes.length === 0 ? <p className="sx-okline neutral"><i>•</i>{t("لا توجد قاعدة نشطة تطابق هذا المسار؛ سيُعرض كما هو.", "No active rule matches this path; it is served as is.")}</p>
          : <ol className="sx-trace">{test.path.map((step, index) => <li key={step + index}><span className="sx-step" dir="ltr">{step}</span>{index < test.codes.length ? <span className={"sx-hop c" + test.codes[index]}>{test.codes[index]}</span> : null}</li>)}
            {test.loop && <li className="sx-tr-bad">{t("حلقة تحويل: لن تنتهي هذه الرحلة.", "Redirect loop: this journey never ends.")}</li>}
            {!test.loop && test.codes.length > 1 && <li className="sx-tr-warn">{t("سلسلة من " + test.codes.length + " تحويلات؛ الأفضل تحويل مباشر واحد.", test.codes.length + " hops in a row; one direct redirect is better.")}</li>}</ol>}
      </div>
    </div>

    <div className="sx-card sx-rules">
      <div className="sx-head">
        <div><h3>{t("قواعد التحويل", "Redirect rules")}<em className="sx-count">{items.length}</em></h3><p>{t("تُنفّذ قبل عرض الصفحة العامة.", "Applied before the public page renders.")}</p></div>
        <label className="sx-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(10); }} placeholder={t("بحث في المسارات...", "Search paths...")} /></label>
      </div>
      <div className="sx-tabs" role="tablist">{filters.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={filter === key} className={"sx-tab" + (filter === key ? " on" : "")} onClick={() => { setFilter(key); setLimit(10); }}>{label}</button>)}</div>
      {loading ? <div className="sx-skels"><i className="sx-skel" /><i className="sx-skel" /></div>
        : loadError ? <div className="sx-empty"><p>{loadError}</p><button type="button" className="sx-mini" onClick={() => void load()}>{t("إعادة المحاولة", "Retry")}</button></div>
        : shown.length === 0 ? <div className="sx-empty"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 32h30M34 22l10 10-10 10M44 14h8v36h-8" /></svg><p>{items.length === 0 ? t("لا توجد قواعد تحويل بعد. أضف أول قاعدة من النموذج أعلاه.", "No redirect rules yet. Add the first one from the form above.") : t("لا توجد نتائج مطابقة.", "No matching results.")}</p></div>
        : <div className="sx-wrap"><table className="sx-table sx-t-rules">
          <thead><tr><th>{t("المسار القديم", "Old path")}</th><th>{t("الوجهة", "Destination")}</th><th>{t("النوع", "Type")}</th><th>{t("الحالة", "Status")}</th><th>{t("ملاحظات", "Notes")}</th><th>{t("الإنشاء", "Created")}</th>{canManage && <th>{t("إجراء", "Action")}</th>}</tr></thead>
          <tbody>{shown.slice(0, limit).map(({ rule, loop, chain, external }) => <tr key={rule.id} className={rule.is_active ? undefined : "off"}>
            <td><span className="sx-path" dir="ltr">{rule.source_path}</span></td>
            <td data-label={t("الوجهة", "Destination")}><span className="sx-path dest" dir="ltr">{rule.destination}</span></td>
            <td data-label={t("النوع", "Type")}><span className={"sx-hop c" + rule.status_code}>{rule.status_code}</span></td>
            <td data-label={t("الحالة", "Status")}>{canManage ? <input type="checkbox" className="sx-switch" checked={rule.is_active} disabled={busy === "t" + rule.id} aria-label={t("تفعيل القاعدة", "Toggle rule")} onChange={() => void mutate(rule, "PATCH", "t", rule.is_active ? t("تم تعطيل القاعدة.", "Rule disabled.") : t("تم تفعيل القاعدة.", "Rule enabled."), t("تعذر تحديث حالة التحويل.", "Could not update the redirect."))} /> : <span className={"sx-badge " + (rule.is_active ? "ok" : "mute")}>{rule.is_active ? t("نشط", "Active") : t("معطّل", "Disabled")}</span>}</td>
            <td data-label={t("ملاحظات", "Notes")}><div className="sx-stack">{loop && <span className="sx-badge bad">{t("حلقة", "Loop")}</span>}{chain && <span className="sx-badge warn">{t("سلسلة", "Chain")}</span>}{external && <span className="sx-badge info">{t("خارجي", "External")}</span>}{!loop && !chain && !external && <span className="sx-muted">—</span>}</div></td>
            <td data-label={t("الإنشاء", "Created")}>{dateText(rule.created_at)}</td>
            {canManage && <td data-label={t("إجراء", "Action")}><button type="button" className="sx-mini danger" disabled={busy === "d" + rule.id} onClick={() => remove(rule)}>{t("حذف", "Delete")}</button></td>}
          </tr>)}</tbody>
        </table></div>}
      {shown.length > 10 && <button type="button" className="sx-more" onClick={() => setLimit((value) => (value >= shown.length ? 10 : value + 10))}>{limit >= shown.length ? t("عرض أقل", "Show less") : t("عرض المزيد ...", "Show more ...") + " (" + (shown.length - limit) + ")"}</button>}
    </div>

    {previewItem && <SeoEditor key={previewItem.key} item={previewItem} canManage={canManage} onClose={() => setPreview(null)} onSaved={applySaved} />}
  </section>;
}
