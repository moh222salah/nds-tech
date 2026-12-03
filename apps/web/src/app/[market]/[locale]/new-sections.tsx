import { Fragment, type CSSProperties } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { compliance, impact, offices, sectors, type Text } from "./home-content";
import { CountUp, Reveal } from "./reveal";
import "./new-sections.css";
import "./upgrades.css";
import PosLive from "./pos-live";
import type { Stored } from "@/lib/site-sections";
import "./polish-v2.css";

type Props = { market: MarketCode; locale: LocaleCode };

/** Add confirmed certificates only (ISO, partner badges...). Nothing is shown unless it is real. */
const extraCerts: Array<{ name: Text; scope: Text }> = [];

/** Real client names only. Put logos in apps/web/public/clients/ and reference them as "/clients/name.png". */
const clients: Array<{ name: string; logo?: string }> = [];

const P = {
  shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z|M9 12l2 2 4-4",
  doc: "M7 3h7l4 4v14H7z|M14 3v4h4|M9 12h6|M9 16h6",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1|M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1",
  lock: "M6 11h12v9H6z|M8 11V8a4 4 0 018 0v3"
};
const ICONS = [P.shield, P.doc, P.link, P.lock];

function Ico({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {d.split("|").map((x) => <path key={x} d={x} />)}
    </svg>
  );
}

