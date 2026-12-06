"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { getAdminLocale } from "./admin-tr";
import { LOCALES, descLevel, itemTitle, levelOfScore, scoreItem, titleLevel, type Level, type SeoItem, type SeoTranslation } from "./seo-audit";

export type SeoPatch = Record<string, { seo_title: string | null; seo_description: string | null }>;

const COLLECTION: Record<string, string> = { service: "services", industry: "industries", project: "projects", article: "articles" };
const STATUS: Record<string, [string, string]> = { draft: ["مسودة", "Draft"], in_review: ["قيد المراجعة", "In review"], approved: ["معتمد", "Approved"], scheduled: ["مجدول", "Scheduled"], published: ["منشور", "Published"], archived: ["مؤرشف", "Archived"] };
const KIND: Record<string, [string, string]> = { landing: ["صفحة رئيسية", "Landing"], page: ["صفحة", "Page"], service: ["خدمة", "Service"], industry: ["قطاع", "Industry"], project: ["مشروع", "Project"], article: ["مقال", "Article"] };
const len = (value: string | null | undefined) => (value ?? "").trim().length;

export function siteBase(): string {
  const env = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
  if (env) return env;
  return typeof window !== "undefined" ? window.location.origin : "";
}

/** The site has no market in its URLs: Arabic lives at the root and English under /en. */
export function publicPath(item: SeoItem, locale: string): string {
  const root = locale === "en" ? "/en" : "";
  if (item.source === "page") return item.slug === "home" ? root || "/" : root + "/" + item.slug;
  return root + "/" + (COLLECTION[item.kind] ?? item.kind) + "/" + item.slug;
}

export function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd() + "…";
}

export function suggestSeo(trn: SeoTranslation | undefined): { title: string; desc: string } {
  const title = (trn?.title ?? "").trim();
  const summary = (trn?.summary ?? "").trim();
  const branded = title ? title + " | NDS Technology" : "";
  return { title: !title ? "" : branded.length <= 60 ? branded : clip(title, 60), desc: clip(summary || title, 160) };
}

export async function saveSeo(item: SeoItem, translations: SeoPatch): Promise<{ ok: boolean; message: string }> {
  try {
    const response = await fetch("/api/admin/seo/items/" + item.source + "/" + item.id, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ translations })
    });
    const payload = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string[]> } | null;
    if (!response.ok) {
      const details = payload?.errors ? Object.values(payload.errors).flat().join(" · ") : payload?.message;
      return { ok: false, message: details || "Could not save." };
    }
    return { ok: true, message: "" };
  } catch {
    return { ok: false, message: "Could not reach the service." };
  }
}

