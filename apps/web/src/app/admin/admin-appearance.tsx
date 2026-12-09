"use client";

import "@fontsource-variable/alexandria";
import "@fontsource-variable/manrope";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Icon } from "./admin-icons";
import BrandPanel from "./admin-brand";
import { useAdminLocale } from "./admin-locale";
import {
  DIRECTIONS, FONTS, FONT_KEYS, WEIGHTS, contrastRgb, defaultHero, heroVars, hexRgb, mixRgb, sanitizeAppearance,
  type AppearanceFile, type FontKey, type HeroAppearance, type LocaleKey, type MarketKey, type RGB
} from "@/lib/appearance-shared";

type Tab = "background" | "texts" | "fonts" | "colors";
type Device = "desktop" | "mobile";

const T = {
  ar: {
    title: "مظهر الواجهة", sub: "تحكّم في خلفية الهيرو والنصوص والخطوط والألوان، وشاهد النتيجة لحظيًا قبل النشر.",
    markets: { sa: "السعودية", eg: "مصر" }, tabs: { background: "الخلفية", texts: "النصوص", fonts: "الخطوط", colors: "الألوان" },
    saveBtn: "حفظ ونشر", saving: "جارٍ الحفظ...", saved: "تم الحفظ وتحديث الموقع", saveFail: "تعذر الحفظ", unsaved: "تغييرات غير محفوظة", allSaved: "كل شيء محفوظ",
    reset: "استعادة الافتراضي", copyTo: "نسخ إلى {m}", copiedTo: "تم النسخ إلى {m}", openSite: "فتح الموقع",
    loading: "جارٍ تحميل الإعدادات...", denied: "لا تملك صلاحية عرض إعدادات الموقع.", error: "تعذر تحميل الإعدادات.", readOnly: "عرض فقط — تحتاج صلاحية settings.manage للتعديل.",
    presets: "صور جاهزة", upload: "رفع صورة", dropHere: "اسحب صورة هنا أو اضغط للاختيار", dropHint: "JPG أو PNG أو WebP · حتى 8 ميجا · يُفضّل عرض 2000px فأكثر",
    uploading: "جارٍ الرفع...", badType: "الصيغة غير مدعومة", tooBig: "الحجم أكبر من 8 ميجا", uploaded: "تم رفع الصورة", uploadFail: "تعذر رفع الصورة",
    focal: "نقطة التركيز", focalHint: "اضغط على الصورة لتحديد الجزء الذي يجب أن يظل ظاهرًا عند القص.",
    overlay: "الطبقة فوق الصورة", overlayOpacity: "الكثافة", overlayColor: "اللون", overlayDir: "الاتجاه", dirs: { side: "من جهة النص", bottom: "من الأسفل", uniform: "متساوية" },
    blur: "تمويه الصورة", parallax: "حركة بارالاكس عند التمرير", parallaxHint: "تتوقف تلقائيًا لمن يفعّل تقليل الحركة.",
    textLang: "لغة النص", eyebrow: "الشارة العلوية", heading: "العنوان الرئيسي", summary: "الوصف", primaryCta: "الزر الأساسي", secondaryCta: "الزر الثانوي",
    cmsNote: "أي حقل تتركه فارغًا يستخدم نص إدارة المحتوى كما هو.",
    headingFont: "خط العناوين", bodyFont: "خط النصوص", weight: "سُمك العنوان", scale: "حجم العنوان",
    palettes: "لوحات جاهزة", pal: { gold: "ذهبي NDS", aqua: "أكوا", sunrise: "شروق", mono: "أحادي" },
    cHeading: "لون العنوان", cAccent: "لون التمييز", cText: "لون الوصف", cBtnBg: "خلفية الزر", cBtnText: "نص الزر",
    readability: "وضوح القراءة", readabilityHint: "تقدير حسب متوسط ألوان الصورة والطبقة الحالية.", onHeading: "العنوان", onText: "الوصف", onButton: "الزر",
    preview: "المعاينة", desktop: "كمبيوتر", mobile: "جوال", previewNote: "نص تجريبي حيث لا يوجد نص مخصص.",
    mobTitle: "الجوال", mobSub: "محتوى وصور تظهر على الجوال فقط، والكمبيوتر لا يتأثر.",
    mobBgOn: "خلفية خاصة بالجوال", mobBgHint: "عند الإيقاف يستخدم الجوال نفس خلفية الكمبيوتر.", mobSame: "نفس صورة الكمبيوتر",
    mobDropHint: "صورة بالطول · يُفضّل 1080 × 1920 · حتى 8 ميجا", mobFocal: "نقطة التركيز على الجوال", mobOverlay: "الطبقة على الجوال",
    mobTexts: "نصوص الجوال", mobTextsHint: "الحقل الفارغ يستخدم نص الكمبيوتر. الوصف يبقى مخفيًا على الجوال ما لم تكتبه هنا.",
    mobFx: "المؤثرات", mobFxOn: "جزيئات ومدارات متحركة", mobFxHint: "تعمل على الجوال فقط، وتتوقف تلقائيًا مع تقليل الحركة."
  },
  en: {
    title: "Site appearance", sub: "Control the hero background, texts, fonts and colors, and see the result live before publishing.",
    markets: { sa: "Saudi Arabia", eg: "Egypt" }, tabs: { background: "Background", texts: "Texts", fonts: "Fonts", colors: "Colors" },
    saveBtn: "Save & publish", saving: "Saving...", saved: "Saved and site updated", saveFail: "Could not save", unsaved: "Unsaved changes", allSaved: "All saved",
    reset: "Restore defaults", copyTo: "Copy to {m}", copiedTo: "Copied to {m}", openSite: "Open site",
    loading: "Loading settings...", denied: "You do not have permission to view site settings.", error: "Could not load the settings.", readOnly: "View only — editing needs the settings.manage permission.",
    presets: "Ready-made images", upload: "Upload an image", dropHere: "Drop an image here or click to choose", dropHint: "JPG, PNG or WebP · up to 8 MB · 2000px wide or more is best",
    uploading: "Uploading...", badType: "Unsupported format", tooBig: "Larger than 8 MB", uploaded: "Image uploaded", uploadFail: "Could not upload the image",
    focal: "Focal point", focalHint: "Click the image to choose the part that must stay visible when it is cropped.",
    overlay: "Overlay", overlayOpacity: "Strength", overlayColor: "Color", overlayDir: "Direction", dirs: { side: "From the text side", bottom: "From the bottom", uniform: "Even" },
    blur: "Image blur", parallax: "Parallax on scroll", parallaxHint: "Turns itself off for visitors who prefer reduced motion.",
    textLang: "Text language", eyebrow: "Top badge", heading: "Headline", summary: "Description", primaryCta: "Primary button", secondaryCta: "Secondary button",
    cmsNote: "Any field left empty keeps using the content-management text.",
    headingFont: "Heading font", bodyFont: "Body font", weight: "Heading weight", scale: "Heading size",
    palettes: "Ready palettes", pal: { gold: "NDS Gold", aqua: "Aqua", sunrise: "Sunrise", mono: "Mono" },
    cHeading: "Heading color", cAccent: "Accent color", cText: "Description color", cBtnBg: "Button background", cBtnText: "Button text",
    readability: "Readability", readabilityHint: "Estimated from the image's average color and the current overlay.", onHeading: "Heading", onText: "Description", onButton: "Button",
    preview: "Preview", desktop: "Desktop", mobile: "Mobile", previewNote: "Sample text where no custom text is set.",
    mobTitle: "Mobile", mobSub: "Content and images for phones only. Desktop is not affected.",
    mobBgOn: "Separate phone background", mobBgHint: "When off, phones use the desktop background.", mobSame: "Same as desktop image",
    mobDropHint: "Portrait image · 1080 × 1920 is best · up to 8 MB", mobFocal: "Focal point on phones", mobOverlay: "Phone overlay",
    mobTexts: "Phone texts", mobTextsHint: "An empty field uses the desktop text. The description stays hidden on phones unless you write it here.",
    mobFx: "Effects", mobFxOn: "Animated particles and orbits", mobFxHint: "Phones only; stops automatically for reduced motion."
  }
};

