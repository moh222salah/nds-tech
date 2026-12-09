"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ADMIN_SCREEN_TITLES, ndsTitle } from "@/lib/page-title";
import { BrandLogo } from "@/lib/brand-react";
// Section styles stay in the first load so their order against the shared admin styles does not change.
import "./admin-activity.css";
import "./admin-users.css";
import "./admin-security.css";
import "./admin-seo.css";
import "./site-content.css";
import "./trials/trials-admin.css";
import AdminGeo from "./admin-geo";
import { adminText, overviewText, type AdminLocale } from "./admin-i18n";
import { AdminLocaleProvider } from "./admin-locale";
import { AdminCollapseToggle, AdminThemeToggle } from "./admin-chrome";
import { Icon, navIcon } from "./admin-icons";
import "./admin-hero.css";
import "./pages-hub.css";
import AdminSearch from "./admin-search";
import AdminBell from "./admin-bell";
import Overview from "./admin-overview";
import { requestLead } from "./admin-nav-state";
import { tr, setAdminLocale } from "./admin-tr";

// Each section is downloaded when it is first opened, so the dashboard appears sooner after sign-in.
const sectionLoading = () => <div className="section-loading" role="status" aria-label="Loading" />;
const TrialsAdmin = dynamic(() => import("./trials/trials-admin"), { loading: sectionLoading });
const LeadsModule = dynamic(() => import("./leads-module"), { loading: sectionLoading });
const ContentModule = dynamic(() => import("./content-module"), { loading: sectionLoading });
const MediaModule = dynamic(() => import("./media-module"), { loading: sectionLoading });
const UsersModule = dynamic(() => import("./users-module"), { loading: sectionLoading });
const NavigationModule = dynamic(() => import("./navigation-module"), { loading: sectionLoading });
const RedirectsModule = dynamic(() => import("./redirects-module"), { loading: sectionLoading });
const MarketSettingsModule = dynamic(() => import("./market-settings-module"), { loading: sectionLoading });
const ActivityModule = dynamic(() => import("./activity-module"), { loading: sectionLoading });
const PublishingModule = dynamic(() => import("./publishing-module"), { loading: sectionLoading });
const SecurityModule = dynamic(() => import("./security-module"), { loading: sectionLoading });
const PagesHub = dynamic(() => import("./pages-hub"), { loading: sectionLoading });
const AppearanceModule = dynamic(() => import("./admin-appearance"), { loading: sectionLoading });

const PipelineModule = dynamic(() => import("./pipeline-module"), { loading: sectionLoading });
const ContactsModule = dynamic(() => import("./contacts-module"), { loading: sectionLoading });
const ReportsModule = dynamic(() => import("./reports-module"), { ssr: false, loading: sectionLoading });
const CalendarModule = dynamic(() => import("./calendar-module"), { loading: sectionLoading });
const HealthModule = dynamic(() => import("./health-module"), { loading: sectionLoading });

type PageListItem = { id: number; slug: string; type: string; status: string; market_scope: string[]; translations: Array<{ locale: string; title: string; summary?: string; body?: Record<string, unknown> | null; seo_title?: string | null; seo_description?: string | null }> };

type SectionKey = "overview" | "appearance" | "pages" | "navigation" | "services" | "industries" | "projects" | "news" | "media" | "leads" | "trials" | "seo" | "markets" | "users" | "publishing" | "activity" | "security" | "pipeline" | "contacts" | "reports" | "calendar" | "health";

const navigation: { key: SectionKey; label: string; icon: string; group: string }[] = [
  { key: "overview", label: "نظرة عامة", icon: "◫", group: "مساحة العمل" },
  { key: "appearance", label: "مظهر الواجهة", icon: "◐", group: "إدارة المحتوى" },
  { key: "pages", label: "الصفحات والمحتوى", icon: "▤", group: "إدارة المحتوى" },
  { key: "navigation", label: "القوائم والتذييل", icon: "☷", group: "إدارة المحتوى" },
  { key: "services", label: "الخدمات والحلول", icon: "◇", group: "إدارة المحتوى" },
  { key: "industries", label: "القطاعات", icon: "▦", group: "إدارة المحتوى" },
  { key: "projects", label: "المشروعات ودراسات الحالة", icon: "▧", group: "إدارة المحتوى" },
  { key: "news", label: "الأخبار والمقالات", icon: "▥", group: "إدارة المحتوى" },
  { key: "media", label: "مكتبة الوسائط", icon: "▧", group: "إدارة المحتوى" },
  { key: "leads", label: "النماذج والعملاء المحتملون", icon: "◎", group: "التسويق والنمو" },
  { key: "trials", label: "التجارب المجانية", icon: "◷", group: "التسويق والنمو" },
  { key: "contacts", label: "دليل العملاء", icon: "♙", group: "التسويق والنمو" },
  { key: "calendar", label: "تقويم المحتوى", icon: "◷", group: "التسويق والنمو" },
  { key: "seo", label: "تحسين الـ SEO والظهور الرقمي", icon: "⌕", group: "التسويق والنمو" },
  { key: "markets", label: "الأسواق واللغات", icon: "◎", group: "إعدادات النظام" },
  { key: "users", label: "المستخدمون والصلاحيات", icon: "♙", group: "إعدادات النظام" },
  { key: "publishing", label: "النشر والإصدارات", icon: "◷", group: "إعدادات النظام" },
  { key: "activity", label: "سجل النشاط", icon: "≋", group: "إعدادات النظام" },
  { key: "security", label: "أمان الحساب", icon: "◈", group: "إعدادات النظام" },
];

