"use client";

import "./admin-brand.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./admin-icons";
import { useAdminLocale } from "./admin-locale";
import { useBrand } from "@/lib/brand-react";
import { brandFile, logoSrc, logoSrcSet, sanitizeBrand, type Brand } from "@/lib/brand-shared";

const MAX_LOGO = 4 * 1024 * 1024;
const MAX_ICON = 2 * 1024 * 1024;

const T = {
  ar: {
    lead: "ارفع الشعار مرة واحدة فقط، ويُجهَّز تلقائيًا بكل المقاسات ويُستخدم في الموقع الرئيسي والقائمة الجانبية وأيقونة تاب المتصفح.",
    drop: "اسحب الشعار هنا أو اضغط للاختيار", hint: "PNG شفاف مفضّل (أو WebP/JPG) · حتى 4 ميجا · عرض 600px فأكثر",
    icon: "أيقونة مربعة اختيارية", iconHint: "إن لم ترفعها نستخرج العلامة من الشعار تلقائيًا", pickIcon: "اختيار أيقونة", clearIcon: "إزالة",
    apply: "رفع وتجهيز الشعار", applying: "جارٍ التجهيز...", reset: "العودة للشعار الافتراضي", ok: "تم تجهيز الشعار وتطبيقه في كل الأماكن", fail: "تعذر رفع الشعار",
    badType: "الصيغة غير مدعومة (PNG أو JPG أو WebP)", tooBig: "الحجم أكبر من المسموح", confirmReset: "العودة للشعار الافتراضي؟",
    site: "الموقع الرئيسي", side: "القائمة الجانبية", tab: "تاب المتصفح", light: "خلفية فاتحة", phone: "الجوال", tabTitle: "NDS | لوحة التحكم", none: "لم يُرفع شعار بعد، الشعار الافتراضي مستخدم",
    sizes: "المقاسات", bg: "أُزيلت الخلفية تلقائيًا، راجع الحواف", tag: "اقتُطعت العلامة المصغّرة من السطر التعريفي تلقائيًا", custom: "أيقونة مخصصة", noPerm: "لا تملك صلاحية تعديل الشعار"
  },
  en: {
    lead: "Upload the logo once. It is prepared automatically for every size and used on the main site, the dashboard sidebar and the browser tab icon.",
    drop: "Drop the logo here or click to choose", hint: "Transparent PNG preferred (or WebP/JPG) · up to 4 MB · 600px wide or more",
    icon: "Optional square icon", iconHint: "If you skip it, the mark is extracted from the logo automatically", pickIcon: "Choose icon", clearIcon: "Remove",
    apply: "Upload and prepare logo", applying: "Preparing...", reset: "Back to the default logo", ok: "Logo prepared and applied everywhere", fail: "Could not upload the logo",
    badType: "Unsupported format (PNG, JPG or WebP)", tooBig: "File is larger than allowed", confirmReset: "Go back to the default logo?",
    site: "Main site", side: "Dashboard sidebar", tab: "Browser tab", light: "Light background", phone: "Mobile", tabTitle: "NDS | Dashboard", none: "No logo uploaded yet, the default logo is in use",
    sizes: "Sizes", bg: "Background removed automatically, check the edges", tag: "Tagline cropped out of the tab icon automatically", custom: "Custom icon", noPerm: "You do not have permission to change the logo"
  }
} as const;