const PRESETS = [
  { src: "/images/hero-bg.jpg", ar: "أفق الرياض والقاهرة", en: "Riyadh & Cairo skyline" },
  { src: "/images/hero-sa.jpg", ar: "السعودية", en: "Saudi Arabia" },
  { src: "/images/hero-eg.jpg", ar: "مصر", en: "Egypt" }
];

const PALETTES = [
  { key: "gold", c: { heading: "#ffffff", accent: "#e6cd7a", text: "#dce6f2", buttonBg: "#d4af37", buttonText: "#0a2342" } },
  { key: "aqua", c: { heading: "#ffffff", accent: "#7ff0e8", text: "#d6e8f5", buttonBg: "#2bb3a9", buttonText: "#04202a" } },
  { key: "sunrise", c: { heading: "#fff7ed", accent: "#ffb86b", text: "#f3e3d3", buttonBg: "#ff9d3d", buttonText: "#2a1304" } },
  { key: "mono", c: { heading: "#ffffff", accent: "#ffffff", text: "#e5e7eb", buttonBg: "#ffffff", buttonText: "#0b1220" } }
] as const;

const SAMPLE = {
  ar: { eyebrow: "NDS TECHNOLOGY", title: "حلول رقمية تصنع أثرًا", summary: "نساعد المؤسسات الطموحة على تطوير أعمالها من خلال التكنولوجيا والتحول الرقمي.", primary: "ناقش احتياجات شركتك", secondary: "استكشف حلول ERP" },
  en: { eyebrow: "NDS TECHNOLOGY", title: "Digital solutions that make an impact", summary: "We help ambitious organizations grow through technology and digital transformation.", primary: "Discuss your needs", secondary: "Explore ERP solutions" }
};

