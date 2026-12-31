export type Loc = "ar" | "en";
export type Item = { title: string; body: string };
/** What is saved: only the parts an admin changed. */
export type Stored = { eyebrow?: string; title?: string; body?: string; items?: Item[] };
/** What the editor works with: every part filled (saved value or built-in default). */
export type Block = { eyebrow: string; title: string; body?: string; items: Item[] };

export const MAX_ITEMS = 12;

const clip = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "";

/** Cleans anything coming from the database or the editor; returns null when nothing is left. */
export function cleanBlock(raw: unknown): Stored | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const eyebrow = clip(record.eyebrow, 80);
  const title = clip(record.title, 200);
  const body = clip(record.body, 1200);
  const items = Array.isArray(record.items)
    ? record.items.slice(0, MAX_ITEMS).map((item) => ({
        title: clip((item as { title?: unknown } | null)?.title, 120),
        body: clip((item as { body?: unknown } | null)?.body, 600)
      })).filter((item) => item.title || item.body)
    : [];
  if (!eyebrow && !title && !body && items.length === 0) return null;
  const out: Stored = {};
  if (eyebrow) out.eyebrow = eyebrow;
  if (title) out.title = title;
  if (body) out.body = body;
  if (items.length) out.items = items;
  return out;
}

/** Public site: the saved content of one section from site_settings, or undefined to keep the built-in text. */
export function sectionContent(settings: unknown, key: string): Stored | undefined {
  const sections = (settings as { sections?: unknown } | null | undefined)?.sections;
  if (!sections || typeof sections !== "object" || Array.isArray(sections)) return undefined;
  return cleanBlock((sections as Record<string, unknown>)[key]) ?? undefined;
}

export type SectionDef = {
  key: string;
  anchor: string;
  icon: string;
  wired: boolean;
  name: Record<Loc, string>;
  note: Record<Loc, string>;
};

