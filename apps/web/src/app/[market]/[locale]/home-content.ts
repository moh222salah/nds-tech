import type { LocaleCode, MarketCode } from "@/lib/content-api";

export type Text = Record<LocaleCode, string>;

export const homeNav: Array<{ href: string; label: Text }> = [
  { href: "#erp-demo", label: { ar: "حلول ERP", en: "ERP" } },
  { href: "#solutions", label: { ar: "الخدمات", en: "Services" } },
  { href: "#sectors", label: { ar: "القطاعات", en: "Industries" } },
  { href: "#why", label: { ar: "لماذا NDS", en: "Why NDS" } },
  { href: "#contact", label: { ar: "تواصل معنا", en: "Contact" } }
];

/** Technologies and compliance topics named in the project brief, per market. */
export const ticker: Record<MarketCode, string[]> = {
  sa: ["ERPNext", "ZATCA", "VAT", "CRM", "iOS", "Android", "Cloud", "Automation", "Data"],
  eg: ["ERPNext", "ETA", "VAT", "CRM", "iOS", "Android", "Cloud", "Automation", "Data"]
};

export const solutions: Array<{ id: string; title: Text; tags: string; body: Text; points: Record<LocaleCode, string[]> }> = [
  {
    id: "erp",
    title: { ar: "أنظمة ERP للمؤسسات", en: "Enterprise ERP" },
    tags: "ERPNext · ERP Circle · Automation",
    body: { ar: "نظام واحد يربط الحسابات والمخزون والمبيعات والموارد البشرية.", en: "One system connecting finance, stock, sales and people." },
    points: { ar: ["تحليل العمليات", "التخصيص والتكامل", "التدريب والدعم"], en: ["Process analysis", "Customisation and integration", "Training and support"] }
  },
  {
    id: "mobile",
    title: { ar: "تطبيقات الجوال", en: "Mobile Applications" },
    tags: "iOS · Android · Cross-platform",
    body: { ar: "تطبيقات تخدم العملاء وفرق العمل أينما كانوا.", en: "Apps that serve customers and field teams wherever they are." },
    points: { ar: ["تجربة استخدام واضحة", "ربط مع أنظمة الشركة", "النشر على المتاجر"], en: ["Clear user experience", "Connected to company systems", "Store publishing"] }
  },
  {
    id: "web",
    title: { ar: "تطوير المواقع وتجربة UI/UX", en: "Web Development & UI/UX" },
    tags: "Corporate · E-commerce · Platforms",
    body: { ar: "مواقع ومنصات ومتاجر سريعة وقابلة للتوسع.", en: "Fast, scalable websites, platforms and online stores." },
    points: { ar: ["مواقع مؤسسية", "متاجر إلكترونية", "منصات ويب مخصصة"], en: ["Corporate websites", "Online stores", "Custom web platforms"] }
  },
  {
    id: "crm",
    title: { ar: "CRM والأتمتة", en: "CRM & Automation" },
    tags: "Customer experience · Workflows",
    body: { ar: "متابعة العملاء وأتمتة الخطوات المتكررة بين الإدارات.", en: "Follow every customer and automate repeated steps between teams." },
    points: { ar: ["مسار المبيعات", "تنبيهات وموافقات", "تقارير المتابعة"], en: ["Sales pipeline", "Alerts and approvals", "Follow-up reporting"] }
  },
  {
    id: "cloud",
    title: { ar: "السحابة والبنية التحتية", en: "Cloud & Infrastructure" },
    tags: "Hosting · Integration · Security",
    body: { ar: "استضافة وتكامل وحماية تحافظ على استمرارية العمل.", en: "Hosting, integration and security that keep work running." },
    points: { ar: ["الاستضافة والنشر", "النسخ الاحتياطي", "الصلاحيات والحماية"], en: ["Hosting and deployment", "Backups", "Access control and hardening"] }
  },
  {
    id: "transformation",
    title: { ar: "استشارات التحول الرقمي", en: "Transformation Consulting" },
    tags: "Consulting · Data · Strategy",
    body: { ar: "تقييم العمليات ووضع خارطة طريق تقنية، مع أتمتة العمليات وتكامل الأنظمة والفوترة الإلكترونية.", en: "Process assessment and a technology roadmap, with automation, system integration and e-invoicing." },
    points: { ar: ["تقييم الوضع الحالي", "خارطة طريق", "لوحات متابعة"], en: ["Current-state assessment", "Roadmap", "Management dashboards"] }
  },
  {
    id: "inspection",
    title: { ar: "برنامج الفحص والتفتيش", en: "Inspection Software" },
    tags: "Inspection · Field teams",
    body: { ar: "برنامج للفحص والتفتيش الميداني مرتبط بأنظمة الشركة.", en: "Field inspection software connected to your company systems." },
    points: { ar: ["فرق ميدانية", "تقارير الفحص", "الربط مع ERP"], en: ["Field teams", "Inspection reports", "ERP integration"] }
  },
  {
    id: "commerce",
    title: { ar: "المتاجر الإلكترونية", en: "Online Stores" },
    tags: "E-commerce · ERP · API",
    body: { ar: "متاجر إلكترونية متصلة بنظام ERP للمخزون والمبيعات.", en: "Online stores connected to your ERP for stock and sales." },
    points: { ar: ["إدارة المنتجات", "ربط المخزون", "تكامل API"], en: ["Product management", "Stock sync", "API integration"] }
  }
];