export default function BrandPanel({ canManage }: { canManage: boolean }) {
  const t = T[useAdminLocale() === "en" ? "en" : "ar"];
  const router = useRouter();
  const current = useBrand();
  const [brand, setBrand] = useState<Brand | null>(current);
  const [file, setFile] = useState<File | null>(null);
  const [icon, setIcon] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const iconRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setBrand(current); }, [current]);
  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);

  function flash(ok: boolean, text: string) {
    setToast({ ok, text });
    window.setTimeout(() => setToast(null), 5000);
  }
  function accept(f: File, max: number): boolean {
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { flash(false, t.badType); return false; }
    if (f.size > max) { flash(false, t.tooBig); return false; }
    return true;
  }

  async function apply() {
    if (!file || busy) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("logo", file);
      if (icon) form.append("icon", icon);
      const response = await fetch("/api/admin/brand", { method: "POST", body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.errors?.logo?.[0] ?? payload?.message ?? "upload");
      const next = sanitizeBrand(payload?.data);
      if (!next) throw new Error("upload");
      setBrand(next); setFile(null); setIcon(null);
      flash(true, t.ok);
      router.refresh();
    } catch (error) {
      const detail = error instanceof Error && error.message !== "upload" ? ` (${error.message})` : "";
      flash(false, `${t.fail}${detail}`);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    if (busy || !window.confirm(t.confirmReset)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/brand", { method: "DELETE" });
      if (!response.ok) throw new Error("reset");
      setBrand(null); setFile(null); setIcon(null);
      router.refresh();
    } catch {
      flash(false, t.fail);
    } finally {
      setBusy(false);
    }
  }

  const logo = (h: number) =>
    file ? <img src={fileUrl} alt="" style={{ height: h, width: "auto" }} />
    : brand ? <img src={logoSrc(brand)} srcSet={logoSrcSet(brand)} sizes={`${Math.round(h * brand.ratio)}px`} alt="NDS" style={{ height: h, width: "auto" }} />
    : <img src="/images/nds-logo.png" alt="NDS" style={{ height: h, width: "auto" }} />;

  return (
    <div className="abr">
      <p className="abr-lead">{t.lead}</p>
      {!canManage && <p className="abr-toast bad">{t.noPerm}</p>}

      <div
        className={`abr-drop${drag ? " is-drag" : ""}`} role="button" tabIndex={0}
        onClick={() => canManage && fileRef.current?.click()}
        onKeyDown={(e) => { if (canManage && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); fileRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f && canManage && accept(f, MAX_LOGO)) setFile(f); }}
      >
        <Icon name="image" size={22} />
        <b>{file ? file.name : t.drop}</b>
        <small>{t.hint}</small>
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && accept(f, MAX_LOGO)) setFile(f); e.target.value = ""; }} />

      <div className="abr-opt">
        <b>{t.icon}</b><span>{icon ? icon.name : t.iconHint}</span>
        <button type="button" className="abr-btn" disabled={!canManage} onClick={() => iconRef.current?.click()}>{t.pickIcon}</button>
        {icon && <button type="button" className="abr-btn" onClick={() => setIcon(null)}>{t.clearIcon}</button>}
        <input ref={iconRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f && accept(f, MAX_ICON)) setIcon(f); e.target.value = ""; }} />
      </div>

      <div className="abr-actions">
        <button type="button" className="abr-btn main" disabled={!canManage || !file || busy} onClick={() => void apply()}>{busy ? t.applying : t.apply}</button>
        {brand && <button type="button" className="abr-btn" disabled={!canManage || busy} onClick={() => void reset()}>{t.reset}</button>}
      </div>
      {toast && <p className={`abr-toast ${toast.ok ? "ok" : "bad"}`} role="status">{toast.text}</p>}
      {!brand && !file && <p className="abr-lead">{t.none}</p>}

      <div className="abr-grid">
        <div className="abr-tile"><small>{t.site}</small><div className="abr-stage dark">{logo(40)}</div></div>
        <div className="abr-tile"><small>{t.side}</small><div className="abr-stage dark">{logo(30)}</div></div>
        <div className="abr-tile"><small>{t.light}</small><div className="abr-stage light">{logo(40)}</div></div>
        <div className="abr-tile"><small>{t.phone}</small><div className="abr-stage phone">{logo(26)}</div></div>
        {brand && !file && (
          <div className="abr-tile"><small>{t.tab}</small>
            <div className="abr-stage dark"><div className="abr-tab"><img src={brandFile(`icon-${brand.v}-32.png`)} alt="" />{t.tabTitle}</div></div>
          </div>
        )}
      </div>

      {brand && !file && (
        <ul className="abr-facts">
          <li>{t.sizes}: {brand.widths.join(" · ")}px</li>
          {brand.iconCustom && <li>{t.custom}</li>}
          {brand.taglineCropped && <li>{t.tag}</li>}
          {brand.backgroundRemoved && <li className="warn">{t.bg}</li>}
        </ul>
      )}
    </div>
  );
}