// Sections added on top of existing data reuse the permission of that data.
const SECTION_PERMISSION: Partial<Record<SectionKey, string>> = { pipeline: "leads.view", trials: "trials.view", contacts: "leads.view", reports: "leads.view", calendar: "content.view", health: "settings.view" };
// Hiding "Forms & leads" for a user also hides the screens built from the same requests.
const isHidden = (key: SectionKey, hidden: string[]) => hidden.includes(key) || ((key === "pipeline" || key === "contacts" || key === "reports") && hidden.includes("leads"));

const workflowSteps = [
  { status: "draft", get label() { return tr("مسودة"); }, get hint() { return tr("التحرير متاح"); } },
  { status: "in_review", get label() { return tr("قيد المراجعة"); }, get hint() { return tr("بانتظار الاعتماد"); } },
  { status: "approved", get label() { return tr("معتمد"); }, get hint() { return tr("موافقة المراجع"); } },
  { status: "published", get label() { return tr("منشور"); }, get hint() { return tr("متاح للزوار"); } }
];

const sectionDescriptions: Record<SectionKey, string> = {
  overview: "تابع أداء الموقع والمحتوى والنشر من مساحة عمل واحدة.",
  pages: "أنشئ صفحات الموقع وحرّر المحتوى العربي والإنجليزي في شاشة واحدة.",
  appearance: "الخلفية والنصوص والخطوط والألوان مع معاينة حية.",
  navigation: "تحكم في روابط الهيدر والقوائم والتذييل وعبارات الدعوة للإجراء.",
  services: "أدر الخدمات والحلول والمنتجات الرقمية المعروضة على الموقع.",
  industries: "نظّم القطاعات والصناعات التي تخدمها NDS Technology.",
  projects: "اعرض المشروعات ودراسات الحالة والنتائج المعتمدة.",
  news: "أدر الأخبار والمقالات والإعلانات والتصنيفات.",
  media: "نظّم الصور والملفات والبيانات البديلة وحقوق الاستخدام.",
  leads: "راجع رسائل التواصل وطلبات الخدمات والعملاء المحتملون.",
  trials: "تابع التجارب المجانية ومدّدها أو أوقفها أو أكّد الدفع.",
  seo: "حلّل ظهور الموقع في محركات البحث، وحسّن العناوين والأوصاف، وأدر التحويلات من مكان واحد.",
  markets: "أدر إعدادات السعودية ومصر واللغات المتاحة لكل سوق.",
  users: "أدر حسابات الفريق والأدوار ونطاقات الوصول.",
  publishing: "تابع دورة المراجعة والنشر والمواعيد والإصدارات السابقة.",
  activity: "راجع سجل الإجراءات والتعديلات التي تمت على الموقع.",
  security: "فعّل التحقق بخطوتين لحماية حسابك.",
  pipeline: "تابع كل طلب من أول تواصل حتى التحويل.",
  contacts: "ملف لكل عميل يجمع طلباته ووسائل التواصل معه.",
  reports: "حلّل الطلبات حسب الفترة والسوق والخدمة والمصدر.",
  calendar: "خطّط للنشر وتابع المجدول والمنشور.",
  health: "تأكد أن الموقع وخدمة البيانات وبيانات التواصل سليمة.",
};

