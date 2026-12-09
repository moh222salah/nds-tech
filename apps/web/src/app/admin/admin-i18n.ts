export type AdminLocale = "ar" | "en";

type Dict = {
  nav: Record<string, string>;
  groups: Record<string, string>;
  desc: Record<string, string>;
  ui: Record<string, string>;
};

const ar: Dict = {
  nav: {
    overview: "نظرة عامة", appearance: "مظهر الواجهة", pages: "الصفحات والمحتوى", navigation: "القوائم والتذييل", services: "الخدمات والحلول",
    industries: "القطاعات", projects: "المشروعات ودراسات الحالة", news: "الأخبار والمقالات", media: "مكتبة الوسائط",
    leads: "النماذج والعملاء المحتملون", trials: "التجارب المجانية", seo: "تحسين الـ SEO والظهور الرقمي", markets: "الأسواق واللغات",
    users: "المستخدمون والصلاحيات", publishing: "النشر والإصدارات", activity: "سجل النشاط", security: "أمان الحساب",
    pipeline: "مسار المبيعات", contacts: "دليل العملاء", reports: "التقارير والتحليلات", calendar: "تقويم المحتوى", health: "حالة الموقع والتكاملات"
  },
  groups: {
    "مساحة العمل": "مساحة العمل", "إدارة المحتوى": "إدارة المحتوى",
    "التسويق والنمو": "التسويق والنمو", "إعدادات النظام": "إعدادات النظام"
  },
  desc: {
    overview: "تابع أداء الموقع والمحتوى والنشر من مساحة عمل واحدة.",
    appearance: "الخلفية والنصوص والخطوط والألوان مع معاينة حية.",
    pages: "تحكم في أقسام الموقع العام ومحتواه بالعربية والإنجليزية.",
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
    health: "تأكد أن الموقع وخدمة البيانات وبيانات التواصل سليمة."
  },
  ui: {
    closeMenu: "إغلاق القائمة", openMenu: "فتح القائمة", mainSite: "الموقع الرئيسي", marketsLine: "السعودية · مصر",
    search: "ابحث في لوحة التحكم", searchMenu: "ابحث في القائمة", mainMenu: "القائمة الرئيسية",
    noResults: "لا توجد نتائج مطابقة.", authorized: "حساب مصرّح", controlPanel: "لوحة التحكم",
    verifiedSession: "جلسة موثقة", openSite: "فتح الموقع", signOut: "تسجيل الخروج",
    previewSite: "معاينة الموقع", close: "إغلاق", switchLang: "English", newContent: "إنشاء محتوى جديد"
  }
};

const en: Dict = {
  nav: {
    overview: "Overview", appearance: "Site appearance", pages: "Pages & content", navigation: "Menus & footer", services: "Services & solutions",
    industries: "Industries", projects: "Projects & case studies", news: "News & articles", media: "Media library",
    leads: "Forms & leads", trials: "Free trials", seo: "SEO Optimization & Digital Visibility", markets: "Markets & languages",
    users: "Users & permissions", publishing: "Publishing & versions", activity: "Activity log", security: "Account security",
    pipeline: "Sales pipeline", contacts: "Contacts directory", reports: "Reports & analytics", calendar: "Content calendar", health: "Site health"
  },
  groups: {
    "مساحة العمل": "Workspace", "إدارة المحتوى": "Content management",
    "التسويق والنمو": "Marketing & growth", "إعدادات النظام": "System settings"
  },
  desc: {
    overview: "Track site performance, content and publishing from one workspace.",
    appearance: "Background, texts, fonts and colors with a live preview.",
    pages: "Manage the public site sections and content in Arabic and English.",
    navigation: "Control header links, menus, the footer and calls to action.",
    services: "Manage the services, solutions and digital products shown on the site.",
    industries: "Organize the industries and sectors NDS Technology serves.",
    projects: "Showcase approved projects, case studies and results.",
    news: "Manage news, articles, announcements and categories.",
    media: "Organize images, files, alt text and usage rights.",
    leads: "Review contact messages, service requests and leads.",
    trials: "Track free trials: extend, suspend or confirm payment.",
    seo: "Analyze search visibility, refine titles and descriptions, and manage redirects in one place.",
    markets: "Manage Saudi Arabia and Egypt settings and the languages for each market.",
    users: "Manage team accounts, roles and access scopes.",
    publishing: "Follow the review and publishing cycle, schedules and previous versions.",
    activity: "Review the actions and edits made on the site.",
    security: "Turn on two-step verification to protect your account.",
    pipeline: "Follow every request from first contact to conversion.",
    contacts: "A profile per contact with their requests and ways to reach them.",
    reports: "Analyze requests by period, market, service and source.",
    calendar: "Plan publishing and track what is scheduled and live.",
    health: "Make sure the site, data service and contact details are in order."
  },
  ui: {
    closeMenu: "Close menu", openMenu: "Open menu", mainSite: "Main site", marketsLine: "Saudi Arabia · Egypt",
    search: "Search the control center", searchMenu: "Search the menu", mainMenu: "Main menu",
    noResults: "No matching results.", authorized: "Authorized account", controlPanel: "Control panel",
    verifiedSession: "Verified session", openSite: "Open site", signOut: "Sign out",
    previewSite: "Preview site", close: "Close", switchLang: "العربية", newContent: "New content"
  }
};

