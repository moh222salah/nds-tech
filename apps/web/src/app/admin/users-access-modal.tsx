"use client";

import { useEffect, useMemo, useState } from "react";
import { getAdminLocale } from "./admin-tr";

type RoleItem = { id: number; name: string; slug: string; permissions?: Array<{ slug: string }> };
type CatalogItem = { slug: string; name: string; module: string };
type AccessData = {
  user: { id: number; name: string; email: string };
  role_ids: number[];
  grants: string[];
  denies: string[];
  hidden_sections: string[];
  catalog: CatalogItem[];
  sections: string[];
  ready: boolean;
};
type Tab = "roles" | "sections" | "perms";
type Pair = [string, string];

const SECTION_LABELS: Record<string, Pair> = {
  appearance: ["مظهر الواجهة", "Site appearance"], pages: ["الصفحات والمحتوى", "Pages & content"], navigation: ["القوائم والتذييل", "Menus & footer"], services: ["الخدمات والحلول", "Services & solutions"],
  industries: ["القطاعات", "Industries"], projects: ["المشروعات ودراسات الحالة", "Projects & case studies"], news: ["الأخبار والمقالات", "News & articles"],
  pipeline: ["مسار المبيعات", "Sales pipeline"], contacts: ["دليل العملاء", "Contacts directory"], reports: ["التقارير والتحليلات", "Reports & analytics"], calendar: ["تقويم المحتوى", "Content calendar"], health: ["حالة الموقع والتكاملات", "Site health"],
  media: ["مكتبة الوسائط", "Media library"], leads: ["النماذج والعملاء المحتملون", "Forms & leads"], seo: ["تحسين الـ SEO والظهور الرقمي", "SEO Optimization & Digital Visibility"],
  markets: ["الأسواق واللغات", "Markets & languages"], users: ["المستخدمون والصلاحيات", "Users & permissions"], publishing: ["النشر والإصدارات", "Publishing & versions"],
  activity: ["سجل النشاط", "Activity log"]
};
const MODULE_LABELS: Record<string, Pair> = {
  activity: ["سجل النشاط", "Activity"], content: ["المحتوى", "Content"], leads: ["العملاء المحتملون", "Leads"], media: ["الوسائط", "Media"],
  pages: ["الصفحات", "Pages"], publishing: ["النشر", "Publishing"], seo: ["SEO", "SEO"], settings: ["الإعدادات", "Settings"], users: ["المستخدمون", "Users"]
};
const ACTION_LABELS: Record<string, Pair> = {
  view: ["عرض", "View"], create: ["إنشاء", "Create"], update: ["تعديل", "Edit"], archive: ["أرشفة", "Archive"], delete: ["حذف", "Delete"],
  upload: ["رفع", "Upload"], manage: ["إدارة", "Manage"], submit_review: ["إرسال للمراجعة", "Submit for review"], approve: ["اعتماد", "Approve"],
  publish: ["نشر", "Publish"], assign_roles: ["إسناد الأدوار", "Assign roles"]
};

