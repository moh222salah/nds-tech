"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "./admin-icons";
import { DEFAULTS, FIXED_ITEMS, HINTS, MAX_ITEMS, SECTIONS, cleanBlock, type Block, type Item, type Loc } from "@/lib/site-sections";
import type { AdminLocale } from "./admin-i18n";
import "./site-content.css";

type Market = "sa" | "eg";
type Settings = Record<string, unknown>;
type Loaded = Record<Loc, Settings>;
type Draft = Record<Loc, Block>;
type Msg = { kind: "ok" | "bad"; text: string };
const LOCS: Loc[] = ["ar", "en"];

async function fetchSettings(market: Market, locale: Loc): Promise<Settings> {
  const response = await fetch(`/api/admin/settings?market=${market}&locale=${locale}`, { cache: "no-store" });
  const payload = await response.json().catch(() => null) as { data?: { settings?: unknown }; message?: string } | null;
  if (!response.ok) throw new Error(payload?.message ?? "Could not load the settings.");
  const settings = payload?.data?.settings;
  return settings && typeof settings === "object" && !Array.isArray(settings) ? (settings as Settings) : {};
}

function storedOf(settings: Settings, key: string): unknown {
  const all = settings.sections;
  return all && typeof all === "object" && !Array.isArray(all) ? (all as Record<string, unknown>)[key] : undefined;
}

function draftFrom(loaded: Loaded, key: string): Draft {
  const out = {} as Draft;
  for (const loc of LOCS) {
    const base = DEFAULTS[key][loc];
    const stored = cleanBlock(storedOf(loaded[loc], key));
    out[loc] = {
      eyebrow: stored?.eyebrow ?? base.eyebrow,
      title: stored?.title ?? base.title,
      ...(base.body !== undefined ? { body: stored?.body ?? base.body } : {}),
      items: (stored?.items ?? base.items).map((item) => ({ ...item }))
    };
  }
  return out;
}

function Counter({ n, max }: { n: number; max: number }) {
  return <em className={`sc-cnt${n > max * 0.9 ? " hot" : ""}`} dir="ltr">{n}/{max}</em>;
}

function Column({ loc, value, onChange, canManage, ar, onReset, fixed }: {
  loc: Loc; value: Block; onChange: (next: Block) => void; canManage: boolean; ar: boolean; onReset: () => void; fixed?: boolean;
}) {
  const dir = loc === "ar" ? "rtl" : "ltr";
  const t = (a: string, e: string) => (ar ? a : e);
  const set = (patch: Partial<Block>) => onChange({ ...value, ...patch });
  const setItem = (index: number, patch: Partial<Item>) => set({ items: value.items.map((item, k) => (k === index ? { ...item, ...patch } : item)) });
  const move = (index: number, step: -1 | 1) => {
    const target = index + step;
    if (target < 0 || target >= value.items.length) return;
    const items = [...value.items];
    [items[index], items[target]] = [items[target], items[index]];
    set({ items });
  };
  const remove = (index: number) => set({ items: value.items.filter((_, k) => k !== index) });
  const add = () => { if (value.items.length < MAX_ITEMS) set({ items: [...value.items, { title: "", body: "" }] }); };

  return (
    <div className="sc-col" dir={dir}>
      <div className="sc-colhead">
        <span className="sc-badge">{loc === "ar" ? "ع" : "EN"}</span>
        <strong>{loc === "ar" ? t("العربية", "Arabic") : "English"}</strong>
        {canManage && <button type="button" className="sc-link" onClick={onReset}>{t("استعادة الافتراضي", "Restore default")}</button>}
      </div>
      <label className="sc-field">{t("العنوان الصغير", "Small heading")}
        <input className="sc-input" value={value.eyebrow} maxLength={80} readOnly={!canManage} onChange={(e) => set({ eyebrow: e.target.value })} />
        <Counter n={value.eyebrow.length} max={80} />
      </label>
      <label className="sc-field">{t("العنوان الرئيسي", "Main title")}
        <input className="sc-input" value={value.title} maxLength={200} readOnly={!canManage} onChange={(e) => set({ title: e.target.value })} />
        <Counter n={value.title.length} max={200} />
      </label>
      {value.body !== undefined && <label className="sc-field">{t("النص التعريفي", "Intro text")}
        <textarea className="sc-input sc-ta" rows={5} value={value.body} maxLength={1200} readOnly={!canManage} onChange={(e) => set({ body: e.target.value })} />
        <Counter n={value.body.length} max={1200} />
      </label>}
      <div className="sc-items">
        {value.items.map((item, index) => (
          <div className="sc-item" key={index}>
            <div className="sc-itemhead">
              <span className="sc-num" dir="ltr">{String(index + 1).padStart(2, "0")}</span>
              {canManage && !fixed && <span className="sc-tools">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t("أعلى", "Up")}>↑</button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === value.items.length - 1} aria-label={t("أسفل", "Down")}>↓</button>
                <button type="button" className="danger" onClick={() => remove(index)} aria-label={t("حذف", "Delete")}><Icon name="trash" size={14} /></button>
              </span>}
            </div>
            <input className="sc-input" value={item.title} maxLength={120} readOnly={!canManage} placeholder={t("عنوان العنصر", "Item title")} onChange={(e) => setItem(index, { title: e.target.value })} />
            <textarea className="sc-input sc-ta" rows={3} value={item.body} maxLength={600} readOnly={!canManage} placeholder={t("وصف العنصر", "Item description")} onChange={(e) => setItem(index, { body: e.target.value })} />
            <Counter n={item.body.length} max={600} />
          </div>
        ))}
        {canManage && !fixed && value.items.length < MAX_ITEMS && <button type="button" className="sc-add" onClick={add}><Icon name="plus" size={15} />{t("إضافة عنصر", "Add an item")}</button>}
      </div>
    </div>
  );
}

