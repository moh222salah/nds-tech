import type { getPublicSite, LocaleCode, MarketCode } from "@/lib/content-api";
import { BrandLogo } from "@/lib/brand-react";
import { footerLists, offices, salesEmail } from "./home-content";
import "./footer-v8.css";

type Ready = Extract<Awaited<ReturnType<typeof getPublicSite>>, { kind: "ready" }>;
type Settings = Ready["data"]["site_settings"];
type Props = { market?: MarketCode; locale: LocaleCode; brand?: string | null; settings?: Settings; footerText?: string | null };

const ico = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Mail = () => <svg {...ico}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3 7 9 6 9-6" /></svg>;
const Phone = () => <svg {...ico}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>;
const Pin = () => <svg {...ico}><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>;
const Chat = () => <svg {...ico}><path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.4A8 8 0 1 1 21 12z" /></svg>;
const In = () => <svg {...ico}><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M8 11v5M8 8v.01M12 16v-5M12 13a2.5 2.5 0 0 1 5 0v3" /></svg>;
const Insta = () => <svg {...ico}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" /></svg>;
const Up = () => <svg {...ico}><path d="M12 19V5M6 11l6-6 6 6" /></svg>;
const Arrow = () => <svg {...ico}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/** One footer for every public page. */
export default function SiteFooter({ market = "sa", locale, brand, settings, footerText }: Props) {
  const ar = locale === "ar";
  // Every public page lives under its market and language; the footer must link there too.
  const prefix = `/${market}/${locale}`;
  const home = prefix;
  const name = brand || "NDS Technology";
  const link = (href: string) => (href.startsWith("#") ? `${home}${href}` : href);
  const email = settings?.contact_email || salesEmail;
  const ownContacts = Boolean(settings?.contact_phone || settings?.address);
  const socials = [
    { url: settings?.whatsapp_url, label: "WhatsApp", icon: <Chat /> },
    { url: settings?.linkedin_url, label: "LinkedIn", icon: <In /> },
    { url: settings?.instagram_url, label: "Instagram", icon: <Insta /> }
  ].filter((item) => item.url);
  const pages: Array<[string, string, string]> = [
    ["/services", "الخدمات", "Services"], ["/industries", "القطاعات", "Industries"], ["/projects", "المشروعات", "Projects"],
    ["/articles", "المقالات", "Insights"], ["/request-proposal", "طلب عرض سعر", "Proposal"]
  ];

  return (
    <footer className="nf">
      <i className="nf-blob nf-b1" aria-hidden="true" />
      <i className="nf-blob nf-b2" aria-hidden="true" />

      <section className="nf-cta">
        <div>
          <p>{ar ? "ابدأ الآن" : "LET'S BUILD"}</p>
          <h2>{ar ? "جاهز تحوّل شركتك إلى منظومة رقمية متكاملة؟" : "Ready to turn your company into a connected digital system?"}</h2>
        </div>
        <div className="nf-cta-act">
          <a className="nf-btn" href={`${prefix}/request-proposal`}>{ar ? "اطلب عرض سعر" : "Request a proposal"}<Arrow /></a>
          <a className="nf-btn ghost" href={`mailto:${email}`} dir="ltr"><Mail />{email}</a>
        </div>
      </section>

      <div className="nf-grid">
        <div className="nf-brand">
          <a className="nf-logo" href={home} aria-label={name}><BrandLogo alt={name} height={60} /></a>
          <p>{ar ? "نبني أنظمة ERP وحلولًا رقمية وتطبيقات تنمّي أعمالك في السعودية ومصر." : "We build ERP systems, digital solutions and apps that grow your business in Saudi Arabia and Egypt."}</p>
          {socials.length > 0 && (
            <div className="nf-social">
              {socials.map((item) => <a key={item.label} href={item.url!} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label}>{item.icon}</a>)}
            </div>
          )}
        </div>

        {footerLists.map((list) => (
          <nav className="nf-col" key={list.href} aria-label={list.title[locale]}>
            <h3><a href={link(list.href)}>{list.title[locale]}</a></h3>
            <ul>{list.items[locale].map((item) => <li key={item}>{item}</li>)}</ul>
          </nav>
        ))}

        <nav className="nf-col" aria-label={ar ? "روابط الموقع" : "Site links"}>
          <h3>{ar ? "روابط سريعة" : "Quick links"}</h3>
          <ul>{pages.map(([path, a, e]) => <li key={path}><a href={`${prefix}${path}`}>{ar ? a : e}</a></li>)}</ul>
        </nav>

        <div className="nf-col nf-offices">
          <h3>{ar ? "تواصل معنا" : "Contact"}</h3>
          {ownContacts ? (
            <div className="nf-office">
              {settings?.address && <span><Pin />{settings.address}</span>}
              {settings?.contact_phone && <a href={`tel:${settings.contact_phone.replace(/[^+\d]/g, "")}`} dir="ltr"><Phone />{settings.contact_phone}</a>}
            </div>
          ) : (
            Object.entries(offices).map(([code, office]) => (
              <div className="nf-office" key={code}>
                <strong>{office.country[locale]}</strong>
                <span><Pin />{office.address[locale]}</span>
                {office.phones.map((phone) => <a key={phone} href={`tel:${phone.replace(/[^+\d]/g, "")}`} dir="ltr"><Phone />{phone}</a>)}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="nf-bottom">
        <p>{footerText ?? `© ${new Date().getFullYear()} NDS Technology`}</p>
        <span className="nf-mk">{ar ? "السعودية · مصر" : "Saudi Arabia · Egypt"}</span>
        <a className="nf-top" href={`${home}#top`} aria-label={ar ? "للأعلى" : "Back to top"}><Up /></a>
      </div>
    </footer>
  );
}