export const sectors: Array<{ id: string; name: Text; challenges: Record<LocaleCode, string[]>; modules: Record<LocaleCode, string[]> }> = [
  {
    id: "manufacturing", name: { ar: "التصنيع", en: "Manufacturing" },
    challenges: { ar: ["تخطيط الخامات", "تكلفة المنتج", "متابعة أوامر التشغيل"], en: ["Material planning", "Product costing", "Tracking work orders"] },
    modules: { ar: ["التصنيع", "المخزون", "المشتريات", "الحسابات"], en: ["Manufacturing", "Inventory", "Purchasing", "Finance"] }
  },
  {
    id: "construction", name: { ar: "المقاولات", en: "Construction" },
    challenges: { ar: ["تكلفة كل مشروع", "المستخلصات", "عهد المواقع"], en: ["Cost per project", "Progress billing", "Site custody"] },
    modules: { ar: ["المشروعات", "المشتريات", "الحسابات", "الموارد البشرية"], en: ["Projects", "Purchasing", "Finance", "HR"] }
  },
  {
    id: "retail", name: { ar: "التجزئة والتوزيع", en: "Retail & Distribution" },
    challenges: { ar: ["مخزون الفروع", "التسعير والعروض", "تحصيل العملاء"], en: ["Branch stock", "Pricing and offers", "Collections"] },
    modules: { ar: ["نقاط البيع", "المخزون", "المبيعات", "CRM"], en: ["Point of sale", "Inventory", "Sales", "CRM"] }
  },
  {
    id: "ecommerce", name: { ar: "التجارة الإلكترونية", en: "E-commerce" },
    challenges: { ar: ["مزامنة المخزون", "تنفيذ الطلبات", "تحصيل المدفوعات"], en: ["Stock sync", "Order fulfilment", "Payment collection"] },
    modules: { ar: ["المتجر", "المخزون", "المبيعات", "الحسابات"], en: ["Online store", "Inventory", "Sales", "Finance"] }
  },
  {
    id: "logistics", name: { ar: "اللوجستيات", en: "Logistics" },
    challenges: { ar: ["تتبع الشحنات", "تشغيل الأسطول", "ربحية الرحلة"], en: ["Shipment tracking", "Fleet operations", "Trip profitability"] },
    modules: { ar: ["المخزون", "الأصول", "الحسابات", "التكاملات"], en: ["Inventory", "Assets", "Finance", "Integrations"] }
  },
  {
    id: "healthcare", name: { ar: "الرعاية الصحية", en: "Healthcare" },
    challenges: { ar: ["مواعيد المرضى", "صلاحية المستلزمات", "الفوترة"], en: ["Patient appointments", "Supply expiry", "Billing"] },
    modules: { ar: ["المواعيد", "المخزون", "الحسابات", "الموارد البشرية"], en: ["Appointments", "Inventory", "Finance", "HR"] }
  },
  {
    id: "restaurants", name: { ar: "المطاعم والضيافة", en: "Restaurants & Hospitality" },
    challenges: { ar: ["سرعة الطلبات", "هدر الخامات", "تعدد الفروع"], en: ["Order speed", "Ingredient waste", "Multiple branches"] },
    modules: { ar: ["نقاط البيع", "الوصفات", "المخزون", "المشتريات"], en: ["Point of sale", "Recipes", "Inventory", "Purchasing"] }
  },
  {
    id: "optical", name: { ar: "البصريات", en: "Optical Retail" },
    challenges: { ar: ["مقاسات العملاء", "طلبات المعمل", "تنوع الأصناف"], en: ["Customer prescriptions", "Lab orders", "Large item variety"] },
    modules: { ar: ["نقاط البيع", "المخزون", "CRM", "الحسابات"], en: ["Point of sale", "Inventory", "CRM", "Finance"] }
  },
  {
    id: "legal", name: { ar: "الخدمات القانونية", en: "Legal Services" },
    challenges: { ar: ["متابعة القضايا", "المواعيد النهائية", "ساعات العمل"], en: ["Case follow-up", "Deadlines", "Billable hours"] },
    modules: { ar: ["إدارة القضايا", "المهام", "CRM", "الفوترة"], en: ["Case management", "Tasks", "CRM", "Billing"] }
  },
  {
    id: "enterprise", name: { ar: "الشركات الناشئة والكبرى", en: "Startups & Enterprises" },
    challenges: { ar: ["أنظمة متفرقة", "التوسع", "رؤية الإدارة"], en: ["Disconnected tools", "Scaling", "Management visibility"] },
    modules: { ar: ["ERP", "CRM", "التكاملات", "لوحات المتابعة"], en: ["ERP", "CRM", "Integrations", "Dashboards"] }
  }
];