export default function SiteContentModule({ permissions, locale }: { permissions: string[]; locale: AdminLocale }) {
  const ar = locale === "ar";
  const t = (a: string, e: string) => (ar ? a : e);
  const canManage = permissions.includes("settings.manage");
  const [market, setMarket] = useState<Market>("sa");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState("");
  const [key, setKey] = useState("why");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [initial, setInitial] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const def = useMemo(() => SECTIONS.find((section) => section.key === key) ?? SECTIONS[0], [key]);
  const dirty = !!draft && !!initial && JSON.stringify(draft) !== JSON.stringify(initial);

  const load = useCallback(async (m: Market) => {
    setError("");
    setLoaded(null);
    try {
      const [arSettings, enSettings] = await Promise.all([fetchSettings(m, "ar"), fetchSettings(m, "en")]);
      setLoaded({ ar: arSettings, en: enSettings });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the settings.");
    }
  }, []);

  useEffect(() => { void load(market); }, [market, load]);

  useEffect(() => {
    if (!loaded || !def.wired || !DEFAULTS[def.key]) { setDraft(null); setInitial(null); return; }
    const next = draftFrom(loaded, def.key);
    setDraft(next);
    setInitial(next);
  }, [loaded, def]);

  function guard(): boolean {
    return !dirty || window.confirm(t("توجد تعديلات غير محفوظة. المتابعة بدون حفظ؟", "You have unsaved changes. Continue without saving?"));
  }
  function pickSection(next: string) { if (next === key || !guard()) return; setMsg(null); setKey(next); }
  function pickMarket(next: Market) { if (next === market || !guard()) return; setMsg(null); setMarket(next); }

  function reset(loc: Loc) {
    if (!draft) return;
    const base = DEFAULTS[def.key][loc];
    setDraft({ ...draft, [loc]: { eyebrow: base.eyebrow, title: base.title, ...(base.body !== undefined ? { body: base.body } : {}), items: base.items.map((item) => ({ ...item })) } });
  }

  async function save() {
    if (!loaded || !draft || !initial || !canManage) return;
    setSaving(true);
    setMsg(null);
    const next: Loaded = { ar: loaded.ar, en: loaded.en };
    try {
      for (const loc of LOCS) {
        if (JSON.stringify(draft[loc]) === JSON.stringify(initial[loc])) continue;
        const mine = cleanBlock(draft[loc]);
        const base = cleanBlock(DEFAULTS[def.key][loc]);
        const old = loaded[loc].sections;
        const sections: Record<string, unknown> = old && typeof old === "object" && !Array.isArray(old) ? { ...(old as Record<string, unknown>) } : {};
        if (!mine || JSON.stringify(mine) === JSON.stringify(base)) delete sections[def.key];
        else sections[def.key] = mine;
        const settings: Settings = { ...loaded[loc], sections: Object.keys(sections).length ? sections : null };
        const response = await fetch("/api/admin/site-content", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ market, locale: loc, settings })
        });
        const payload = await response.json().catch(() => null) as { data?: { settings?: unknown }; message?: string; errors?: Record<string, string[]> } | null;
        if (!response.ok) {
          const details = payload?.errors ? Object.values(payload.errors).flat().join(" · ") : payload?.message;
          throw new Error(details || t("تعذر الحفظ.", "Could not save."));
        }
        const saved = payload?.data?.settings;
        next[loc] = saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as Settings) : (settings.sections === null ? (({ sections: _drop, ...rest }) => rest)(settings) : settings);
      }
      setLoaded(next);
      setMsg({ kind: "ok", text: market === "sa" ? t("تم الحفظ وتطبيقه على الموقع الآن.", "Saved and applied to the live site.") : t("تم الحفظ. الموقع العام يعرض السوق السعودي حاليًا.", "Saved. The public site currently serves the Saudi market.") });
    } catch (cause) {
      setMsg({ kind: "bad", text: cause instanceof Error ? cause.message : t("تعذر الحفظ.", "Could not save.") });
    } finally {
      setSaving(false);
    }
  }

  const live = (loc: Loc) => (loc === "en" ? "/en" : "/") + (def.anchor ? `#${def.anchor}` : "");

  return (
    <section className="sc">
      <header className="sc-top">
        <div>
          <h2>{t("محتوى الموقع العام", "Public site content")}</h2>
          <p>{t("حرّر نصوص أقسام الموقع الذي يراه العملاء بالعربية والإنجليزية. التعديل يظهر على الموقع فور الحفظ.", "Edit the texts of the sections customers see, in Arabic and English. Changes go live as soon as you save.")}</p>
        </div>
        <div className="sc-market" role="group" aria-label={t("السوق", "Market")}>
          {(["sa", "eg"] as Market[]).map((m) => (
            <button key={m} type="button" className={market === m ? "on" : ""} aria-pressed={market === m} onClick={() => pickMarket(m)}>{m === "sa" ? t("السعودية", "Saudi Arabia") : t("مصر", "Egypt")}</button>
          ))}
        </div>
      </header>
      {market === "eg" && <p className="sc-alert warn">{t("الموقع العام يعرض حاليًا السوق السعودي فقط، فمحتوى مصر لن يظهر قبل تفعيل السوق المصري.", "The public site currently serves the Saudi market only, so Egypt content will not show until that market is enabled.")}</p>}
      {!canManage && <p className="sc-alert info">{t("لديك صلاحية العرض فقط (settings.manage مطلوبة للتعديل).", "View only (settings.manage is required to edit).")}</p>}
      {error && <p className="sc-alert bad">{error} <button type="button" className="sc-link" onClick={() => void load(market)}>{t("إعادة المحاولة", "Retry")}</button></p>}

      <nav className="sc-nav" aria-label={t("أقسام الموقع", "Site sections")}>
        {SECTIONS.filter((section) => !["header", "hero", "footer"].includes(section.key)).map((section, index) => (
          <button key={section.key} type="button" className={`sc-card${section.key === key ? " on" : ""}${section.wired ? " live" : ""}`} aria-pressed={section.key === key} style={{ "--i": index } as React.CSSProperties} onClick={() => pickSection(section.key)}>
            <span className="sc-ic"><Icon name={section.icon} size={16} /></span>
            <span className="sc-name">{section.name[locale]}</span>
            <em>{section.wired ? t("قابل للتعديل", "Editable") : t("لاحقًا", "Soon")}</em>
          </button>
        ))}
      </nav>

      {!loaded && !error && <div className="sc-skel" aria-hidden="true" />}

      {loaded && !def.wired && (
        <div className="sc-panel sc-info">
          <h3>{def.name[locale]}</h3>
          <p>{def.note[locale]}</p>
          <a className="sc-open" href={live("ar")} target="_blank" rel="noopener noreferrer">{t("عرض القسم في الموقع", "View the section on the site")}<Icon name="arrow" size={14} /></a>
        </div>
      )}

      {loaded && def.wired && draft && (
        <div className="sc-panel">
          <div className="sc-panelhead">
            <h3>{def.name[locale]}</h3>
            <span className="sc-links">
              <a href={live("ar")} target="_blank" rel="noopener noreferrer">{t("عرض بالعربية", "View Arabic")}</a>
              <a href={live("en")} target="_blank" rel="noopener noreferrer">{t("عرض بالإنجليزية", "View English")}</a>
            </span>
          </div>
          {HINTS[def.key] && <p className="sc-alert info">{HINTS[def.key][locale]}</p>}
          <div className="sc-cols">
            {LOCS.map((loc) => (
              <Column key={loc} loc={loc} value={draft[loc]} canManage={canManage} ar={ar} fixed={FIXED_ITEMS.includes(def.key)} onReset={() => reset(loc)} onChange={(value) => { setMsg(null); setDraft((current) => (current ? { ...current, [loc]: value } : current)); }} />
            ))}
          </div>
          <div className="sc-bar">
            <span className={`sc-state${msg ? ` ${msg.kind}` : ""}`}>{msg ? msg.text : dirty ? t("تعديلات غير محفوظة", "Unsaved changes") : t("لا توجد تعديلات", "No changes")}</span>
            {canManage && <button type="button" className="sc-save" disabled={!dirty || saving} onClick={() => void save()}>{saving ? t("جارٍ الحفظ...", "Saving...") : t("حفظ وتطبيق على الموقع", "Save & apply live")}</button>}
          </div>
        </div>
      )}
    </section>
  );
}