export default function AccessModal({ user, roles, onClose, onSaved }: {
  user: { id: number; name: string; email: string };
  roles: RoleItem[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const en = getAdminLocale() === "en";
  const t = (ar: string, e: string) => (en ? e : ar);
  const pick = (pair: Pair | undefined, fallback: string) => (pair ? pair[en ? 1 : 0] : fallback);

  const [data, setData] = useState<AccessData | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("roles");
  const [roleIds, setRoleIds] = useState<number[]>([]);
  const [grants, setGrants] = useState<string[]>([]);
  const [denies, setDenies] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/users/${user.id}/access`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.message ?? t("تعذر تحميل بيانات الصلاحيات.", "Could not load access data."));
        return payload.data as AccessData;
      })
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setRoleIds(next.role_ids);
        setGrants(next.grants);
        setDenies(next.denies);
        setHidden(next.hidden_sections);
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : t("تعذر الاتصال بالخدمة.", "Could not reach the service.")); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [onClose]);

  const roleSlugs = useMemo(() => {
    const set = new Set<string>();
    for (const role of roles) if (roleIds.includes(role.id)) for (const permission of role.permissions ?? []) set.add(permission.slug);
    return set;
  }, [roles, roleIds]);

  const groups = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const item of data?.catalog ?? []) map.set(item.module, [...(map.get(item.module) ?? []), item]);
    return Array.from(map.entries());
  }, [data]);

  const effective = (slug: string) => !denies.includes(slug) && (roleSlugs.has(slug) || grants.includes(slug));

  function setPermission(slug: string, on: boolean) {
    const inRole = roleSlugs.has(slug);
    if (on) {
      setDenies((current) => current.filter((item) => item !== slug));
      if (!inRole) setGrants((current) => (current.includes(slug) ? current : [...current, slug]));
    } else {
      setGrants((current) => current.filter((item) => item !== slug));
      if (inRole) setDenies((current) => (current.includes(slug) ? current : [...current, slug]));
    }
  }

  function setModule(items: CatalogItem[], on: boolean) {
    for (const item of items) setPermission(item.slug, on);
  }

  const effectiveCount = useMemo(() => (data?.catalog ?? []).filter((item) => !denies.includes(item.slug) && (roleSlugs.has(item.slug) || grants.includes(item.slug))).length, [data, denies, grants, roleSlugs]);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}/access`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          role_ids: roleIds,
          grants: grants.filter((slug) => !roleSlugs.has(slug)),
          denies: denies.filter((slug) => roleSlugs.has(slug)),
          hidden_sections: hidden
        })
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const details = payload?.errors ? Object.values(payload.errors as Record<string, string[]>).flat().join(" · ") : payload?.message;
        throw new Error(details ?? t("تعذر حفظ الصلاحيات.", "Could not save access."));
      }
      onSaved(t("تم حفظ الأدوار والصلاحيات وأقسام الداشبورد.", "Roles, permissions and dashboard sections saved."));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("تعذر الاتصال بالخدمة.", "Could not reach the service."));
    } finally {
      setSaving(false);
    }
  }

  const tabs: Array<[Tab, string]> = [["roles", t("الأدوار", "Roles")], ["sections", t("أقسام الداشبورد", "Dashboard sections")], ["perms", t("صلاحيات تفصيلية", "Detailed permissions")]];

  return <div className="usr-ov" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="usr-modal" role="dialog" aria-modal="true" aria-label={t("الصلاحيات والأقسام", "Access & sections")}>
      <div className="usr-mhead">
        <span className="usr-avatar">{user.name.trim().charAt(0).toUpperCase() || "?"}</span>
        <div><h3>{user.name}</h3><small dir="ltr">{user.email}</small></div>
        <button type="button" className="usr-mclose" onClick={onClose} aria-label={t("إغلاق", "Close")}>×</button>
      </div>
      <div className="usr-tabs" role="tablist">{tabs.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={"usr-tab" + (tab === key ? " on" : "")} onClick={() => setTab(key)}>{label}</button>)}</div>
      <div className="usr-mbody">
        {!data && !error && <p className="usr-empty">{t("جارٍ التحميل...", "Loading...")}</p>}
        {data && !data.ready && <div className="usr-notice bad">{t("لم يتم تشغيل ترحيل قاعدة البيانات الخاص بالصلاحيات بعد، فلن يتم حفظ التغييرات.", "The access database migration has not been run yet, so changes cannot be saved.")}</div>}
        {error && <div className="usr-notice bad" role="alert">{error}</div>}
        {data && tab === "roles" && <div className="usr-roles">{roles.map((role) => {
          const on = roleIds.includes(role.id);
          return <button key={role.id} type="button" aria-pressed={on} className={"usr-role" + (on ? " on" : "")} onClick={() => setRoleIds((current) => (on ? current.filter((id) => id !== role.id) : [...current, role.id]))}>
            <span className="usr-role-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            <span>{role.name}{role.permissions ? <small>{role.permissions.length + " " + t("صلاحية", "permissions")}</small> : null}</span>
          </button>;
        })}</div>}
        {data && tab === "sections" && <div className="usr-secs">{data.sections.map((key) => {
          const visible = !hidden.includes(key);
          return <label key={key} className={"usr-sec" + (visible ? " on" : "")}>
            <span>{pick(SECTION_LABELS[key], key)}</span>
            <input type="checkbox" className="usr-switch" checked={visible} onChange={(e) => setHidden((current) => (e.target.checked ? current.filter((item) => item !== key) : [...current, key]))} />
          </label>;
        })}<p className="usr-hint">{t("نظرة عامة وأمان الحساب يظهران دائمًا. إخفاء القسم يزيله من القائمة؛ الوصول الفعلي تحدده الصلاحيات.", "Overview and Account security always stay visible. Hiding a section removes it from the menu; actual access is set by permissions.")}</p></div>}
        {data && tab === "perms" && <div className="usr-pgs">{groups.map(([module, items]) => {
          const allOn = items.every((item) => effective(item.slug));
          return <section key={module} className="usr-pg">
            <div className="usr-pg-head"><strong>{pick(MODULE_LABELS[module], module)}</strong><button type="button" className="usr-mini" onClick={() => setModule(items, !allOn)}>{allOn ? t("إلغاء الكل", "Clear all") : t("تحديد الكل", "Select all")}</button></div>
            <div className="usr-perms">{items.map((item) => {
              const on = effective(item.slug);
              const source = denies.includes(item.slug) ? "blocked" : roleSlugs.has(item.slug) ? "role" : grants.includes(item.slug) ? "extra" : "";
              const [prefix, action = ""] = item.slug.split(".");
              return <label key={item.slug} className={"usr-perm" + (on ? " on" : "")}>
                <input type="checkbox" checked={on} onChange={(e) => setPermission(item.slug, e.target.checked)} />
                <span>{pick(MODULE_LABELS[prefix], prefix)} · {pick(ACTION_LABELS[action], action)}<small dir="ltr">{item.slug}</small></span>
                {source ? <em className={"usr-src " + source}>{source === "role" ? t("من الدور", "From role") : source === "extra" ? t("إضافة", "Extra") : t("ممنوع", "Blocked")}</em> : null}
              </label>;
            })}</div>
          </section>;
        })}</div>}
      </div>
      <div className="usr-mfoot">
        <span className="usr-hint">{t("الصلاحيات الفعلية: ", "Effective permissions: ") + effectiveCount}</span>
        <div className="usr-mbtns">
          <button type="button" className="usr-mini" onClick={onClose}>{t("إلغاء", "Cancel")}</button>
          <button type="button" className="usr-btn" disabled={saving || !data || !data.ready || roleIds.length === 0} onClick={() => void save()}>{saving ? t("جارٍ الحفظ...", "Saving...") : t("حفظ", "Save")}</button>
        </div>
      </div>
    </div>
  </div>;
}