export const journey: Array<{ title: Text; body: Text }> = [
  { title: { ar: "فهم النشاط", en: "Understand" }, body: { ar: "ندرس العمليات والأهداف والتحديات قبل اقتراح أي نظام.", en: "We study your operations, goals and challenges before proposing any system." } },
  { title: { ar: "تصميم الحل", en: "Design" }, body: { ar: "نحدد الأنظمة والوحدات والتكاملات المناسبة لاحتياجاتك.", en: "We choose the systems, modules and integrations that fit your needs." } },
  { title: { ar: "التطبيق والتهيئة", en: "Implement" }, body: { ar: "نضبط الصلاحيات ومسارات العمل والبيانات ونساند الفريق.", en: "We set up permissions, workflows and data, and support your team." } },
  { title: { ar: "الدعم والتطوير", en: "Support & evolve" }, body: { ar: "نتابع احتياجات التحديث والتحسين المستمر مع نمو الأعمال.", en: "We keep improving the system as your business grows." } }
];

/**
 * Impact numbers stay hidden until company management confirms them.
 * Set approved to true to publish.
 */
export const impact: { approved: boolean; items: Array<{ value: string; label: Text }> } = {
  approved: false,
  items: [
    { value: "15+", label: { ar: "عامًا من الخبرة", en: "Years of experience" } },
    { value: "27+", label: { ar: "عميلًا في السعودية ومصر", en: "Clients in Saudi Arabia and Egypt" } },
    { value: "ZATCA", label: { ar: "متوافق مع المرحلة الثانية", en: "Phase two compliant" } }
  ]
};