function decode(value: string): string {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

function readMeta(html: string): { title: string; desc: string } {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "";
  const tag = /<meta\b[^>]*name=["']description["'][^>]*>/i.exec(html)?.[0] ?? "";
  const desc = /content=["']([^"']*)["']/i.exec(tag)?.[1] ?? "";
  return { title: decode(title), desc: decode(desc) };
}

type Verify = { state: "idle" | "loading" | "done" | "error"; title?: string; desc?: string; okTitle?: boolean; okDesc?: boolean };
type Msg = { kind: "ok" | "bad"; text: string };

export default function SeoEditor({ item, canManage, onClose, onSaved }: {
  item: SeoItem;
  canManage: boolean;
  onClose: () => void;
  onSaved: (key: string, patch: SeoPatch) => void;
}) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const lang = en ? "en-GB" : "ar-EG";
  const first = LOCALES.find((locale) => item.translations[locale]) ?? "ar";
  const [loc, setLoc] = useState<string>(first);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [verify, setVerify] = useState<Verify>({ state: "idle" });
  const [drafts, setDrafts] = useState<Record<string, { title: string; desc: string }>>(() => {
    const start: Record<string, { title: string; desc: string }> = {};
    for (const locale of LOCALES) {
      const trn = item.translations[locale];
      start[locale] = { title: trn?.seo_title ?? "", desc: trn?.seo_description ?? "" };
    }
    return start;
  });

  const changed = LOCALES.filter((locale) => {
    const trn = item.translations[locale];
    if (!trn) return false;
    const d = drafts[locale];
    return (d?.title ?? "").trim() !== (trn.seo_title ?? "").trim() || (d?.desc ?? "").trim() !== (trn.seo_description ?? "").trim();
  });
  const dirty = changed.length > 0;

  function requestClose() {
    if (dirty && !window.confirm(t("توجد تعديلات غير محفوظة. إغلاق بدون حفظ؟", "You have unsaved changes. Close without saving?"))) return;
    onClose();
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") requestClose(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  const base: SeoTranslation | undefined = item.translations[loc];
  const draft = drafts[loc] ?? { title: "", desc: "" };
  const tl = len(draft.title);
  const dl = len(draft.desc);
  const shownTitle = draft.title.trim() || base?.title || item.slug;
  const shownDesc = draft.desc.trim() || base?.summary || "";
  const dir = loc === "ar" ? "rtl" : "ltr";
  const origin = siteBase();
  const host = origin.replace(/^https?:\/\//, "");
  const path = publicPath(item, loc);
  const score = scoreItem(item);
  const published = item.status === "published";
  const statusText = (STATUS[item.status] ?? [item.status, item.status])[en ? 1 : 0];
  const kindText = (KIND[item.kind] ?? [item.kind, item.kind])[en ? 1 : 0];

  function update(key: "title" | "desc", value: string) {
    setDrafts((current) => ({ ...current, [loc]: { ...(current[loc] ?? { title: "", desc: "" }), [key]: value } }));
  }

  function suggest(which: "title" | "desc" | "both") {
    const s = suggestSeo(base);
    setDrafts((current) => {
      const now = current[loc] ?? { title: "", desc: "" };
      return { ...current, [loc]: { title: which === "desc" ? now.title : s.title, desc: which === "title" ? now.desc : s.desc } };
    });
  }

  function reset() {
    const trn = item.translations[loc];
    setDrafts((current) => ({ ...current, [loc]: { title: trn?.seo_title ?? "", desc: trn?.seo_description ?? "" } }));
  }

  async function check() {
    setVerify({ state: "loading" });
    try {
      const response = await fetch(origin + path, { cache: "no-store" });
      if (!response.ok) { setVerify({ state: "error" }); return; }
      const meta = readMeta(await response.text());
      const expectTitle = draft.title.trim() || base?.title || "";
      const expectDesc = draft.desc.trim() || base?.summary || "";
      setVerify({
        state: "done",
        title: meta.title,
        desc: meta.desc,
        okTitle: expectTitle !== "" && meta.title.includes(expectTitle),
        okDesc: expectDesc === "" || meta.desc.includes(expectDesc)
      });
    } catch {
      setVerify({ state: "error" });
    }
  }

  async function save() {
    if (!canManage || !dirty) return;
    const patch: SeoPatch = {};
    for (const locale of changed) patch[locale] = { seo_title: drafts[locale].title.trim() || null, seo_description: drafts[locale].desc.trim() || null };
    setSaving(true);
    setMsg(null);
    const result = await saveSeo(item, patch);
    setSaving(false);
    if (!result.ok) { setMsg({ kind: "bad", text: result.message }); return; }
    onSaved(item.key, patch);
    setMsg({ kind: "ok", text: published ? t("تم الحفظ وتطبيقه على الموقع الآن.", "Saved and applied to the live site.") : t("تم الحفظ. لن يظهر للزوار قبل نشر العنصر.", "Saved. Visitors will not see it until the item is published.") });
    if (published) window.setTimeout(() => void check(), 1200);
  }

  const tips: Array<[Level, string]> = [];
  if (tl === 0) tips.push(["bad", t("لا يوجد عنوان SEO: يعرض جوجل عنوان الصفحة العادي. المثالي 30 إلى 60 حرفًا.", "No SEO title: Google falls back to the page title. Ideal is 30–60 characters.")]);
  else if (tl > 60) tips.push(["warn", t("العنوان أطول من 60 حرفًا وقد يُقتطع.", "The title is over 60 characters and may be truncated.")]);
  else if (tl < 30) tips.push(["warn", t("العنوان قصير؛ أضف كلمات مفتاحية أو اسم العلامة.", "The title is short; add keywords or the brand name.")]);
  else tips.push(["good", t("طول العنوان مثالي.", "The title length is ideal.")]);
  if (dl === 0) tips.push(["bad", t("لا يوجد وصف SEO: اكتب وصفًا من 120 إلى 160 حرفًا يشجع على النقر.", "No SEO description: write 120–160 characters that invite the click.")]);
  else if (dl > 160) tips.push(["warn", t("الوصف أطول من 160 حرفًا وسيُقتطع.", "The description is over 160 characters and will be cut.")]);
  else if (dl < 120) tips.push(["warn", t("الوصف قصير؛ استغل المساحة حتى 160 حرفًا.", "The description is short; use up to 160 characters.")]);
  else tips.push(["good", t("طول الوصف مثالي.", "The description length is ideal.")]);

  const dateText = (value?: string | null) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
  };

  return <div className="sx-ov" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
    <div className="sx-modal wide sx-editor" role="dialog" aria-modal="true" aria-label={t("تحرير SEO", "Edit SEO")}>
      <div className="sx-mhead">
        <div><h3>{itemTitle(item, en)}</h3><small dir="ltr">/{item.slug.replace(/^\/+/, "")}</small></div>
        <button type="button" className="sx-mclose" onClick={requestClose} aria-label={t("إغلاق", "Close")}>×</button>
      </div>
      <div className="sx-mbody">
        <div className="sx-edmeta">
          <span className="sx-badge info">{kindText}</span>
          <span className={"sx-badge " + (published ? "ok" : "mute")}>{statusText}</span>
          {item.markets.map((m) => <span key={m} className="sx-badge mute">{m.toUpperCase()}</span>)}
          <span className={"sx-sring sm " + levelOfScore(score)} style={{ "--p": score } as CSSProperties}><em>{score}</em></span>
          <small className="sx-muted">{t("آخر تحديث: ", "Updated: ") + dateText(item.updated_at)}</small>
        </div>
        {item.has_draft && <div className="sx-alert warn">{t("توجد مسودة مفتوحة لهذا العنصر. سيُطبَّق التعديل عليها أيضًا حتى لا تعيد القيم القديمة عند نشرها.", "This item has an open draft. The change is applied to it too, so publishing it will not bring back the old values.")}</div>}
        {!published && <div className="sx-alert info">{t("هذا العنصر غير منشور: التعديل يُحفظ لكنه لا يظهر للزوار حتى النشر.", "This item is not published: the change is saved but visitors will not see it until it is published.")}</div>}
        {!canManage && <div className="sx-alert info">{t("لديك صلاحية العرض فقط (seo.manage مطلوبة للتعديل).", "View only (seo.manage is required to edit).")}</div>}

        <div className="sx-edgrid">
          <div className="sx-edcol">
            <div className="sx-seg">
              {LOCALES.map((locale) => <button key={locale} type="button" disabled={!item.translations[locale]} className={loc === locale ? "on" : ""} onClick={() => setLoc(locale)}>{locale === "ar" ? t("العربية", "Arabic") : "English"}{changed.includes(locale) ? " •" : ""}</button>)}
              <span className="sx-seg-gap" />
              <button type="button" className={device === "desktop" ? "on" : ""} onClick={() => setDevice("desktop")}>{t("حاسوب", "Desktop")}</button>
              <button type="button" className={device === "mobile" ? "on" : ""} onClick={() => setDevice("mobile")}>{t("هاتف", "Mobile")}</button>
            </div>

            <div className={"sx-serp " + device} dir={dir}>
              <div className="sx-serp-url"><span className="sx-fav">N</span><div><b dir="ltr">{host || "nds-tech"}</b><small dir="ltr">{origin}{path}</small></div></div>
              <div className="sx-serp-title">{clip(shownTitle, device === "mobile" ? 55 : 60)}</div>
              <div className="sx-serp-desc">{shownDesc ? clip(shownDesc, device === "mobile" ? 120 : 160) : <span className="sx-muted">{t("لا يوجد وصف: سيختار جوجل مقتطفًا من الصفحة.", "No description: Google will pick a snippet from the page.")}</span>}</div>
            </div>

            <div className="sx-fields">
              <label className="sx-field">{t("عنوان SEO", "SEO title")}<input className="sx-input" dir={dir} value={draft.title} readOnly={!canManage} onChange={(e) => update("title", e.target.value)} placeholder={base?.title ?? ""} maxLength={180} />
                <span className="sx-fmeta"><span className={"sx-meter " + titleLevel(tl)}><i style={{ width: Math.min(100, (tl / 60) * 100) + "%" }} /></span><b>{tl}/60</b>{canManage && <button type="button" className="sx-link" onClick={() => suggest("title")}>{t("اقتراح", "Suggest")}</button>}</span></label>
              <label className="sx-field">{t("وصف SEO", "SEO description")}<textarea className="sx-input sx-ta" dir={dir} rows={3} value={draft.desc} readOnly={!canManage} onChange={(e) => update("desc", e.target.value)} placeholder={base?.summary ?? ""} maxLength={500} />
                <span className="sx-fmeta"><span className={"sx-meter " + descLevel(dl)}><i style={{ width: Math.min(100, (dl / 160) * 100) + "%" }} /></span><b>{dl}/160</b>{canManage && <button type="button" className="sx-link" onClick={() => suggest("desc")}>{t("اقتراح", "Suggest")}</button>}</span></label>
            </div>
            <ul className="sx-tips">{tips.map(([level, text]) => <li key={text} className={level}><i>{level === "good" ? "✓" : "!"}</i>{text}</li>)}</ul>
          </div>

          <aside className="sx-edcol">
            <div className="sx-panel">
              <h4>{t("محتوى العنصر على الموقع", "Item content on the site")}</h4>
              <div className="sx-kv"><span>{t("العنوان", "Title")}</span><p dir={dir}>{base?.title || "—"}</p></div>
              <div className="sx-kv"><span>{t("الملخص", "Summary")}</span><p dir={dir}>{base?.summary || "—"}</p></div>
              <div className="sx-kv"><span>{t("مقتطف من النص", "Body excerpt")}{base?.words ? " · " + base.words + " " + t("كلمة", "words") : ""}</span>{base?.body_excerpt ? <div className="sx-ex" dir={dir}>{base.body_excerpt}</div> : <p className="sx-muted">{t("لا يوجد نص إضافي.", "No additional text.")}</p>}</div>
            </div>
            <div className="sx-panel">
              <h4>{t("الروابط العامة", "Public URLs")}</h4>
              <ul className="sx-urls">{LOCALES.filter((l) => item.translations[l]).map((l) => {
                const p = publicPath(item, l);
                return <li key={l}><a href={origin + p} target="_blank" rel="noopener noreferrer"><code dir="ltr">{p}</code><span>{l.toUpperCase()}</span></a></li>;
              })}</ul>
              {published && <div className="sx-verify">
                <button type="button" className="sx-mini" disabled={verify.state === "loading"} onClick={() => void check()}>{verify.state === "loading" ? t("جارٍ الفحص...", "Checking...") : t("تحقق من الظهور على الموقع", "Verify on the live site")}</button>
                {verify.state === "error" && <p className="sx-alert warn">{t("تعذر قراءة الصفحة من المتصفح. افتح الرابط وافحص العنوان يدويًا.", "Could not read the page from the browser. Open the link and check manually.")}</p>}
                {verify.state === "done" && <ul className="sx-msgs">
                  <li className={verify.okTitle ? "ok" : "warn"}><i>{verify.okTitle ? "✓" : "!"}</i><span>{t("العنوان في الموقع: ", "Title on the site: ") + (verify.title || "—")}</span></li>
                  <li className={verify.okDesc ? "ok" : "warn"}><i>{verify.okDesc ? "✓" : "!"}</i><span>{t("الوصف في الموقع: ", "Description on the site: ") + (verify.desc || "—")}</span></li>
                </ul>}
              </div>}
            </div>
          </aside>
        </div>
      </div>
      <div className="sx-edfoot">
        <div className="sx-saveline">{msg ? <span className={"sx-badge " + (msg.kind === "ok" ? "ok" : "bad")}>{msg.text}</span> : <small className="sx-muted">{dirty ? t("تعديلات غير محفوظة", "Unsaved changes") : t("لا توجد تعديلات", "No changes")}</small>}</div>
        <div className="sx-btns">
          {canManage && <button type="button" className="sx-mini" onClick={() => suggest("both")}>{t("اقتراح تلقائي للاثنين", "Suggest both")}</button>}
          {canManage && <button type="button" className="sx-mini" disabled={!dirty} onClick={reset}>{t("تراجع", "Reset")}</button>}
          <button type="button" className="sx-mini" onClick={requestClose}>{t("إغلاق", "Close")}</button>
          {canManage && <button type="button" className="sx-btn" disabled={saving || !dirty} onClick={() => void save()}>{saving ? t("جارٍ الحفظ...", "Saving...") : published ? t("حفظ وتطبيق على الموقع الآن", "Save & apply live") : t("حفظ", "Save")}</button>}
        </div>
      </div>
    </div>
  </div>;
}

type IssueType = "missing_title" | "missing_desc" | "long_title" | "short_title" | "long_desc" | "short_desc" | "dup_title" | "dup_desc";
type Issue = { type: IssueType; item: SeoItem; locale: string };
const ISSUE: Record<IssueType, [string, string, "bad" | "warn"]> = {
  missing_title: ["عنوان SEO ناقص", "Missing SEO title", "bad"],
  missing_desc: ["وصف SEO ناقص", "Missing SEO description", "bad"],
  dup_title: ["عنوان مكرر", "Duplicate title", "bad"],
  dup_desc: ["وصف مكرر", "Duplicate description", "bad"],
  long_title: ["العنوان أطول من 60", "Title over 60", "warn"],
  short_title: ["العنوان قصير", "Title is short", "warn"],
  long_desc: ["الوصف أطول من 160", "Description over 160", "warn"],
  short_desc: ["الوصف قصير", "Description is short", "warn"]
};

export function SeoIssues({ items, canManage, onOpen, onApplied }: {
  items: SeoItem[];
  canManage: boolean;
  onOpen: (item: SeoItem) => void;
  onApplied: (key: string, patch: SeoPatch) => void;
}) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const [limit, setLimit] = useState(8);
  const [showList, setShowList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [result, setResult] = useState<Msg | null>(null);

  const issues = useMemo(() => {
    const list: Issue[] = [];
    const titles = new Map<string, Array<{ item: SeoItem; locale: string }>>();
    const descs = new Map<string, Array<{ item: SeoItem; locale: string }>>();
    for (const item of items) {
      for (const locale of LOCALES) {
        const trn = item.translations[locale];
        if (!trn) continue;
        const tt = (trn.seo_title ?? "").trim();
        const dd = (trn.seo_description ?? "").trim();
        if (!tt) list.push({ type: "missing_title", item, locale });
        else {
          if (tt.length > 60) list.push({ type: "long_title", item, locale });
          else if (tt.length < 30) list.push({ type: "short_title", item, locale });
          const key = locale + "|" + tt.toLowerCase();
          titles.set(key, [...(titles.get(key) ?? []), { item, locale }]);
        }
        if (!dd) list.push({ type: "missing_desc", item, locale });
        else {
          if (dd.length > 160) list.push({ type: "long_desc", item, locale });
          else if (dd.length < 120) list.push({ type: "short_desc", item, locale });
          const key = locale + "|" + dd.toLowerCase();
          descs.set(key, [...(descs.get(key) ?? []), { item, locale }]);
        }
      }
    }
    for (const group of titles.values()) if (group.length > 1) for (const g of group) list.push({ type: "dup_title", ...g });
    for (const group of descs.values()) if (group.length > 1) for (const g of group) list.push({ type: "dup_desc", ...g });
    return list.sort((a, b) => (ISSUE[a.type][2] === ISSUE[b.type][2] ? 0 : ISSUE[a.type][2] === "bad" ? -1 : 1));
  }, [items]);

  const fixable = useMemo(() => {
    const out: Array<{ item: SeoItem; patch: SeoPatch }> = [];
    for (const item of items) {
      const patch: SeoPatch = {};
      for (const locale of LOCALES) {
        const trn = item.translations[locale];
        if (!trn || (len(trn.seo_title) > 0 && len(trn.seo_description) > 0)) continue;
        const s = suggestSeo(trn);
        const nextTitle = len(trn.seo_title) === 0 && s.title ? s.title : trn.seo_title ?? null;
        const nextDesc = len(trn.seo_description) === 0 && s.desc ? s.desc : trn.seo_description ?? null;
        if (nextTitle !== (trn.seo_title ?? null) || nextDesc !== (trn.seo_description ?? null)) patch[locale] = { seo_title: nextTitle, seo_description: nextDesc };
      }
      if (Object.keys(patch).length > 0) out.push({ item, patch });
    }
    return out;
  }, [items]);

  const count = (types: IssueType[]) => issues.filter((issue) => types.includes(issue.type)).length;
  const tiles: Array<[string, number, "bad" | "warn"]> = [
    [t("حقول ناقصة", "Missing fields"), count(["missing_title", "missing_desc"]), "bad"],
    [t("تكرار بين الصفحات", "Duplicates"), count(["dup_title", "dup_desc"]), "bad"],
    [t("أطوال تحتاج ضبط", "Length to adjust"), count(["long_title", "short_title", "long_desc", "short_desc"]), "warn"]
  ];

  async function applyAll() {
    if (!canManage || fixable.length === 0) return;
    if (!window.confirm(t("سيتم ملء حقول SEO الناقصة فقط بقيم مقترحة من العنوان والملخص، وتُطبَّق على الموقع فورًا للعناصر المنشورة. متابعة؟", "Only the missing SEO fields will be filled with values suggested from the title and summary, applied live for published items. Continue?"))) return;
    setBusy(true);
    setResult(null);
    let done = 0;
    let failed = 0;
    let last = "";
    for (const [index, entry] of fixable.entries()) {
      setProgress((index + 1) + "/" + fixable.length);
      const saved = await saveSeo(entry.item, entry.patch);
      if (saved.ok) { onApplied(entry.item.key, entry.patch); done += 1; }
      else { failed += 1; last = saved.message; }
    }
    setBusy(false);
    setProgress("");
    setResult(failed === 0
      ? { kind: "ok", text: t("تم تطبيق الاقتراحات على ", "Suggestions applied to ") + done + t(" عنصر.", " items.") }
      : { kind: "bad", text: t("تم ", "Done ") + done + t("، وفشل ", ", failed ") + failed + (last ? " · " + last : "") });
  }

  return <div className="sx-card sx-iss">
    <div className="sx-head">
      <div><h3>{t("تحليل الموقع", "Site analysis")}<em className="sx-count">{issues.length}</em></h3><p>{t("فحص كل عناصر الموقع: النواقص والتكرار والأطوال. اضغط تحرير لتصحيح أي ملاحظة وتطبيقها فورًا.", "Every item is checked for gaps, duplicates and lengths. Press Edit to fix a finding and apply it instantly.")}</p></div>
      {canManage && fixable.length > 0 && <button type="button" className="sx-btn" disabled={busy} onClick={() => void applyAll()}>{busy ? t("جارٍ التطبيق ", "Applying ") + progress : t("تطبيق الاقتراحات التلقائية", "Apply auto suggestions") + " (" + fixable.length + ")"}</button>}
    </div>
    {result && <div className={"sx-notice " + result.kind} role="status">{result.text}</div>}
    <div className="sx-iss-tiles">{tiles.map(([label, n, tone]) => <div key={label} className={"sx-iss-tile " + (n === 0 ? "ok" : tone)}><strong>{n}</strong><span>{label}</span></div>)}</div>
    {items.length === 0 ? <p className="sx-empty sm">{t("لا توجد بيانات للتحليل بعد.", "No data to analyze yet.")}</p>
      : issues.length === 0 ? <p className="sx-empty sm">{t("لا توجد ملاحظات. كل عناصر الموقع سليمة.", "No findings. Every item looks healthy.")}</p>
      : !showList ? <button type="button" className="sx-more" onClick={() => setShowList(true)}>{t("عرض تفاصيل الملاحظات", "Show finding details")} ({issues.length})</button>
      : <ul className="sx-iss-list">{issues.slice(0, limit).map((issue, index) => <li key={issue.item.key + issue.type + issue.locale + index}>
        <span className={"sx-badge " + ISSUE[issue.type][2]}>{ISSUE[issue.type][en ? 1 : 0]}</span>
        <span className="sx-iss-name"><strong>{itemTitle(issue.item, en)}</strong><small dir="ltr">/{issue.item.slug.replace(/^\/+/, "")}</small></span>
        <span className="sx-badge mute">{issue.locale.toUpperCase()}</span>
        <button type="button" className="sx-mini" onClick={() => onOpen(issue.item)}>{t("تحرير", "Edit")}</button>
      </li>)}</ul>}
    {showList && issues.length > 8 && <button type="button" className="sx-more" onClick={() => setLimit((value) => (value >= issues.length ? 8 : value + 8))}>{limit >= issues.length ? t("عرض أقل", "Show less") : t("عرض المزيد ...", "Show more ...") + " (" + (issues.length - limit) + ")"}</button>}
  </div>;
}