export function Certifications({ market, locale, content }: Props & { content?: Stored }) {
  const ar = locale === "ar";
  const block = compliance[market];
  const cards = [
    ...block.points[locale].map((name) => ({ name, scope: block.title[locale] })),
    ...extraCerts.map((c) => ({ name: c.name[locale], scope: c.scope[locale] })),
    ...(content?.items ?? []).map((c) => ({ name: c.title, scope: c.body }))
  ];

  return (
    <section className="nx nx-cert" id="certifications" aria-labelledby="nx-cert-title">
      <div className="nx-orb nx-orb-c" aria-hidden="true" />
      <div className="nx-in nx-cert-top">
        <Reveal className="nx-head">
          <span className="nx-kicker">{content?.eyebrow || (ar ? "الامتثال والثقة" : "Compliance & trust")}</span>
          <h2 id="nx-cert-title">{content?.title && content.title !== (ar ? "شهادات وامتثال موثوقة عالميًا، معتمدة محليًا" : "Globally trusted compliance, locally certified") ? content.title : ar ? <>شهادات وامتثال موثوقة عالميًا، <em>معتمدة محليًا</em></> : <>Globally trusted compliance, <em>locally certified</em></>}</h2>
          <p className="nx-sub">
            {content?.body || (ar ? "أنظمتنا تلتزم بمتطلبات الجهات التنظيمية في السوق الذي تعمل فيه، فتركّز أنت على نشاطك." : "Our systems follow the regulatory requirements of the market you operate in, so you can focus on your business.")}
          </p>
        </Reveal>
        <div className="nx-orbit" aria-hidden="true">
          <div className="nx-core"><Ico d={P.shield} /></div>
          <div className="nx-ring nx-r1">
            {[0, 120, 240].map((a, i) => (
              <i key={a} style={{ "--a": `${a}deg` } as CSSProperties}><b><Ico d={ICONS[i]} /></b></i>
            ))}
          </div>
          <div className="nx-ring nx-r2">
            {[60, 180, 300].map((a, i) => (
              <i key={a} style={{ "--a": `${a}deg` } as CSSProperties}><b><Ico d={ICONS[i + 1]} /></b></i>
            ))}
          </div>
        </div>
      </div>
      <div className="nx-in">
        <div className="nx-grid">
          {cards.map((card, i) => (
            <Reveal key={`${i}-${card.name}`} delay={i * 110}>
              <article className="nx-card">
                <span className="nx-card-n">{String(i + 1).padStart(2, "0")}</span>
                <svg className="nx-seal" viewBox="0 0 64 64" aria-hidden="true">
                  <circle className="nx-seal-ring" cx="32" cy="32" r="29" />
                  <circle className="nx-seal-core" cx="32" cy="32" r="22" />
                  <path d="M22 33l7 7 13-15" />
                </svg>
                <h3>{card.name}</h3>
                <p>{card.scope}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PosSection({ market, locale, content }: Props & { content?: Stored }) {
  const ar = locale === "ar";
  const features = ar
    ? [
        { t: "كاشير بسيط وسريع", d: "واجهة واضحة تختصر خطوات البيع على فريقك." },
        { t: "فروع متصلة بالمخزون", d: "كل عملية بيع تحدّث المخزون والحسابات داخل نظام ERP نفسه." },
        { t: "فوترة إلكترونية", d: "فواتير متوافقة مع متطلبات الفوترة الإلكترونية في سوقك." },
        { t: "تقارير لحظية", d: "مبيعات الفروع والورديات في لوحة واحدة." }
      ]
    : [
        { t: "Simple, fast checkout", d: "A clear interface that shortens every sale for your team." },
        { t: "Branches tied to stock", d: "Every sale updates inventory and accounts inside the same ERP." },
        { t: "E-invoicing", d: "Invoices that meet the e-invoicing requirements of your market." },
        { t: "Live reports", d: "Branch and shift sales in one dashboard." }
      ];
  const list = content?.items?.length ? content.items.map((i) => ({ t: i.title, d: i.body })) : features;
  const posSectors = sectors.filter((s) => s.modules.en.includes("Point of sale"));

  return (
    <section className="nx nx-pos" id="pos" aria-labelledby="nx-pos-title">
      <div className="nx-orb nx-orb-a" aria-hidden="true" />
      <div className="nx-gridbg" aria-hidden="true" />
      <div className="nx-in nx-pos-wrap">
        <div>
          <Reveal className="nx-head">
            <span className="nx-kicker">{content?.eyebrow || (ar ? "نقاط البيع" : "Point of sale")}</span>
            <h2 id="nx-pos-title">
              {content?.title && content.title !== (ar ? "نظام نقاط البيع الذي يبيع بسرعة ويحاسب بدقة" : "The point of sale that sells fast and accounts precisely") ? content.title : ar ? <>نظام نقاط البيع الذي <em>يبيع بسرعة ويحاسب بدقة</em></> : <>The point of sale that <em>sells fast and accounts precisely</em></>}
            </h2>
            <p className="nx-sub">
              {content?.body || (ar ? "من الكاشير إلى المخزن إلى الحسابات في منظومة واحدة، لكل فروعك." : "From cashier to stockroom to accounts in one system, across all your branches.")}
            </p>
          </Reveal>
          <ul className="nx-feat">
            {list.map((f, i) => (
              <li key={`${i}-${f.t}`}>
                <Reveal delay={i * 100}>
                  <b>{String(i + 1).padStart(2, "0")}</b>
                  <h3>{f.t}</h3>
                  <p>{f.d}</p>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal delay={200}>
            <div className="nx-chips">
              {posSectors.map((s) => <span key={s.id}>{s.name[locale]}</span>)}
            </div>
            <a className="nx-cta" href={`/${market}/${locale}/request-proposal`}>{ar ? "اطلب عرضًا لنظام نقاط البيع" : "Request a POS proposal"}</a>
          </Reveal>
        </div>
        <PosLive market={market} />
      </div>
    </section>
  );
}

export function Clients(props: Props & { content?: Stored }) {
  const { locale, content } = props;
  const ar = locale === "ar";
  const list: Array<{ name: string; logo?: string }> = content?.items?.length
    ? content.items.filter((i) => i.title).map((i) => ({ name: i.title, logo: /^(\/(?!\/)|https:\/\/)/.test(i.body) ? i.body : undefined }))
    : clients;
  const defaultSub = ar ? "نعمل مع شركات من قطاعات متعددة، من التصنيع والمقاولات إلى المطاعم والرعاية الصحية." : "We work with companies across many sectors, from manufacturing and contracting to restaurants and healthcare.";
  const customSub = content?.body && content.body !== defaultSub ? content.body : "";
  const metrics = impact.approved ? impact.items : [];
  const markets = (Object.keys(offices) as MarketCode[]).map((m) => ({ key: m, name: offices[m].country[locale] }));
  const nodes = ar ? [...markets].reverse() : markets;
  const half = Math.ceil(nodes.length / 2);
  const left = nodes.slice(0, half);
  const right = nodes.slice(half);
  const modules = Array.from(new Set(sectors.flatMap((s) => s.modules[locale])));
  const row1 = list.length
    ? list.map((c) => ({ key: c.name, name: c.name, logo: c.logo }))
    : sectors.map((s) => ({ key: s.id, name: s.name[locale], logo: undefined as string | undefined }));
  const row2 = list.length
    ? sectors.map((s) => ({ key: s.id, name: s.name[locale], logo: undefined as string | undefined }))
    : modules.map((m) => ({ key: m, name: m, logo: undefined as string | undefined }));

  const node = (n: { key: string; name: string }) => (
    <div className="nx-mkt"><i className="nx-mkt-dot" /><b dir={ar ? "rtl" : "ltr"}>{n.name}</b></div>
  );

  const lane = (items: typeof row1, label: string, rev = false) => {
    const track = [...items, ...items];
    return (
      <div className={`nx-marq${rev ? " nx-marq-rev" : ""}`} dir="ltr" role="list" aria-label={label}>
        <div className="nx-track">
          {track.map((item, i) => (
            <div className="nx-logo" role="listitem" key={`${item.key}-${i}`} aria-hidden={i >= items.length ? true : undefined}>
              {item.logo ? <img src={item.logo} alt={item.name} loading="lazy" /> : <><i className="nx-dot" /><span dir={ar ? "rtl" : "ltr"}>{item.name}</span></>}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="nx nx-clients" id="clients" aria-labelledby="nx-clients-title">
      <div className="nx-orb nx-orb-b" aria-hidden="true" />
      <div className="nx-gridbg" aria-hidden="true" />
      <div className="nx-in">
        <Reveal className="nx-head">
          <span className="nx-kicker">{content?.eyebrow || (ar ? "ثقة العملاء" : "Client trust")}</span>
          <h2 id="nx-clients-title">{content?.title && content.title !== (ar ? "عملاء يثقون بنا" : "Clients who trust us") ? content.title : ar ? <>عملاء <em>يثقون بنا</em></> : <>Clients who <em>trust us</em></>}</h2>
          <p className="nx-sub">
            {customSub ? customSub : list.length
              ? (ar ? "شركات اختارت NDS لتشغيل أعمالها كل يوم." : "Companies that chose NDS to run their business every day.")
              : (ar ? "نعمل مع شركات من قطاعات متعددة، من التصنيع والمقاولات إلى المطاعم والرعاية الصحية." : "We work with companies across many sectors, from manufacturing and contracting to restaurants and healthcare.")}
          </p>
        </Reveal>

        <Reveal>
          <div className="nx-netcard">
            <div className="nx-net" dir="ltr">
              {left.map((n) => <Fragment key={n.key}>{node(n)}<i className="nx-link" /></Fragment>)}
              <div className="nx-hub"><img src="/_next/image?url=%2Fimages%2Fnds-logo.png&w=256&q=90" alt="NDS" width="150" height="50" loading="lazy" decoding="async" /></div>
              {right.map((n) => <Fragment key={n.key}><i className="nx-link" />{node(n)}</Fragment>)}
            </div>
            <p className="nx-netcap">{ar ? "منظومة واحدة تخدم أسواقًا متعددة" : "One platform serving multiple markets"}</p>
          </div>
          {metrics.length > 0 && (
            <div className="nx-metrics">
              {metrics.map((m) => (
                <div className="nx-metric" key={m.label.en}>
                  <strong><CountUp value={m.value} /></strong>
                  <span>{m.label[locale]}</span>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </div>
      {lane(row1, ar ? "عملاؤنا" : "Our clients")}
      {lane(row2, ar ? "ما نخدمه" : "What we serve", true)}
    </section>
  );
}