export const about = {
  eyebrow: { ar: "من التحديات إلى النتائج", en: "FROM CHALLENGES TO RESULTS" },
  title: { ar: "التحول الرقمي يبدأ من فهم طريقة عمل شركتك", en: "Digital transformation starts with how your company works" },
  body: { ar: "لا تحتاج كل شركة إلى النظام نفسه. نبدأ بتحليل دورة العمل وتحديد نقاط التعطل والفرص، ثم نختار الأدوات ونهيئها بما يتوافق مع فريقك، لتعمل المحاسبة والمخزون والموارد البشرية والمبيعات والتفتيش الميداني داخل منظومة واضحة ومترابطة وقابلة للتوسع.", en: "No two companies need the same system. We map your workflow, find the bottlenecks and opportunities, then configure the right tools around your team, so finance, stock, HR, sales and field inspection work as one connected system that grows with you." },
  vision: { label: { ar: "رؤيتنا", en: "Our vision" }, text: { ar: "أن نكون الشركة التي تلجأ إليها المؤسسات عندما تبحث عن حلول لا تواكب التطور فقط، بل تصنعه.", en: "To be the company organisations turn to for solutions that do more than keep up with progress: they shape it." } },
  mission: { label: { ar: "رسالتنا", en: "Our mission" }, text: { ar: "تبسيط التحول الرقمي وجعله في متناول الجميع، قابلًا للتنفيذ وفعّالًا بصدق.", en: "To simplify digital transformation and make it accessible, achievable and genuinely effective." } }
};

/** Without metrics: figures return once each case study is documented. */
export const stories: Array<{ id: string; markets: MarketCode[]; sector: Text; title: Text; body: Text }> = [
  { id: "legal", markets: ["sa"], sector: { ar: "المحاماة · الرياض", en: "Legal · Riyadh" }, title: { ar: "تنظيم القضايا والجلسات بنظام Circles Law", en: "Cases and hearings organised with Circles Law" }, body: { ar: "متابعة أدق للجلسات وأعباء إدارية أقل.", en: "Closer hearing follow-up with less administrative work." } },
  { id: "construction", markets: ["sa", "eg"], sector: { ar: "المقاولات", en: "Construction" }, title: { ar: "ربط مواقع المشاريع بنظام التفتيش والـ ERP", en: "Project sites connected to inspection and ERP" }, body: { ar: "دورة أقصر لإصدار مستخلصات المشاريع.", en: "A shorter cycle for issuing project progress bills." } },
  { id: "manufacturing", markets: ["sa", "eg"], sector: { ar: "التصنيع", en: "Manufacturing" }, title: { ar: "تتبع خطوط الإنتاج والفوترة الإلكترونية", en: "Production line tracking and e-invoicing" }, body: { ar: "رؤية موحدة من أمر التشغيل حتى الفاتورة.", en: "One view from work order to invoice." } }
];

export const compliance: Record<MarketCode, { title: Text; points: Record<LocaleCode, string[]> }> = {
  sa: {
    title: { ar: "متوافق مع الفوترة الإلكترونية السعودية", en: "Built for Saudi e-invoicing" },
    points: { ar: ["هيئة الزكاة والضريبة والجمارك ZATCA", "منظومة فاتورة والربط والتكامل", "ضريبة القيمة المضافة VAT"], en: ["Zakat, Tax and Customs Authority (ZATCA)", "Fatoora integration", "Value added tax (VAT)"] }
  },
  eg: {
    title: { ar: "متوافق مع الفوترة الإلكترونية المصرية", en: "Built for Egyptian e-invoicing" },
    points: { ar: ["مصلحة الضرائب المصرية", "منظومة الفاتورة الإلكترونية ETA", "ضريبة القيمة المضافة VAT"], en: ["Egyptian Tax Authority", "ETA e-invoicing system", "Value added tax (VAT)"] }
  }
};