export default function AdminDashboard({ userName, permissions, initialLocale = "ar" }: { userName: string; permissions: string[]; initialLocale?: AdminLocale }) {
  const [locale, setLocale] = useState<AdminLocale>(initialLocale);
  const [hiddenSections, setHiddenSections] = useState<string[]>([]);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => { if (Array.isArray(payload?.data?.hidden_sections)) setHiddenSections(payload.data.hidden_sections); })
      .catch(() => undefined);
  }, []);
  setAdminLocale(locale);
  const t = adminText[locale];
  const [active, setActive] = useState<SectionKey>("overview");
  const [search, setSearch] = useState("");

  // Browser-tab title follows the open screen: "NDS | Dashboard", "NDS | Leads", ...
  useEffect(() => {
    const screen = ADMIN_SCREEN_TITLES[active] ?? "Dashboard";
    document.title = ndsTitle(screen);
  }, [active]);
  const [appearanceSeen, setAppearanceSeen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [slug, setSlug] = useState("home");
  const [marketScope, setMarketScope] = useState<Array<"sa" | "eg">>(["sa", "eg"]);
  const [pageType, setPageType] = useState("landing");
  const [savedPageId, setSavedPageId] = useState<number | null>(null);
  const [pageStatus, setPageStatus] = useState("draft");
  const [scheduleAt, setScheduleAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [pagesList, setPagesList] = useState<PageListItem[]>([]);
  const [pagesLoading, setPagesLoading] = useState(false);
  const [pagesError, setPagesError] = useState("");
  const [arabicTitle, setArabicTitle] = useState("حلول رقمية تصنع أثرًا");
  const [englishTitle, setEnglishTitle] = useState("Digital solutions that make an impact");
  const [arabicSummary, setArabicSummary] = useState("نساعد المؤسسات الطموحة على تطوير أعمالها من خلال التكنولوجيا والتحول الرقمي.");
  const [englishSummary, setEnglishSummary] = useState("We help ambitious organizations move forward through technology and digital transformation.");
  const [arabicSeoTitle, setArabicSeoTitle] = useState("");
  const [englishSeoTitle, setEnglishSeoTitle] = useState("");
  const [arabicSeoDescription, setArabicSeoDescription] = useState("");
  const [englishSeoDescription, setEnglishSeoDescription] = useState("");
  const [arabicBody, setArabicBody] = useState<Record<string, unknown>>({});
  const [englishBody, setEnglishBody] = useState<Record<string, unknown>>({});
  const [arabicBodyContent, setArabicBodyContent] = useState("");
  const [englishBodyContent, setEnglishBodyContent] = useState("");
  const [previewLocale, setPreviewLocale] = useState<"ar" | "en">("ar");
  const [notice, setNotice] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const filteredNavigation = useMemo(
    () => navigation.filter((item) => {
      const requiredPermission = SECTION_PERMISSION[item.key] ?? (item.key === "overview" || item.key === "security" ? null : item.key === "leads" ? "leads.view" : item.key === "media" ? "media.view" : item.key === "users" ? "users.view" : item.key === "seo" ? "seo.view" : item.key === "appearance" ? "settings.view" : item.key === "markets" ? "settings.view" : item.key === "activity" ? "activity.view" : ["services", "industries", "projects", "news"].includes(item.key) ? "content.view" : "pages.view");
      return (!requiredPermission || permissions.includes(requiredPermission)) && !isHidden(item.key, hiddenSections) && t.nav[item.key].toLowerCase().includes(search.trim().toLowerCase());
    }),
    [search, permissions, locale, hiddenSections]
  );

  const activeLabel = t.nav[active] ?? t.nav.overview;

  function switchLocale() {
    const next: AdminLocale = locale === "ar" ? "en" : "ar";
    setLocale(next);
    try { document.cookie = `nds_admin_locale=${next}; path=/; max-age=31536000; samesite=lax`; } catch {}
  }

  useEffect(() => {
    if (active === "pages") void refreshPages();
  }, [active]);

  async function refreshPages() {
    setPagesLoading(true);
    setPagesError("");
    try {
      const response = await fetch("/api/admin/pages?per_page=50");
      const payload = await response.json();
      if (!response.ok) {
        setPagesError(payload.message ?? tr("تعذر تحميل قائمة الصفحات."));
        return;
      }
      setPagesList(Array.isArray(payload.data) ? payload.data : []);
    } catch {
      setPagesError(tr("تعذر الاتصال بخدمة الصفحات."));
    } finally {
      setPagesLoading(false);
    }
  }

  async function loadPage(id: number) {
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${id}`);
      const payload = await response.json();
      if (!response.ok) {
        setNotice(payload.message ?? tr("تعذر تحميل الصفحة."));
        return;
      }
      const record = payload.data as PageListItem;
      const arabic = record.translations.find((item) => item.locale === "ar");
      const english = record.translations.find((item) => item.locale === "en");
      setSavedPageId(record.id);
      setSlug(record.slug);
      setPageType(record.type);
      setMarketScope(record.market_scope as Array<"sa" | "eg">);
      setPageStatus(record.status);
      setArabicTitle(arabic?.title ?? "");
      setArabicSummary(arabic?.summary ?? "");
      setEnglishTitle(english?.title ?? "");
      setEnglishSummary(english?.summary ?? "");
      setArabicSeoTitle(arabic?.seo_title ?? "");
      setEnglishSeoTitle(english?.seo_title ?? "");
      setArabicSeoDescription(arabic?.seo_description ?? "");
      setEnglishSeoDescription(english?.seo_description ?? "");
      setArabicBody(arabic?.body ?? {});
      setEnglishBody(english?.body ?? {});
      setArabicBodyContent(typeof arabic?.body?.content === "string" ? arabic.body.content : "");
      setEnglishBodyContent(typeof english?.body?.content === "string" ? english.body.content : "");
    } catch {
      setNotice(tr("تعذر الاتصال بخدمة تحميل الصفحة."));
    }
  }

  function startNewPage() {
    setSavedPageId(null);
    setPageStatus("draft");
    setSlug("new-page");
    setPageType("landing");
    setMarketScope(["sa", "eg"]);
    setScheduleAt("");
    setArabicTitle("");
    setEnglishTitle("");
    setArabicSummary("");
    setEnglishSummary("");
    setArabicSeoTitle("");
    setEnglishSeoTitle("");
    setArabicSeoDescription("");
    setEnglishSeoDescription("");
    setArabicBody({});
    setEnglishBody({});
    setArabicBodyContent("");
    setEnglishBodyContent("");
    setNotice("");
  }

  useEffect(() => {
    const apply = () => {
      const [key, extra] = window.location.hash.slice(1).split("/");
      if (key === "appearance") { openAppearance(); return; }
      if (!key || !navigation.some((item) => item.key === key)) return;
      if (key === "leads") requestLead(extra && /^\d+$/.test(extra) ? Number(extra) : null);
      selectSection(key as SectionKey);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active === "appearance") setAppearanceSeen(true);
  }, [active]);

  function openPages() {
    selectSection("pages");
  }

  function openAppearance() {
    setAppearanceSeen(true);
    setMenuOpen(false);
    selectSection("appearance");
    try { window.history.replaceState(null, "", "#appearance"); } catch {}
  }

  function selectSection(key: SectionKey) {
    if (key !== "appearance" && window.location.hash === "#appearance") { try { window.history.replaceState(null, "", window.location.pathname); } catch {} }
    const requiredPermission = SECTION_PERMISSION[key] ?? (key === "overview" || key === "security" ? null : key === "leads" ? "leads.view" : key === "media" ? "media.view" : key === "users" ? "users.view" : key === "seo" ? "seo.view" : key === "appearance" ? "settings.view" : key === "markets" ? "settings.view" : key === "activity" ? "activity.view" : ["services", "industries", "projects", "news"].includes(key) ? "content.view" : "pages.view");
    if ((requiredPermission && !permissions.includes(requiredPermission)) || isHidden(key, hiddenSections)) return;
    setActive(key);
    setMenuOpen(false);
    setNotice("");
    setShowPreview(false);
  }

  async function saveDraft() {
    if (!slug.trim() || marketScope.length === 0) {
      setNotice(tr("أدخل رابط الصفحة وحدد سوقًا واحدًا على الأقل."));
      return;
    }

    setSaving(true);
    setNotice("");
    const payload = {
      slug: slug.trim(),
      type: pageType,
      market_scope: marketScope,
      translations: {
        ar: { title: arabicTitle, summary: arabicSummary, seo_title: arabicSeoTitle, seo_description: arabicSeoDescription, body: { ...arabicBody, content: arabicBodyContent, hero: { ...((arabicBody.hero ?? {}) as Record<string, unknown>), eyebrow: "NDS TECHNOLOGY" } } },
        en: { title: englishTitle, summary: englishSummary, seo_title: englishSeoTitle, seo_description: englishSeoDescription, body: { ...englishBody, content: englishBodyContent, hero: { ...((englishBody.hero ?? {}) as Record<string, unknown>), eyebrow: "NDS TECHNOLOGY" } } }
      }
    };

    try {
      const response = await fetch(savedPageId ? `/api/admin/pages/${savedPageId}` : "/api/admin/pages", {
        method: savedPageId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) {
        const validationMessage = result.errors
          ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ")
          : result.message;
        setNotice(validationMessage || tr("تعذر حفظ المسودة. تحقق من الصلاحيات والبيانات."));
        return;
      }
      setSavedPageId(result.data.id);
      setPageStatus(result.data.status);
      setNotice(`${tr("تم حفظ المسودة بنجاح. رقم الصفحة:")} ${result.data.id} ${tr("· تم تسجيل إصدار جديد.")}`);
      await refreshPages();
    } catch {
      setNotice(tr("تعذر الاتصال بخدمة الحفظ. حاول مرة أخرى."));
    } finally {
      setSaving(false);
    }
  }

  async function schedulePage() {
    if (!savedPageId || !scheduleAt) {
      setNotice(tr("حدد تاريخ ووقت النشر أولًا."));
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ publish_at: new Date(scheduleAt).toISOString() })
      });
      const result = await response.json();
      if (!response.ok) {
        const detail = result.errors ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ") : result.message;
        throw new Error(detail ?? tr("تعذر جدولة النشر."));
      }
      setPageStatus("scheduled");
      setNotice(tr("تمت جدولة الصفحة. سيظل المحتوى المنشور الحالي ظاهرًا حتى الموعد المحدد."));
      await refreshPages();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : tr("تعذر جدولة النشر."));
    } finally {
      setSaving(false);
    }
  }

  async function createDraftFromPublished() {
    if (!savedPageId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/create-draft`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        setNotice(result.message ?? tr("تعذر إنشاء نسخة مسودة."));
        return;
      }
      const record = result.data as PageListItem;
      const arabic = record.translations.find((item) => item.locale === "ar");
      const english = record.translations.find((item) => item.locale === "en");
      setSavedPageId(record.id);
      setSlug(record.slug);
      setPageType(record.type);
      setMarketScope(record.market_scope as Array<"sa" | "eg">);
      setPageStatus(record.status);
      setArabicTitle(arabic?.title ?? "");
      setArabicSummary(arabic?.summary ?? "");
      setEnglishTitle(english?.title ?? "");
      setEnglishSummary(english?.summary ?? "");
      setArabicSeoTitle(arabic?.seo_title ?? "");
      setEnglishSeoTitle(english?.seo_title ?? "");
      setArabicSeoDescription(arabic?.seo_description ?? "");
      setEnglishSeoDescription(english?.seo_description ?? "");
      setArabicBody(arabic?.body ?? {});
      setEnglishBody(english?.body ?? {});
      setNotice(tr("تم إنشاء نسخة مسودة مستقلة. المحتوى المنشور الحالي لم يتغير."));
      await refreshPages();
    } catch {
      setNotice(tr("تعذر الاتصال بخدمة إنشاء المسودة."));
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflowAction(action: "submit-review" | "approve" | "publish") {
    if (!savedPageId) return;
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/pages/${savedPageId}/${action}`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        const validationMessage = result.errors
          ? Object.values(result.errors as Record<string, string[]>).flat().join(" · ")
          : result.message;
        setNotice(validationMessage || tr("تعذر تنفيذ خطوة سير العمل."));
        return;
      }
      setPageStatus(result.data.status);
      const labels = {
        "submit-review": tr("تم إرسال المسودة للمراجعة."),
        approve: tr("تم اعتماد الصفحة."),
        publish: tr("تم نشر الصفحة بنجاح.")
      };
      setNotice(labels[action]);
      await refreshPages();
    } catch {
      setNotice(tr("تعذر الاتصال بخدمة النشر."));
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/admin/login");
    }
  }

  const groups = ["مساحة العمل", "إدارة المحتوى", "التسويق والنمو", "إعدادات النظام"];

  return (
    <AdminLocaleProvider value={locale}><main className="admin-shell" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <aside className={`admin-sidebar ${menuOpen ? "is-open" : ""}`}>
        <AdminCollapseToggle />
        <div className="admin-brand">
          <a className="admin-logo" href="/admin" aria-label="NDS Technology"><BrandLogo className="admin-logo-full" alt="NDS Technology" height={50} /><span className="brand-mark" aria-hidden="true">N<span>.</span></span></a>
          
          <button className="sidebar-close" onClick={() => setMenuOpen(false)} aria-label={t.ui.closeMenu}>×</button>
        </div>
        <nav className="admin-nav" aria-label={t.ui.mainMenu}>
          {groups.map((group) => {
            const items = filteredNavigation.filter((item) => item.group === group);
            if (!items.length) return null;
            return <div className="nav-group" key={group}>
              <p className="nav-group-title">{t.groups[group]}</p>
              {items.map((item) => <button key={item.key} className={`nav-item ${active === item.key ? "active" : ""}`} onClick={() => selectSection(item.key)}>
                <span className="nav-icon"><Icon name={navIcon[item.key] ?? "grid"} size={17} /></span><span>{item.key === "seo" ? (locale === "ar" ? "تحسين الـ SEO" : "SEO Optimization") : t.nav[item.key]}</span>
              </button>)}
            </div>;
          })}
          {filteredNavigation.length === 0 && <p className="no-results">{t.ui.noResults}</p>}
        </nav>
        <div className="sidebar-bottom">
          <div className="admin-profile"><div className="profile-avatar">ND</div><div><strong>{userName}</strong><small>{t.ui.authorized}</small></div></div>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-start">
            <button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label={t.ui.openMenu}><Icon name="menu" size={18} /></button>
            <div className="tb-crumb">
              <span className="tb-crumb-ic"><Icon name={navIcon[active] ?? "grid"} size={17} /></span>
              <div><small>NDS · {t.ui.controlPanel}</small><strong>{activeLabel}</strong></div>
            </div>
          </div>
          <AdminSearch
            items={[...filteredNavigation.map((item) => ({ key: item.key, label: t.nav[item.key], group: t.groups[item.group] }))]}
            onSelect={(key) => (key === "appearance" ? openAppearance() : key === "pages" ? openPages() : selectSection(key as SectionKey))}
          />
          <div className="topbar-actions">
            <button className="tb-cta" onClick={openPages} title={t.ui.newContent}><Icon name="plus" size={16} /><span>{t.ui.newContent}</span></button>
            <AdminGeo />
            <AdminBell onNavigate={(key) => selectSection(key as SectionKey)} />
            <button className="icon-button tb-ext" aria-label={t.ui.previewSite} title={t.ui.previewSite} onClick={() => window.open("/", "_blank", "noopener,noreferrer")}><Icon name="external" size={16} /></button>
            <AdminThemeToggle />
            <button className="icon-button lang-button" onClick={switchLocale} aria-label={t.ui.switchLang} title={t.ui.switchLang}><Icon name="globe" size={16} /><b>{locale === "ar" ? "EN" : "ع"}</b></button>
            <div className="topbar-divider" />
            <div className="tb-user">
              <div className="profile-avatar small">{userName.trim().charAt(0).toUpperCase() || "N"}</div>
              <span>{userName}</span>
              <button className="icon-button" onClick={signOut} aria-label={t.ui.signOut} title={t.ui.signOut}><Icon name="logout" size={16} /></button>
            </div>
          </div>
        </header>

        <div className={`admin-content ${active === "overview" ? "is-overview" : ""}${active === "appearance" ? " pages-appearance" : ""}`}>
          <div className="page-heading" key={active} data-section={active}>
            <span className="ph-ic" aria-hidden="true"><Icon name={navIcon[active] ?? "grid"} size={26} /></span>
            <div className="ph-text"><div className="eyebrow-admin">NDS WEBSITE MANAGEMENT <span>•</span> CONTROL CENTER</div><h1>{activeLabel}</h1><p>{t.desc[active]}</p></div>
            <div className="heading-actions"><button className="outline-button" onClick={() => window.open("/", "_blank", "noopener,noreferrer")}>↗ <span>{t.ui.previewSite}</span></button><button className="gold-button" onClick={openPages}>＋ <span>{t.ui.newContent}</span></button></div>
          </div>

          {notice && <div className="notice-banner" role="status"><span>ⓘ</span>{notice}<button onClick={() => setNotice("")} aria-label={t.ui.close}>×</button></div>}

          {(appearanceSeen || active === "appearance") && <div className={`pa-body ap-content ${active === "appearance" ? "" : "is-hidden"}`}><AppearanceModule /></div>}
          {active === "overview" ? <Overview analytics={permissions.includes("leads.view") ? <section className="ov-analytics"><ReportsModule canManage={permissions.includes("leads.manage")} embedded /></section> : null} onNavigate={(key) => (key === "pages" ? openPages() : selectSection(key as SectionKey))} locale={locale} userName={userName} /> : active === "pages" ? (
            <PagesHub permissions={permissions} locale={locale}>
            <div className="pages-library-card">
              <div className="pages-library-header">
                <div><h2>{tr("مكتبة صفحات الموقع")}</h2><p>{tr("اختر صفحة موجودة لتحريرها أو أنشئ صفحة جديدة.")}</p></div>
                <button className="gold-button" onClick={startNewPage}>{tr("＋ إنشاء صفحة")}</button>
              </div>
              {pagesLoading ? <p className="pages-empty">{tr("جارٍ تحميل الصفحات...")}</p> : pagesError ? <p className="pages-empty error">{pagesError}</p> : pagesList.length === 0 ? <p className="pages-empty">{tr("لا توجد صفحات بعد. ابدأ بإنشاء أول صفحة.")}</p> : (
                <div className="pages-list">
                  {pagesList.map((page) => (
                    <button key={page.id} className={`page-list-row ${savedPageId === page.id ? "selected" : ""}`} onClick={() => loadPage(page.id)}>
                      <span className="page-list-main"><strong>{page.translations.find((item) => item.locale === "ar")?.title ?? page.slug}</strong><small dir="ltr">{page.slug} · {page.market_scope.join(" / ")}</small></span>
                      <span className={`page-list-status status-${page.status}`}>{({ draft: tr("مسودة"), in_review: tr("قيد المراجعة"), approved: tr("معتمد"), scheduled: tr("مجدول"), published: tr("منشور"), archived: tr("مؤرشف") } as Record<string, string>)[page.status] ?? page.status}</span>
                      <span className="page-list-open">{tr("فتح ←")}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="editor-layout">
              <div className="editor-main-card">
                <div className="card-heading"><div><span className="step-tag">CONTENT EDITOR</span><h2>{tr("محرر المحتوى ثنائي اللغة")}</h2><p>{tr("أدخل الترجمتين العربية والإنجليزية بالتوازي دون التنقل بين تبويبات.")}</p></div><span className="draft-status"><i /> {({ draft: tr("مسودة"), in_review: tr("قيد المراجعة"), approved: tr("معتمد"), scheduled: tr("مجدول"), published: tr("منشور"), archived: tr("مؤرشف") } as Record<string, string>)[pageStatus] ?? pageStatus}</span></div>
                <div className="editor-toolbar"><div className="field-label">{tr("محتوى الصفحة")} <span className="required">*</span></div><label className="slug-field">{tr("رابط الصفحة")}<input value={slug} onChange={(event) => setSlug(event.target.value)} dir="ltr" placeholder="page-slug" /></label><div className="toolbar-meta">{savedPageId ? `${tr("مسودة محفوظة")} #${savedPageId}` : tr("لم يتم الحفظ بعد")}</div></div>
                <div className="translation-grid">
                  <TranslationPanel locale="ar" title={tr("العربية")} subtitle="Arabic content" direction="rtl" valueTitle={arabicTitle} valueSummary={arabicSummary} onTitle={setArabicTitle} onSummary={setArabicSummary} />
                  <TranslationPanel locale="en" title="English" subtitle="English content" direction="ltr" valueTitle={englishTitle} valueSummary={englishSummary} onTitle={setEnglishTitle} onSummary={setEnglishSummary} />
                </div>
                <div className="editor-section">
                  <div className="section-title-row"><div><h3>{tr("المحتوى التفصيلي")}</h3><p>{tr("أدخل محتوى الصفحة بالعربية والإنجليزية في نفس الشاشة.")}</p></div><span className="optional-label">PAGE BODY</span></div>
                  <div className="translation-grid compact">
                    <div className="seo-field" dir="rtl"><label>{tr("المحتوى — العربية")}</label><textarea rows={7} value={arabicBodyContent} onChange={(event) => setArabicBodyContent(event.target.value)} placeholder={tr("اكتب محتوى الصفحة باللغة العربية...")} /></div>
                    <div className="seo-field" dir="ltr"><label>Page content — English</label><textarea rows={7} value={englishBodyContent} onChange={(event) => setEnglishBodyContent(event.target.value)} placeholder="Write the page content in English..." /></div>
                  </div>
                </div>
                <div className="editor-section">
                  <div className="section-title-row"><div><h3>{tr("إعدادات الصفحة")}</h3><p>{tr("بيانات مستقلة لكل لغة لتحسين تجربة المستخدم ونتائج البحث.")}</p></div><span className="optional-label">SEO & METADATA</span></div>
                  <div className="translation-grid compact">
                    <div className="seo-field" dir="rtl"><label>{tr("عنوان SEO — العربية")}</label><input value={arabicSeoTitle} onChange={(event) => setArabicSeoTitle(event.target.value)} placeholder={tr("عنوان SEO باللغة العربية")} /><small>{tr("يظهر في نتائج البحث والمتصفح.")}</small></div>
                    <div className="seo-field" dir="ltr"><label>SEO title — English</label><input value={englishSeoTitle} onChange={(event) => setEnglishSeoTitle(event.target.value)} placeholder="SEO title in English" /><small>Displayed in search results and browser tabs.</small></div>
                    <div className="seo-field" dir="rtl"><label>{tr("وصف SEO — العربية")}</label><textarea value={arabicSeoDescription} onChange={(event) => setArabicSeoDescription(event.target.value)} rows={2} placeholder={tr("وصف نتائج البحث باللغة العربية")} /></div>
                    <div className="seo-field" dir="ltr"><label>SEO description — English</label><textarea value={englishSeoDescription} onChange={(event) => setEnglishSeoDescription(event.target.value)} rows={2} placeholder="Search description in English" /></div>
                  </div>
                </div>
                <div className="editor-footer"><div className="save-hint"><span>ⓘ</span> {tr("يتم حفظ المسودة عبر API وتسجيل إصدار في قاعدة البيانات.")}</div><div className="footer-actions"><button className="text-button" onClick={() => { setShowPreview(true); setPreviewLocale("ar"); }}>{tr("معاينة المحتوى")}</button>{savedPageId && pageStatus === "published" && permissions.includes("pages.create") && <button className="outline-button" onClick={createDraftFromPublished} disabled={saving}>{tr("إنشاء نسخة مسودة")}</button>}<button className="gold-button" onClick={saveDraft} disabled={saving || marketScope.length === 0 || pageStatus !== "draft"}>{saving ? tr("جارٍ الحفظ...") : tr("حفظ كمسودة")} <span>→</span></button>{savedPageId && pageStatus === "draft" && permissions.includes("pages.submit_review") && <button className="outline-button" onClick={() => runWorkflowAction("submit-review")} disabled={saving}>{tr("إرسال للمراجعة")}</button>}{savedPageId && pageStatus === "in_review" && permissions.includes("pages.approve") && <button className="outline-button" onClick={() => runWorkflowAction("approve")} disabled={saving}>{tr("اعتماد الصفحة")}</button>}{savedPageId && pageStatus === "approved" && permissions.includes("pages.publish") && <><button className="outline-button" onClick={() => runWorkflowAction("publish")} disabled={saving}>{tr("نشر الصفحة الآن")}</button><input className="schedule-datetime" type="datetime-local" value={scheduleAt} onChange={(event) => setScheduleAt(event.target.value)} aria-label={tr("موعد النشر المجدول")} /><button className="outline-button" onClick={schedulePage} disabled={saving || !scheduleAt}>{tr("جدولة النشر")}</button></>}</div></div>
              </div>
              <aside className="editor-aside">
                <div className="side-card"><div className="side-card-title"><h3>{tr("حالة الترجمة")}</h3><span className="live-dot">● LIVE</span></div><TranslationStatus locale="ar" title={arabicTitle} summary={arabicSummary} /><TranslationStatus locale="en" title={englishTitle} summary={englishSummary} /><div className="translation-note">{tr("يتم تقييم اكتمال كل لغة بشكل مستقل. لا يمكن نشر الصفحة قبل اكتمال العنوان والوصف باللغتين.")}</div></div>
                <div className="side-card"><h3>{tr("نطاق النشر")}</h3><label className="check-row"><input type="checkbox" checked={marketScope.includes("sa")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "sa"] : current.filter((market) => market !== "sa"))} /> <span><strong>{tr("السعودية")}</strong><small>{locale === "ar" ? "Saudi Arabia" : "SA"}</small></span></label><label className="check-row"><input type="checkbox" checked={marketScope.includes("eg")} onChange={(event) => setMarketScope((current) => event.target.checked ? [...current, "eg"] : current.filter((market) => market !== "eg"))} /> <span><strong>{tr("مصر")}</strong><small>{locale === "ar" ? "Egypt" : "EG"}</small></span></label><div className="side-divider" /><div className="field-label">{tr("نوع الصفحة")}</div><select value={pageType} onChange={(event) => setPageType(event.target.value)}><option value="landing">{tr("صفحة هبوط")}</option><option value="page">{tr("صفحة قياسية")}</option><option value="about">{tr("من نحن")}</option></select></div>
                <div className="side-card"><h3>{tr("سير العمل")}</h3>{workflowSteps.map((step, index) => <div className={`workflow-step ${pageStatus === step.status ? "current" : ""}`} key={step.status}><i>{index + 1}</i><span><strong>{step.label}</strong><small>{step.hint}</small></span>{pageStatus === step.status && <b>{tr("الحالة الحالية")}</b>}</div>)}</div></aside>
            </div>
            </PagesHub>
          ) : active === "trials" ? <TrialsAdmin embedded locale={locale} canManage={permissions.includes("trials.manage")} /> : active === "leads" ? <LeadsModule canManage={permissions.includes("leads.manage")} /> : active === "pipeline" ? <PipelineModule canManage={permissions.includes("leads.manage")} /> : active === "contacts" ? <ContactsModule canManage={permissions.includes("leads.manage")} /> : active === "reports" ? <ReportsModule canManage={permissions.includes("leads.manage")} /> : active === "calendar" ? <CalendarModule onNavigate={(key) => selectSection(key as SectionKey)} /> : active === "health" ? <HealthModule onNavigate={(key) => selectSection(key as SectionKey)} /> : active === "services" ? <ContentModule key="service" kind="service" label={activeLabel} permissions={permissions} /> : active === "industries" ? <ContentModule key="industry" kind="industry" label={activeLabel} permissions={permissions} /> : active === "projects" ? <ContentModule key="project" kind="project" label={activeLabel} permissions={permissions} /> : active === "news" ? <ContentModule key="article" kind="article" label={activeLabel} permissions={permissions} /> : active === "media" ? <MediaModule permissions={permissions} /> : active === "users" ? <UsersModule permissions={permissions} /> : active === "navigation" ? <NavigationModule permissions={permissions} /> : active === "seo" ? <RedirectsModule permissions={permissions} onNavigate={(key) => selectSection(key as SectionKey)} /> : active === "markets" ? <MarketSettingsModule permissions={permissions} /> : active === "activity" ? <ActivityModule /> : active === "security" ? <SecurityModule /> : active === "publishing" ? <PublishingModule permissions={permissions} /> : null}

          {showPreview && <div className="preview-overlay" role="dialog" aria-modal="true" aria-label={tr("معاينة المحتوى")}><div className="preview-modal"><div className="preview-modal-head"><div><span className="step-tag">LIVE PREVIEW</span><h2>{tr("معاينة المحتوى")}</h2></div><button onClick={() => setShowPreview(false)} aria-label={tr("إغلاق المعاينة")}>×</button></div><div className="preview-switch"><button className={previewLocale === "ar" ? "selected" : ""} onClick={() => setPreviewLocale("ar")}>العربية</button><button className={previewLocale === "en" ? "selected" : ""} onClick={() => setPreviewLocale("en")}>English</button></div><div className="preview-page" dir={previewLocale === "ar" ? "rtl" : "ltr"}><div className="preview-brand">NDS<span>.</span></div><span className="preview-eyebrow">NDS TECHNOLOGY</span><h1>{previewLocale === "ar" ? arabicTitle : englishTitle}</h1><p>{previewLocale === "ar" ? arabicSummary : englishSummary}</p></div><p className="preview-disclaimer">{tr("معاينة محلية للمدخلات الحالية — لا تمثل صفحة منشورة.")}</p></div></div>}
          <footer className="admin-footer"><span>© 2026 NDS Technology. All rights reserved.</span><span>ADMIN WORKSPACE</span></footer>
        </div>
      </section>
    </main></AdminLocaleProvider>
  );
}