export const adminText: Record<AdminLocale, Dict> = { ar, en };

export const overviewText: Record<AdminLocale, Record<string, string>> = {
  ar: {
    welcome: "مرحبًا بك في مركز تحكم NDS", welcomeSub: "كل ما تحتاجه لإدارة حضور NDS Technology الرقمي — في مكان واحد.",
    siteOverview: "نظرة عامة على الموقع", liveIndicators: "مؤشرات مباشرة من قاعدة بيانات الموقع.",
    updating: "جارٍ تحديث البيانات", updateFailed: "تعذر تحديث البيانات", liveData: "بيانات تشغيلية مباشرة",
    totalPages: "إجمالي الصفحات", published: "منشور", drafts: "مسودات", noView: "لا توجد صلاحية عرض",
    pendingReview: "بانتظار المراجعة", contentWord: "المحتوى", pagesAndContent: "الصفحات والمحتوى",
    contactRequests: "طلبات التواصل", newCount: "جديد", translationCompletion: "اكتمال الترجمة", arAndEn: "العربية والإنجليزية",
    healthTitle: "صحة المحتوى والترجمة", healthSub: "حالة السجلات المحفوظة فعليًا.", manageContent: "إدارة المحتوى ←",
    complete: "مكتمل", publishedPages: "صفحات منشورة", publishedContent: "محتوى منشور",
    upcomingTitle: "قائمة النشر القادمة", upcomingSub: "المحتوى الذي تم تحديد موعد نشره.", viewAll: "عرض الكل ←",
    activityTitle: "آخر الأنشطة", activitySub: "آخر العمليات المسجلة في سجل التدقيق.", activityLog: "سجل النشاط ←",
    quickTitle: "إجراءات سريعة", quickSub: "ابدأ المهمة التالية مباشرة.",
    loadError: "تعذر تحميل مؤشرات لوحة التحكم.", loadErrorShort: "تعذر تحميل المؤشرات.",
    loading: "جارٍ التحميل...", noDate: "موعد غير محدد", scheduledBadge: "مجدول", noScheduled: "لا توجد عناصر مجدولة حاليًا.",
    noActivity: "لا توجد أنشطة متاحة أو لا تملك صلاحية عرض السجل.", systemActor: "النظام",
    qaPagesTitle: "إنشاء صفحة جديدة", qaPagesSub: "صفحة بمحتوى عربي وإنجليزي", qaMediaTitle: "رفع وسائط", qaMediaSub: "إضافة صور وملفات للمكتبة",
    qaLeadsTitle: "مراجعة طلبات التواصل", qaLeadsSub: "متابعة العملاء المحتملين"
  },
  en: {
    welcome: "Welcome to the NDS control center", welcomeSub: "Everything you need to manage NDS Technology's digital presence — in one place.",
    siteOverview: "Site overview", liveIndicators: "Live indicators from the site database.",
    updating: "Updating data", updateFailed: "Could not update data", liveData: "Live operational data",
    totalPages: "Total pages", published: "Published", drafts: "Drafts", noView: "No view permission",
    pendingReview: "Pending review", contentWord: "Content", pagesAndContent: "Pages and content",
    contactRequests: "Contact requests", newCount: "New", translationCompletion: "Translation completion", arAndEn: "Arabic and English",
    healthTitle: "Content and translation health", healthSub: "Status of the records actually saved.", manageContent: "Manage content →",
    complete: "Complete", publishedPages: "Published pages", publishedContent: "Published content",
    upcomingTitle: "Upcoming publishing queue", upcomingSub: "Content with a scheduled publish time.", viewAll: "View all →",
    activityTitle: "Recent activity", activitySub: "The latest operations recorded in the audit log.", activityLog: "Activity log →",
    quickTitle: "Quick actions", quickSub: "Start your next task right away.",
    loadError: "Could not load the dashboard indicators.", loadErrorShort: "Could not load the indicators.",
    loading: "Loading...", noDate: "No date set", scheduledBadge: "Scheduled", noScheduled: "No scheduled items right now.",
    noActivity: "No activity available, or you do not have permission to view the log.", systemActor: "System",
    qaPagesTitle: "Create a new page", qaPagesSub: "A page with Arabic and English content", qaMediaTitle: "Upload media", qaMediaSub: "Add images and files to the library",
    qaLeadsTitle: "Review contact requests", qaLeadsSub: "Follow up on leads"
  }
};