export const faqs = (market: MarketCode): Array<{ question: Text; answer: Text }> => [
  { question: { ar: "ما خدمات تطوير البرمجيات التي تقدمونها؟", en: "Which software development services do you offer?" }, answer: { ar: "حلول برمجية متكاملة تشمل أنظمة تخطيط موارد المؤسسات وتطوير المواقع الإلكترونية وتطبيقات الهواتف المحمولة بما يتناسب مع احتياجات أعمالكم.", en: "Complete software solutions including ERP systems, websites and mobile applications, shaped around your business needs." } },
  { question: { ar: "ما أنظمة ERP التي تعملون بها؟", en: "Which ERP systems do you work with?" }, answer: { ar: "ERPNext وERP Circle، مع التخصيص والتكامل والتدريب والدعم.", en: "ERPNext and ERP Circle, with customisation, integration, training and support." } },
  market === "sa"
    ? { question: { ar: "هل تدعم الأنظمة الفوترة الإلكترونية؟", en: "Do the systems support e-invoicing?" }, answer: { ar: "نعم، مع الربط والتكامل وفق متطلبات هيئة الزكاة والضريبة والجمارك.", en: "Yes, with integration according to ZATCA requirements." } }
    : { question: { ar: "هل تدعم الأنظمة الفوترة الإلكترونية؟", en: "Do the systems support e-invoicing?" }, answer: { ar: "نعم، مع الربط بمنظومة الفاتورة الإلكترونية لمصلحة الضرائب المصرية.", en: "Yes, with integration into the Egyptian Tax Authority e-invoicing system." } },
  { question: { ar: "أين تقع مكاتبكم؟", en: "Where are your offices?" }, answer: { ar: "في الرياض بالمملكة العربية السعودية، وفي الشيخ زايد بالجيزة في مصر.", en: "In Riyadh, Saudi Arabia, and in Sheikh Zayed, Giza, Egypt." } }
];

/** Public contact details as shown on the current nds-technology.com. */
export const salesEmail = "sales@nds-technology.com";
export const offices: Record<MarketCode, { country: Text; address: Text; phones: string[] }> = {
  sa: { country: { ar: "السعودية", en: "Saudi Arabia" }, address: { ar: "شارع الملك فيصل، حي المربع، الرياض", en: "King Faisal Street, Al Murabba, Riyadh" }, phones: ["+966 54 677 7012"] },
  eg: { country: { ar: "مصر", en: "Egypt" }, address: { ar: "الحي الثالث عشر، المجاورة الأولى، الشيخ زايد، الجيزة", en: "13th District, 1st Neighbourhood, Sheikh Zayed, Giza" }, phones: ["+20 104 436 6008", "+20 105 567 9888"] }
};

export const footerLists: Array<{ href: string; title: Text; items: Record<LocaleCode, string[]> }> = [
  { href: "#erp-demo", title: { ar: "حلول ERP", en: "ERP solutions" }, items: { ar: ["المحاسبة والمالية", "الفوترة الإلكترونية", "المستودعات وسلاسل الإمداد", "المبيعات ونقاط البيع", "الموارد البشرية والرواتب", "إدارة علاقات العملاء"], en: ["Accounting and finance", "E-invoicing", "Warehousing and supply chain", "Sales and point of sale", "HR and payroll", "CRM"] } },
  { href: "#solutions", title: { ar: "خدمات التحول الرقمي", en: "Digital services" }, items: { ar: ["تطبيقات الجوال", "المواقع والمنصات السحابية", "المتاجر المتصلة بـ ERP", "تصميم UI/UX", "تكامل الأنظمة API", "التفتيش الميداني"], en: ["Mobile applications", "Websites and cloud platforms", "ERP-connected stores", "UI/UX design", "API integration", "Field inspection"] } }
];