function StatCard({ icon, label, value, change, tone }: { icon: string; label: string; value: string; change: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong><small className="stat-change">{change}</small><span className="stat-decoration">↗</span></div>;
}

function TranslationPanel({ locale, title, subtitle, direction, valueTitle, valueSummary, onTitle, onSummary }: { locale: string; title: string; subtitle: string; direction: "rtl" | "ltr"; valueTitle: string; valueSummary: string; onTitle: (value: string) => void; onSummary: (value: string) => void }) {
  return <section className="translation-panel" dir={direction}><div className="translation-panel-head"><div className="locale-badge">{locale === "ar" ? "ع" : "EN"}</div><div><h3>{title}</h3><small>{subtitle}</small></div>{valueTitle.trim() && valueSummary.trim() ? <span className="complete-chip"><i /> {tr("مكتمل")}</span> : null}</div><label>{tr("عنوان الصفحة")} <span>*</span><input value={valueTitle} onChange={(event) => onTitle(event.target.value)} placeholder={locale === "ar" ? tr("أدخل عنوان الصفحة") : "Enter page title"} /></label><label>{tr("الوصف المختصر")} <span>*</span><textarea value={valueSummary} onChange={(event) => onSummary(event.target.value)} rows={4} placeholder={locale === "ar" ? tr("اكتب وصفًا واضحًا...") : "Write a clear summary..."} /></label><div className="character-count">{valueTitle.length} / 70 {locale === "ar" ? tr("حرفًا") : "characters"}</div></section>;
}

function TranslationStatus({ locale, title, summary }: { locale: string; title: string; summary: string }) {
  const complete = Boolean(title.trim() && summary.trim());
  return <div className="translation-status"><div className="status-top"><span>{locale === "ar" ? tr("العربية") : "English"}</span><strong>{complete ? tr("مكتمل") : tr("ناقص")}</strong></div><div className="progress-track"><i style={{ width: complete ? "100%" : "25%" }} /></div><small>{complete ? tr("العنوان والوصف متوفران") : tr("أضف العنوان والوصف لاستكمال الترجمة")}</small></div>;
}