/** Every section of the public home page, in page order. wired = editable from the dashboard. */
export const SECTIONS: SectionDef[] = [
  { key: "header", anchor: "", icon: "menu", wired: false, name: { ar: "الهيدر والقائمة", en: "Header & menu" }, note: { ar: "تُدار من تبويب «القوائم والتذييل».", en: "Managed from the “Menus & footer” tab." } },
  { key: "hero", anchor: "top", icon: "sparkles", wired: false, name: { ar: "الهيرو", en: "Hero" }, note: { ar: "يُدار من قسم «مظهر الواجهة».", en: "Managed from the “Site appearance” section." } },
  { key: "about", anchor: "about", icon: "file", wired: true, name: { ar: "التحول الرقمي: الرؤية والرسالة", en: "Digital transformation: vision & mission" }, note: { ar: "الدفعة 2.", en: "Batch 2." } },
  { key: "erp", anchor: "erp-demo", icon: "layers", wired: true, name: { ar: "حلول ERP", en: "ERP solutions" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "solutions", anchor: "solutions", icon: "grid", wired: true, name: { ar: "منظومة الحلول", en: "Solutions grid" }, note: { ar: "الدفعة 2.", en: "Batch 2." } },
  { key: "pos", anchor: "pos", icon: "inbox", wired: true, name: { ar: "نظام نقاط البيع", en: "Point of sale" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "why", anchor: "why", icon: "check", wired: true, name: { ar: "لماذا NDS", en: "Why NDS" }, note: { ar: "", en: "" } },
  { key: "journey", anchor: "", icon: "calendar", wired: true, name: { ar: "من فهم النشاط إلى الدعم", en: "Understanding to support" }, note: { ar: "", en: "" } },
  { key: "stories", anchor: "stories", icon: "briefcase", wired: true, name: { ar: "قصص النجاح", en: "Success stories" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "clients", anchor: "clients", icon: "users", wired: true, name: { ar: "العملاء", en: "Clients" }, note: { ar: "الدفعة 3 (مع الشعارات).", en: "Batch 3 (with logos)." } },
  { key: "sectors", anchor: "sectors", icon: "building", wired: false, name: { ar: "القطاعات", en: "Industries" }, note: { ar: "الدفعة 2.", en: "Batch 2." } },
  { key: "certifications", anchor: "certifications", icon: "shield", wired: true, name: { ar: "الشهادات والامتثال", en: "Certifications" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "apps", anchor: "", icon: "upload", wired: true, name: { ar: "تطبيقات الجوال", en: "Mobile apps" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "faq", anchor: "faq", icon: "news", wired: true, name: { ar: "الأسئلة الشائعة", en: "FAQ" }, note: { ar: "الدفعة 2.", en: "Batch 2." } },
  { key: "finale", anchor: "", icon: "send", wired: false, name: { ar: "بطاقات الأسواق والتواصل", en: "Market cards" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "contact", anchor: "contact", icon: "edit", wired: true, name: { ar: "نموذج التواصل", en: "Contact form" }, note: { ar: "الدفعة 3.", en: "Batch 3." } },
  { key: "footer", anchor: "", icon: "link", wired: false, name: { ar: "الفوتر", en: "Footer" }, note: { ar: "الدفعة 3.", en: "Batch 3." } }
];

/** Built-in text of every editable section: what visitors see until an override is saved. */
export const DEFAULTS: Record<string, Record<Loc, Block>> = {
  why: {
    ar: {
      eyebrow: "لماذا NDS",
      title: "شريك لنمو أعمالك، لا مجرد مورّد نظام",
      items: [
        { title: "شريك لنمو أعمالك", body: "نجمع بين العمق الفني وفهم بيئة الأعمال المحلية لنقدم حلولًا رقمية تصنع فارقًا حقيقيًا ومستدامًا." },
        { title: "تصميم وامتثال", body: "واجهات مصممة للمستخدم العربي، وأنظمة تدعم العربية وتتوافق مع متطلبات الفوترة الإلكترونية واللوائح المحلية." },
        { title: "حلول مخصصة لقطاعك", body: "أنظمة ERP مرنة تناسب التصنيع والمقاولات والتجزئة والرعاية الصحية وغيرها من الأنشطة." },
        { title: "أمان واستضافة محلية", body: "بنية تقنية آمنة تساعد على حماية بيانات شركتك والحفاظ على خصوصيتها واستمرارية أعمالك." },
        { title: "شراكة ودعم فني مستمر", body: "تدريب احترافي ودعم فني متخصص ومتابعة مستمرة لضمان كفاءة تشغيل الأنظمة." }
      ]
    },
    en: {
      eyebrow: "WHY NDS",
      title: "A partner for your growth, not just a system vendor",
      items: [
        { title: "A partner for growth", body: "Technical depth combined with local business understanding, for solutions that make a lasting difference." },
        { title: "Design and compliance", body: "Interfaces designed for Arabic users and systems aligned with local e-invoicing rules and regulations." },
        { title: "Fitted to your industry", body: "Flexible ERP for manufacturing, construction, retail, healthcare and more." },
        { title: "Security and local hosting", body: "Secure infrastructure that helps protect your data, privacy and business continuity." },
        { title: "Continuous support", body: "Professional training, specialist support and follow-up to keep systems running well." }
      ]
    }
  },
  journey: {
    ar: {
      eyebrow: "طريقة عملنا",
      title: "من فهم النشاط إلى الدعم والتطوير",
      items: [
        { title: "فهم النشاط", body: "ندرس العمليات والأهداف والتحديات قبل اقتراح أي نظام." },
        { title: "تصميم الحل", body: "نحدد الأنظمة والوحدات والتكاملات المناسبة لاحتياجاتك." },
        { title: "التطبيق والتهيئة", body: "نضبط الصلاحيات ومسارات العمل والبيانات ونساند الفريق." },
        { title: "الدعم والتطوير", body: "نتابع احتياجات التحديث والتحسين المستمر مع نمو الأعمال." }
      ]
    },
    en: {
      eyebrow: "HOW WE WORK",
      title: "From understanding to continuous support",
      items: [
        { title: "Understand", body: "We study your operations, goals and challenges before proposing any system." },
        { title: "Design", body: "We choose the systems, modules and integrations that fit your needs." },
        { title: "Implement", body: "We set up permissions, workflows and data, and support your team." },
        { title: "Support & evolve", body: "We keep improving the system as your business grows." }
      ]
    }
  }
};

/** Sections whose number of items is fixed (only the texts are editable). */
export const FIXED_ITEMS = ["about", "solutions", "erp", "apps", "contact"];

DEFAULTS.about = {
  ar: {
    eyebrow: "من التحديات إلى النتائج",
    title: "التحول الرقمي يبدأ من فهم طريقة عمل شركتك",
    body: "لا تحتاج كل شركة إلى النظام نفسه. نبدأ بتحليل دورة العمل وتحديد نقاط التعطل والفرص، ثم نختار الأدوات ونهيئها بما يتوافق مع فريقك، لتعمل المحاسبة والمخزون والموارد البشرية والمبيعات والتفتيش الميداني داخل منظومة واضحة ومترابطة وقابلة للتوسع.",
    items: [
      { title: "رؤيتنا", body: "أن نكون الشركة التي تلجأ إليها المؤسسات عندما تبحث عن حلول لا تواكب التطور فقط، بل تصنعه." },
      { title: "رسالتنا", body: "تبسيط التحول الرقمي وجعله في متناول الجميع، قابلًا للتنفيذ وفعّالًا بصدق." }
    ]
  },
  en: {
    eyebrow: "FROM CHALLENGES TO RESULTS",
    title: "Digital transformation starts with how your company works",
    body: "No two companies need the same system. We map your workflow, find the bottlenecks and opportunities, then configure the right tools around your team, so finance, stock, HR, sales and field inspection work as one connected system that grows with you.",
    items: [
      { title: "Our vision", body: "To be the company organisations turn to for solutions that do more than keep up with progress: they shape it." },
      { title: "Our mission", body: "To simplify digital transformation and make it accessible, achievable and genuinely effective." }
    ]
  }
};

DEFAULTS.solutions = {
  ar: {
    eyebrow: "منظومة الحلول الرقمية",
    title: "كل ما تحتاجه أعمالك في منظومة واحدة",
    items: [
      { title: "أنظمة ERP للمؤسسات", body: "نظام واحد يربط الحسابات والمخزون والمبيعات والموارد البشرية." },
      { title: "تطبيقات الجوال", body: "تطبيقات تخدم العملاء وفرق العمل أينما كانوا." },
      { title: "تطوير المواقع وتجربة UI/UX", body: "مواقع ومنصات ومتاجر سريعة وقابلة للتوسع." },
      { title: "CRM والأتمتة", body: "متابعة العملاء وأتمتة الخطوات المتكررة بين الإدارات." },
      { title: "السحابة والبنية التحتية", body: "استضافة وتكامل وحماية تحافظ على استمرارية العمل." },
      { title: "استشارات التحول الرقمي", body: "تقييم العمليات ووضع خارطة طريق تقنية، مع أتمتة العمليات وتكامل الأنظمة والفوترة الإلكترونية." },
      { title: "برنامج الفحص والتفتيش", body: "برنامج للفحص والتفتيش الميداني مرتبط بأنظمة الشركة." },
      { title: "المتاجر الإلكترونية", body: "متاجر إلكترونية متصلة بنظام ERP للمخزون والمبيعات." }
    ]
  },
  en: {
    eyebrow: "DIGITAL SOLUTIONS ECOSYSTEM",
    title: "Everything your business needs, connected",
    items: [
      { title: "Enterprise ERP", body: "One system connecting finance, stock, sales and people." },
      { title: "Mobile Applications", body: "Apps that serve customers and field teams wherever they are." },
      { title: "Web Development & UI/UX", body: "Fast, scalable websites, platforms and online stores." },
      { title: "CRM & Automation", body: "Follow every customer and automate repeated steps between teams." },
      { title: "Cloud & Infrastructure", body: "Hosting, integration and security that keep work running." },
      { title: "Transformation Consulting", body: "Process assessment and a technology roadmap, with automation, system integration and e-invoicing." },
      { title: "Inspection Software", body: "Field inspection software connected to your company systems." },
      { title: "Online Stores", body: "Online stores connected to your ERP for stock and sales." }
    ]
  }
};

DEFAULTS.faq = {
  ar: {
    eyebrow: "الأسئلة الشائعة",
    title: "عندك سؤال؟ عندنا الإجابة",
    items: [
      { title: "ما خدمات تطوير البرمجيات التي تقدمونها؟", body: "حلول برمجية متكاملة تشمل أنظمة تخطيط موارد المؤسسات وتطوير المواقع الإلكترونية وتطبيقات الهواتف المحمولة بما يتناسب مع احتياجات أعمالكم." },
      { title: "ما أنظمة ERP التي تعملون بها؟", body: "ERPNext وERP Circle، مع التخصيص والتكامل والتدريب والدعم." },
      { title: "هل تدعم الأنظمة الفوترة الإلكترونية؟", body: "نعم، مع الربط والتكامل وفق متطلبات هيئة الزكاة والضريبة والجمارك." },
      { title: "أين تقع مكاتبكم؟", body: "في الرياض بالمملكة العربية السعودية، وفي الشيخ زايد بالجيزة في مصر." }
    ]
  },
  en: {
    eyebrow: "FAQ",
    title: "Questions, answered",
    items: [
      { title: "Which software development services do you offer?", body: "Complete software solutions including ERP systems, websites and mobile applications, shaped around your business needs." },
      { title: "Which ERP systems do you work with?", body: "ERPNext and ERP Circle, with customisation, integration, training and support." },
      { title: "Do the systems support e-invoicing?", body: "Yes, with integration according to ZATCA requirements." },
      { title: "Where are your offices?", body: "In Riyadh, Saudi Arabia, and in Sheikh Zayed, Giza, Egypt." }
    ]
  }
};

const head = (eyebrow: string, title: string, body?: string, items: Item[] = []): Block => ({ eyebrow, title, ...(body !== undefined ? { body } : {}), items });

DEFAULTS.erp = {
  ar: head("ERPNext · ERP Circle · شاهد النظام وهو يعمل", "حلول ERP لإدارة الموارد", "شاهد وحدات النظام من الداخل: تنقل بين الشاشات واضغط على أي شاشة لتكبيرها."),
  en: head("ERPNext · ERP Circle · SEE IT IN ACTION", "ERP solutions for resource management", "See the system modules from the inside. Move between the screens and press any one to enlarge it.")
};
DEFAULTS.pos = {
  ar: head("نقاط البيع", "نظام نقاط البيع الذي يبيع بسرعة ويحاسب بدقة", "من الكاشير إلى المخزن إلى الحسابات في منظومة واحدة، لكل فروعك.", [
    { title: "كاشير بسيط وسريع", body: "واجهة واضحة تختصر خطوات البيع على فريقك." },
    { title: "فروع متصلة بالمخزون", body: "كل عملية بيع تحدّث المخزون والحسابات داخل نظام ERP نفسه." },
    { title: "فوترة إلكترونية", body: "فواتير متوافقة مع متطلبات الفوترة الإلكترونية في سوقك." },
    { title: "تقارير لحظية", body: "مبيعات الفروع والورديات في لوحة واحدة." }
  ]),
  en: head("Point of sale", "The point of sale that sells fast and accounts precisely", "From cashier to stockroom to accounts in one system, across all your branches.", [
    { title: "Simple, fast checkout", body: "A clear interface that shortens every sale for your team." },
    { title: "Branches tied to stock", body: "Every sale updates inventory and accounts inside the same ERP." },
    { title: "E-invoicing", body: "Invoices that meet the e-invoicing requirements of your market." },
    { title: "Live reports", body: "Branch and shift sales in one dashboard." }
  ])
};
DEFAULTS.stories = {
  ar: head("قصص النجاح", "كيف تتحول تحديات الشركات إلى نتائج؟", undefined, [
    { title: "المحاماة · الرياض | تنظيم القضايا والجلسات بنظام Circles Law", body: "متابعة أدق للجلسات وأعباء إدارية أقل." },
    { title: "المقاولات | ربط مواقع المشاريع بنظام التفتيش والـ ERP", body: "دورة أقصر لإصدار مستخلصات المشاريع." },
    { title: "التصنيع | تتبع خطوط الإنتاج والفوترة الإلكترونية", body: "رؤية موحدة من أمر التشغيل حتى الفاتورة." }
  ]),
  en: head("SUCCESS STORIES", "How business challenges turn into results", undefined, [
    { title: "Legal · Riyadh | Cases and hearings organised with Circles Law", body: "Closer hearing follow-up with less administrative work." },
    { title: "Construction | Project sites connected to inspection and ERP", body: "A shorter cycle for issuing project progress bills." },
    { title: "Manufacturing | Production line tracking and e-invoicing", body: "One view from work order to invoice." }
  ])
};
DEFAULTS.clients = {
  ar: head("ثقة العملاء", "عملاء يثقون بنا", "نعمل مع شركات من قطاعات متعددة، من التصنيع والمقاولات إلى المطاعم والرعاية الصحية."),
  en: head("Client trust", "Clients who trust us", "We work with companies across many sectors, from manufacturing and contracting to restaurants and healthcare.")
};
DEFAULTS.certifications = {
  ar: head("الامتثال والثقة", "شهادات وامتثال موثوقة عالميًا، معتمدة محليًا", "أنظمتنا تلتزم بمتطلبات الجهات التنظيمية في السوق الذي تعمل فيه، فتركّز أنت على نشاطك."),
  en: head("Compliance & trust", "Globally trusted compliance, locally certified", "Our systems follow the regulatory requirements of the market you operate in, so you can focus on your business.")
};
DEFAULTS.apps = {
  ar: head("iOS · Android", "نقرّب أعمالك من عملائك", "تطبيقات أصلية ومتعددة المنصات تسهّل تقديم الخدمات ومتابعة العمليات من أي مكان، مربوطة بنظام ERP الخاص بك."),
  en: head("iOS · Android", "Bring your business closer to customers", "Native and cross-platform apps to deliver services and follow operations from anywhere, connected to your ERP.")
};
DEFAULTS.contact = {
  ar: head("تواصل معنا", "لنبدأ في تطوير فكرتك.", "أخبرنا عن احتياجك، وسيتواصل معك الفريق المختص."),
  en: head("GET IN TOUCH", "Let's move your idea forward.", "Tell us what you are looking to achieve and the right team will get back to you.")
};

/** Short editing instructions shown above sections whose fields need explaining. */
export const HINTS: Record<string, Record<Loc, string>> = {
  stories: { ar: "عنوان القصة يُكتب هكذا: القطاع | العنوان", en: "Write each story title as: Sector | Title" },
  clients: { ar: "أضف عنصرًا لكل عميل: العنوان = اسم العميل، والوصف = مسار الشعار (اختياري) مثل /clients/name.png", en: "One item per client: title = client name, description = optional logo path such as /clients/name.png" },
  certifications: { ar: "العناصر هنا شهادات إضافية تظهر بعد بطاقات الامتثال الأساسية. أضف الشهادات الحقيقية فقط.", en: "Items are extra certificates shown after the built-in compliance cards. Add real ones only." }
};