const grade = (r: number) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA+" : "✕");
const tone = (r: number) => (r >= 4.5 ? "ok" : r >= 3 ? "mid" : "bad");

function Seg<V extends string | number>({ value, options, onChange }: { value: V; options: Array<{ v: V; label: string }>; onChange: (v: V) => void }) {
  return (
    <div className="ap-seg" role="group">
      {options.map((o) => <button type="button" key={String(o.v)} className={o.v === value ? "is-on" : ""} aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.label}</button>)}
    </div>
  );
}

function Range({ label, value, min, max, step = 1, unit = "", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  const p = ((value - min) / (max - min)) * 100;
  return (
    <label className="ap-range">
      <span><b>{label}</b><em dir="ltr">{value}{unit}</em></span>
      <input type="range" min={min} max={max} step={step} value={value} style={{ "--p": `${p}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  return (
    <label className="ap-color">
      <span>{label}</span>
      <span className="ap-color-row">
        <input type="color" value={value} aria-label={label} onChange={(e) => onChange(e.target.value.toLowerCase())} />
        <input type="text" dir="ltr" value={text} maxLength={7} spellCheck={false} onBlur={() => setText(value)}
          onChange={(e) => { const v = e.target.value.trim(); setText(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); }} />
      </span>
    </label>
  );
}

function effective(a: HeroAppearance, device: Device): HeroAppearance {
  if (device !== "mobile") return a;
  const m = a.mobile;
  const pickText = (own: string, fallback: string) => own.trim() || fallback;
  const texts = (k: LocaleKey) => ({
    eyebrow: pickText(m.texts[k].eyebrow, a.texts[k].eyebrow),
    title: pickText(m.texts[k].title, a.texts[k].title),
    summary: pickText(m.texts[k].summary, a.texts[k].summary),
    primaryCta: pickText(m.texts[k].primaryCta, a.texts[k].primaryCta),
    secondaryCta: pickText(m.texts[k].secondaryCta, a.texts[k].secondaryCta)
  });
  return {
    ...a,
    bg: m.bg.custom ? { ...a.bg, src: m.bg.src || a.bg.src, posX: m.bg.posX, posY: m.bg.posY } : a.bg,
    overlay: m.bg.custom ? { ...a.overlay, opacity: m.bg.overlay, direction: m.bg.direction } : a.overlay,
    texts: { ar: texts("ar"), en: texts("en") }
  };
}

function Preview({ a, locale, device }: { a: HeroAppearance; locale: LocaleKey; device: Device }) {
  const rtl = locale === "ar";
  const s = SAMPLE[locale];
  const tx = a.texts[locale];
  const words = (tx.title.trim() || s.title).split(" ");
  const half = Math.ceil(words.length / 2);
  return (
    <div className="ap-pv" data-device={device} dir={rtl ? "rtl" : "ltr"} lang={locale} style={heroVars(a, rtl) as CSSProperties}>
      <img className="ap-pv-img" src={a.bg.src} alt="" style={{ objectPosition: `${a.bg.posX}% ${a.bg.posY}%`, filter: a.bg.blur ? `blur(${a.bg.blur}px)` : undefined, transform: a.bg.blur ? "scale(1.08)" : undefined }} />
      <div className="ap-pv-shade" />
      <div className="ap-pv-nav" dir="ltr"><b>NDS<i>.</i></b><span /><span /><span /></div>
      <div className="ap-pv-body">
        <p className="ap-pv-badge">{tx.eyebrow.trim() || s.eyebrow}</p>
        <h3>{words.map((w, i) => <span key={i} className={i >= half ? "ac" : undefined}>{w}{i < words.length - 1 ? " " : ""}</span>)}</h3>
        {device === "mobile" && !a.mobile.texts[locale].summary.trim() ? null : <p className="ap-pv-lead">{tx.summary.trim() || s.summary}</p>}
        <div className="ap-pv-actions"><span className="p">{tx.primaryCta.trim() || s.primary}</span><span className="s">{tx.secondaryCta.trim() || s.secondary}</span></div>
      </div>
    </div>
  );
}

export default function AppearanceModule() {
  const adminLocale = useAdminLocale();
  const t = T[adminLocale];
  const [draft, setDraft] = useState<AppearanceFile>(() => sanitizeAppearance(null));
  const [savedJson, setSavedJson] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "denied" | "error">("loading");
  const [canManage, setCanManage] = useState(false);
  const [market, setMarket] = useState<MarketKey>("sa");
  const [textLocale, setTextLocale] = useState<LocaleKey>(adminLocale);
  const [tab, setTab] = useState<Tab>("background");
  const [device, setDevice] = useState<Device>("desktop");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [avg, setAvg] = useState<RGB | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const mobileInput = useRef<HTMLInputElement>(null);
  const [mdrag, setMdrag] = useState(false);

  const a = draft.markets[market];
  const dirty = state === "ready" && JSON.stringify(draft.markets) !== savedJson;
  const flash = useCallback((ok: boolean, text: string) => setToast({ ok, text }), []);

  const patch = useCallback((fn: (h: HeroAppearance) => HeroAppearance) => {
    setDraft((d) => ({ ...d, markets: { ...d.markets, [market]: fn(d.markets[market]) } }));
  }, [market]);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/appearance", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 403) { if (alive) setState("denied"); return; }
        const payload = await response.json();
        if (!response.ok) throw new Error("load");
        if (!alive) return;
        const file = sanitizeAppearance(payload.data);
        setDraft(file);
        setSavedJson(JSON.stringify(file.markets));
        setCanManage(Boolean(payload.canManage));
        setState("ready");
      })
      .catch(() => { if (alive) setState("error"); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Average color of the current image, to estimate readability.
  useEffect(() => {
    setAvg(null);
    const img = new Image();
    img.onload = () => {
      try {
        const w = 32, h = 18;
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = w * h;
        setAvg([r / n, g / n, b / n]);
      } catch { /* tainted or unreadable: keep the default estimate */ }
    };
    img.src = a.bg.src;
  }, [a.bg.src]);

  async function save() {
    if (!canManage || saving) return;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/appearance", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ markets: draft.markets }) });
      const payload = await response.json();
      if (!response.ok) throw new Error("save");
      const file = sanitizeAppearance(payload.data);
      setDraft(file);
      setSavedJson(JSON.stringify(file.markets));
      flash(true, t.saved);
    } catch {
      flash(false, t.saveFail);
    } finally {
      setSaving(false);
    }
  }

  const saveRef = useRef<() => void>(() => undefined);
  saveRef.current = () => { void save(); };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      if (!document.querySelector(".ap-content:not(.is-hidden)")) return;
      event.preventDefault();
      saveRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  async function upload(file: File, target: "desktop" | "mobile" = "desktop") {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { flash(false, t.badType); return; }
    if (file.size > 8 * 1024 * 1024) { flash(false, t.tooBig); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/appearance/upload", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok || typeof payload.src !== "string") throw new Error("upload");
      if (target === "mobile") patchMobile((m) => ({ ...m, bg: { ...m.bg, src: payload.src, posX: 50, posY: 50 } }));
      else patch((h) => ({ ...h, bg: { ...h.bg, src: payload.src, posX: 50, posY: 50 } }));
      flash(true, t.uploaded);
    } catch {
      flash(false, t.uploadFail);
    } finally {
      setUploading(false);
    }
  }

  function pickFocal(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canManage) return;
    if (event.type === "pointermove" && event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100)));
    patch((h) => ({ ...h, bg: { ...h.bg, posX: x, posY: y } }));
  }

  const patchMobile = (fn: (m: HeroAppearance["mobile"]) => HeroAppearance["mobile"]) => patch((h) => ({ ...h, mobile: fn(h.mobile) }));
  const mt = a.mobile.texts[textLocale];
  const setMText = (key: keyof typeof mt, value: string) => patchMobile((m) => ({ ...m, texts: { ...m.texts, [textLocale]: { ...m.texts[textLocale], [key]: value } } }));
  function pickMobileFocal(event: ReactPointerEvent<HTMLDivElement>) {
    if (!canManage) return;
    if (event.type === "pointermove" && event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100)));
    patchMobile((m) => ({ ...m, bg: { ...m.bg, posX: x, posY: y } }));
  }

  const other: MarketKey = market === "sa" ? "eg" : "sa";
  function copyOther() {
    setDraft((d) => ({ ...d, markets: { ...d.markets, [other]: JSON.parse(JSON.stringify(d.markets[market])) as HeroAppearance } }));
    flash(true, t.copiedTo.replace("{m}", t.markets[other]));
  }

  const bgRgb = useMemo<RGB>(() => {
    const base: RGB = avg ?? [24, 44, 76];
    const alpha = (a.overlay.opacity / 100) * (a.overlay.direction === "side" ? 0.9 : a.overlay.direction === "bottom" ? 0.7 : 1);
    return mixRgb(base, hexRgb(a.overlay.color), alpha);
  }, [avg, a.overlay]);
  const cHead = contrastRgb(hexRgb(a.colors.heading), bgRgb);
  const cText = contrastRgb(hexRgb(a.colors.text), bgRgb);
  const cBtn = contrastRgb(hexRgb(a.colors.buttonText), hexRgb(a.colors.buttonBg));

  const tx = a.texts[textLocale];
  const setText = (key: keyof typeof tx, value: string) => patch((h) => ({ ...h, texts: { ...h.texts, [textLocale]: { ...h.texts[textLocale], [key]: value } } }));
  const setColor = (key: keyof HeroAppearance["colors"], value: string) => patch((h) => ({ ...h, colors: { ...h.colors, [key]: value } }));
  const setFont = (which: "heading" | "body", key: FontKey) => patch((h) => ({ ...h, type: { ...h.type, [which]: key } }));
  const off = !canManage;

  if (state === "loading") return <div className="ap-state">{t.loading}</div>;
  if (state === "denied") return <div className="ap-state"><Icon name="lock" size={24} />{t.denied}</div>;
  if (state === "error") return <div className="ap-state">{t.error}</div>;

  return (
    <section className="ap">
      <header className="ap-top">
        <div className="ap-title"><span className="ov-chip tone-teal"><Icon name="palette" size={18} /></span><div><h2>{t.title}</h2><p>{t.sub}</p></div></div>
        <div className="ap-actions">
          <Seg value={market} onChange={setMarket} options={[{ v: "sa", label: t.markets.sa }, { v: "eg", label: t.markets.eg }]} />
          <a className="ap-btn" href={`/${market}/${textLocale}`} target="_blank" rel="noreferrer"><Icon name="external" size={15} />{t.openSite}</a>
          <span className={`ap-state-pill ${dirty ? "dirty" : ""}`}><i />{dirty ? t.unsaved : t.allSaved}</span>
          <button type="button" className="ap-save" disabled={!canManage || !dirty || saving} onClick={() => void save()}>{saving ? t.saving : t.saveBtn}</button>
        </div>
      </header>
      {off && <p className="ap-note"><Icon name="lock" size={15} />{t.readOnly}</p>}

      <div className="ap-body">
        <div className="ap-panel">
          <div className="ap-tabs" role="tablist">
            {([["background", "image"], ["texts", "translate"], ["fonts", "type"], ["colors", "palette"]] as const).map(([key, icon]) => (
              <button type="button" role="tab" aria-selected={tab === key} key={key} className={tab === key ? "is-on" : ""} onClick={() => setTab(key)}><Icon name={icon} size={16} />{t.tabs[key]}</button>
            ))}
          </div>

          <fieldset className="ap-sec" disabled={off}>
            {tab === "background" && (
              <>
                <h4>{t.presets}</h4>
                <div className="ap-gallery">
                  {PRESETS.map((p) => (
                    <button type="button" key={p.src} className={`ap-thumb ${a.bg.src === p.src ? "is-on" : ""}`} onClick={() => patch((h) => ({ ...h, bg: { ...h.bg, src: p.src, posX: 50, posY: 50 } }))}>
                      <img src={p.src} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                      <span>{adminLocale === "ar" ? p.ar : p.en}</span>
                      {a.bg.src === p.src && <i><Icon name="check" size={12} /></i>}
                    </button>
                  ))}
                </div>

                <h4>{t.upload}</h4>
                <div className={`ap-drop ${drag ? "is-drag" : ""}`}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) void upload(f); }}
                  role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInput.current?.click(); }}>
                  <Icon name="upload" size={22} />
                  <strong>{uploading ? t.uploading : t.dropHere}</strong>
                  <small>{t.dropHint}</small>
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                </div>

                <h4>{t.focal}</h4>
                <p className="ap-hint">{t.focalHint}</p>
                <div className="ap-focal" onPointerDown={pickFocal} onPointerMove={pickFocal}>
                  <img src={a.bg.src} alt="" draggable={false} />
                  <i style={{ left: `${a.bg.posX}%`, top: `${a.bg.posY}%` }} />
                </div>

                <h4>{t.overlay}</h4>
                <Range label={t.overlayOpacity} value={a.overlay.opacity} min={0} max={90} unit="%" onChange={(v) => patch((h) => ({ ...h, overlay: { ...h.overlay, opacity: v } }))} />
                <Seg value={a.overlay.direction} onChange={(v) => patch((h) => ({ ...h, overlay: { ...h.overlay, direction: v } }))} options={DIRECTIONS.map((d) => ({ v: d, label: t.dirs[d] }))} />
                <ColorField label={t.overlayColor} value={a.overlay.color} onChange={(v) => patch((h) => ({ ...h, overlay: { ...h.overlay, color: v } }))} />
                <Range label={t.blur} value={a.bg.blur} min={0} max={16} unit="px" onChange={(v) => patch((h) => ({ ...h, bg: { ...h.bg, blur: v } }))} />
                <label className="ap-switch">
                  <input type="checkbox" checked={a.bg.parallax} onChange={(e) => patch((h) => ({ ...h, bg: { ...h.bg, parallax: e.target.checked } }))} />
                  <i /><span><b>{t.parallax}</b><small>{t.parallaxHint}</small></span>
                </label>
              </>
            )}

            {tab === "background" && (
              <section className="ap-brand-sec" aria-labelledby="ap-brand-title">
                <header className="ap-brand-head">
                  <span className="ap-brand-ico"><Icon name="image" size={16} /></span>
                  <h3 id="ap-brand-title">{adminLocale === "en" ? "Logo" : "الشعار"}</h3>
                </header>
                <BrandPanel canManage={canManage} />
              </section>
            )}
            {tab === "texts" && (
              <>
                <div className="ap-row"><b>{t.textLang}</b><Seg value={textLocale} onChange={setTextLocale} options={[{ v: "ar", label: "العربية" }, { v: "en", label: "English" }]} /></div>
                <p className="ap-hint">{t.cmsNote}</p>
                <label className="ap-field"><span>{t.eyebrow}</span><input value={tx.eyebrow} maxLength={80} placeholder={SAMPLE[textLocale].eyebrow} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setText("eyebrow", e.target.value)} /></label>
                <label className="ap-field"><span>{t.heading}<em>{tx.title.length}/140</em></span><textarea rows={2} value={tx.title} maxLength={140} placeholder={SAMPLE[textLocale].title} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setText("title", e.target.value)} /></label>
                <label className="ap-field"><span>{t.summary}<em>{tx.summary.length}/360</em></span><textarea rows={4} value={tx.summary} maxLength={360} placeholder={SAMPLE[textLocale].summary} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setText("summary", e.target.value)} /></label>
                <div className="ap-two">
                  <label className="ap-field"><span>{t.primaryCta}</span><input value={tx.primaryCta} maxLength={40} placeholder={SAMPLE[textLocale].primary} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setText("primaryCta", e.target.value)} /></label>
                  <label className="ap-field"><span>{t.secondaryCta}</span><input value={tx.secondaryCta} maxLength={40} placeholder={SAMPLE[textLocale].secondary} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setText("secondaryCta", e.target.value)} /></label>
                </div>
              </>
            )}

            {tab === "fonts" && (
              <>
                {(["heading", "body"] as const).map((which) => (
                  <div key={which}>
                    <h4>{which === "heading" ? t.headingFont : t.bodyFont}</h4>
                    <div className="ap-fonts">
                      {FONT_KEYS.map((key) => (
                        <button type="button" key={key} className={`ap-fontcard ${a.type[which] === key ? "is-on" : ""}`} onClick={() => setFont(which, key)}>
                          <span className="ap-fontsample" style={{ fontFamily: FONTS[key].stack, fontWeight: which === "heading" ? a.type.weight : 500 }}>Aa أب</span>
                          <b>{FONTS[key].label}</b><small>{FONTS[key].hint[adminLocale]}</small>
                          {a.type[which] === key && <i><Icon name="check" size={12} /></i>}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <h4>{t.weight}</h4>
                <Seg value={a.type.weight} onChange={(v) => patch((h) => ({ ...h, type: { ...h.type, weight: v } }))} options={WEIGHTS.map((w) => ({ v: w, label: String(w) }))} />
                <Range label={t.scale} value={a.type.scale} min={0.8} max={1.25} step={0.05} unit="×" onChange={(v) => patch((h) => ({ ...h, type: { ...h.type, scale: Math.round(v * 100) / 100 } }))} />
              </>
            )}

            {tab === "colors" && (
              <>
                <h4>{t.palettes}</h4>
                <div className="ap-pals">
                  {PALETTES.map((p) => (
                    <button type="button" key={p.key} className="ap-pal" onClick={() => patch((h) => ({ ...h, colors: { ...p.c } }))}>
                      <span><i style={{ background: p.c.heading }} /><i style={{ background: p.c.accent }} /><i style={{ background: p.c.buttonBg }} /></span>{t.pal[p.key]}
                    </button>
                  ))}
                </div>
                <div className="ap-two">
                  <ColorField label={t.cHeading} value={a.colors.heading} onChange={(v) => setColor("heading", v)} />
                  <ColorField label={t.cAccent} value={a.colors.accent} onChange={(v) => setColor("accent", v)} />
                  <ColorField label={t.cText} value={a.colors.text} onChange={(v) => setColor("text", v)} />
                  <ColorField label={t.cBtnBg} value={a.colors.buttonBg} onChange={(v) => setColor("buttonBg", v)} />
                  <ColorField label={t.cBtnText} value={a.colors.buttonText} onChange={(v) => setColor("buttonText", v)} />
                </div>
                <h4>{t.readability}</h4>
                <p className="ap-hint">{t.readabilityHint}</p>
                <div className="ap-contrast">
                  {([[t.onHeading, cHead], [t.onText, cText], [t.onButton, cBtn]] as const).map(([label, ratio]) => (
                    <div key={label} className={`ap-c-${tone(ratio)}`}><span>{label}</span><b dir="ltr">{ratio.toFixed(1)}:1</b><em>{grade(ratio)}</em></div>
                  ))}
                </div>
              </>
            )}
          </fieldset>

          <div className="ap-foot">
            <button type="button" className="ap-btn" disabled={off} onClick={() => patch(() => defaultHero())}><Icon name="refresh" size={15} />{t.reset}</button>
            <button type="button" className="ap-btn" disabled={off} onClick={copyOther}><Icon name="copy" size={15} />{t.copyTo.replace("{m}", t.markets[other])}</button>
          </div>
        </div>

        <div className="ap-col">
        <aside className="ap-side">
          <div className="ap-pvhead">
            <b>{t.preview}</b>
            <Seg value={textLocale} onChange={setTextLocale} options={[{ v: "ar", label: "AR" }, { v: "en", label: "EN" }]} />
            <Seg value={device} onChange={setDevice} options={[{ v: "desktop", label: t.desktop }, { v: "mobile", label: t.mobile }]} />
          </div>
          <Preview a={effective(a, device)} locale={textLocale} device={device} />
          <p className="ap-hint">{t.previewNote}</p>
        </aside>
        <section className="ap-side ap-mob" aria-labelledby="ap-mob-title">
          <div className="ap-mob-head"><h3 id="ap-mob-title">{t.mobTitle}</h3><p className="ap-hint">{t.mobSub}</p></div>
          <fieldset className="ap-sec" disabled={off}>
            <label className="ap-switch">
              <input type="checkbox" checked={a.mobile.bg.custom} onChange={(e) => { const on = e.target.checked; patchMobile((m) => ({ ...m, bg: { ...m.bg, custom: on, posX: on && !m.bg.custom ? a.bg.posX : m.bg.posX, posY: on && !m.bg.custom ? a.bg.posY : m.bg.posY } })); }} />
              <i /><span><b>{t.mobBgOn}</b><small>{t.mobBgHint}</small></span>
            </label>
            {a.mobile.bg.custom && (
              <>
                <div className="ap-gallery">
                  <button type="button" className={`ap-thumb ${a.mobile.bg.src === "" ? "is-on" : ""}`} onClick={() => patchMobile((m) => ({ ...m, bg: { ...m.bg, src: "" } }))}>
                    <img src={a.bg.src} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                    <span>{t.mobSame}</span>
                    {a.mobile.bg.src === "" && <i><Icon name="check" size={12} /></i>}
                  </button>
                  {PRESETS.map((p) => (
                    <button type="button" key={p.src} className={`ap-thumb ${a.mobile.bg.src === p.src ? "is-on" : ""}`} onClick={() => patchMobile((m) => ({ ...m, bg: { ...m.bg, src: p.src } }))}>
                      <img src={p.src} alt="" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                      <span>{adminLocale === "ar" ? p.ar : p.en}</span>
                      {a.mobile.bg.src === p.src && <i><Icon name="check" size={12} /></i>}
                    </button>
                  ))}
                </div>
                <div className={`ap-drop ${mdrag ? "is-drag" : ""}`}
                  onClick={() => mobileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setMdrag(true); }}
                  onDragLeave={() => setMdrag(false)}
                  onDrop={(e) => { e.preventDefault(); setMdrag(false); const f = e.dataTransfer.files[0]; if (f) void upload(f, "mobile"); }}
                  role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") mobileInput.current?.click(); }}>
                  <Icon name="upload" size={22} />
                  <strong>{uploading ? t.uploading : t.dropHere}</strong>
                  <small>{t.mobDropHint}</small>
                  <input ref={mobileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f, "mobile"); e.target.value = ""; }} />
                </div>
                <h4>{t.mobFocal}</h4>
                <div className="ap-focal" onPointerDown={pickMobileFocal} onPointerMove={pickMobileFocal}>
                  <img src={a.mobile.bg.src || a.bg.src} alt="" draggable={false} />
                  <i style={{ left: `${a.mobile.bg.posX}%`, top: `${a.mobile.bg.posY}%` }} />
                </div>
                <h4>{t.mobOverlay}</h4>
                <Range label={t.overlayOpacity} value={a.mobile.bg.overlay} min={0} max={90} unit="%" onChange={(v) => patchMobile((m) => ({ ...m, bg: { ...m.bg, overlay: v } }))} />
                <Seg value={a.mobile.bg.direction} onChange={(v) => patchMobile((m) => ({ ...m, bg: { ...m.bg, direction: v } }))} options={DIRECTIONS.map((d) => ({ v: d, label: t.dirs[d] }))} />
              </>
            )}

            <h4>{t.mobTexts}</h4>
            <div className="ap-row"><b>{t.textLang}</b><Seg value={textLocale} onChange={setTextLocale} options={[{ v: "ar", label: "العربية" }, { v: "en", label: "English" }]} /></div>
            <p className="ap-hint">{t.mobTextsHint}</p>
            <label className="ap-field"><span>{t.eyebrow}</span><input value={mt.eyebrow} maxLength={80} placeholder={a.texts[textLocale].eyebrow || SAMPLE[textLocale].eyebrow} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setMText("eyebrow", e.target.value)} /></label>
            <label className="ap-field"><span>{t.heading}<em>{mt.title.length}/100</em></span><textarea rows={2} value={mt.title} maxLength={100} placeholder={a.texts[textLocale].title || SAMPLE[textLocale].title} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setMText("title", e.target.value)} /></label>
            <label className="ap-field"><span>{t.summary}<em>{mt.summary.length}/200</em></span><textarea rows={3} value={mt.summary} maxLength={200} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setMText("summary", e.target.value)} /></label>
            <div className="ap-two">
              <label className="ap-field"><span>{t.primaryCta}</span><input value={mt.primaryCta} maxLength={40} placeholder={a.texts[textLocale].primaryCta || SAMPLE[textLocale].primary} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setMText("primaryCta", e.target.value)} /></label>
              <label className="ap-field"><span>{t.secondaryCta}</span><input value={mt.secondaryCta} maxLength={40} placeholder={a.texts[textLocale].secondaryCta || SAMPLE[textLocale].secondary} dir={textLocale === "ar" ? "rtl" : "ltr"} onChange={(e) => setMText("secondaryCta", e.target.value)} /></label>
            </div>

            <h4>{t.mobFx}</h4>
            <label className="ap-switch">
              <input type="checkbox" checked={a.mobile.fx} onChange={(e) => patchMobile((m) => ({ ...m, fx: e.target.checked }))} />
              <i /><span><b>{t.mobFxOn}</b><small>{t.mobFxHint}</small></span>
            </label>
          </fieldset>
        </section>
        </div>
      </div>
      {toast && <div className={`ap-toast ${toast.ok ? "ok" : "bad"}`} role="status">{toast.text}</div>}
    </section>
  );
}
