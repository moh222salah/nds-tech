"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { LocaleCode, MarketCode } from "@/lib/content-api";
import { sectors } from "./home-content";
import { Reveal } from "./reveal";
import "./sector-showcase.css";

type Props = { market: MarketCode; locale: LocaleCode };
const pad = (n: number) => String(n + 1).padStart(2, "0");

/** Industry explorer: auto-advancing tabs, animated challenge cards, module flow and a radar visual. */
export default function SectorShowcase({ market, locale }: Props) {
  const ar = locale === "ar";
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const sector = sectors[active];
  const modules = sector.modules[locale];
  const challenges = sector.challenges[locale];
  // Arrow keys must move focus with the selection: a roving tabindex without focus leaves
  // keyboard users on the old tab while the panel changes underneath them.
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const next = () => setActive((i) => (i + 1) % sectors.length);
  const pick = (i: number) => { setActive(i); setAuto(false); };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
    const nextIndex = (active + step + sectors.length) % sectors.length;
    pick(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      className="nx sx"
      id="sectors"
      aria-labelledby="sx-title"
      data-paused={paused ? "1" : "0"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="nx-orb nx-orb-c" aria-hidden="true" />
      <div className="nx-in">
        <Reveal className="nx-head">
          <span className="nx-kicker">{ar ? "حلول حسب القطاع" : "Solutions by industry"}</span>
          <h2 id="sx-title">
            {ar ? <>اختر قطاعك <em>وشاهد من أين نبدأ</em></> : <>Pick your industry <em>and see where to start</em></>}
          </h2>
          <p className="nx-sub">
            {ar ? "لكل قطاع تحدياته ووحداته. اختر نشاطك لتعرف أين تبدأ منظومتك." : "Every industry has its own challenges and modules. Choose yours to see where your system starts."}
          </p>
        </Reveal>

        <div className="sx-wrap">
          <div className="sx-tabs" role="tablist" aria-label={ar ? "القطاعات" : "Industries"} aria-orientation="vertical" onKeyDown={onKey}>
            {sectors.map((s, i) => (
              <button
                key={s.id}
                ref={(element) => { tabRefs.current[i] = element; }}
                type="button"
                role="tab"
                aria-selected={i === active}
                tabIndex={i === active ? 0 : -1}
                className={`sx-tab${i === active ? " is-on" : ""}`}
                onClick={() => pick(i)}
              >
                <span className="sx-tab-n">{pad(i)}</span>
                <span className="sx-tab-t">{s.name[locale]}</span>
                {i === active && auto && <i className="sx-prog" onAnimationEnd={next} />}
              </button>
            ))}
          </div>

          <div className="sx-panel" role="tabpanel">
            <span className="sx-ghost" aria-hidden="true">{pad(active)}</span>
            <div className="sx-body" key={sector.id}>
              <div className="sx-main">
                <span className="sx-count">{pad(active)} / {pad(sectors.length - 1)}</span>
                <h3 className="sx-name">{sector.name[locale]}</h3>

                <p className="sx-label">{ar ? "تحديات شائعة" : "Common challenges"}</p>
                <ul className="sx-list">
                  {challenges.map((c, i) => (
                    <li className="sx-ch" key={c} style={{ "--i": i } as CSSProperties}>
                      <b>{pad(i)}</b>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>

                <p className="sx-label">{ar ? "وحدات مناسبة" : "Recommended modules"}</p>
                <div className="sx-chips">
                  {modules.map((m, i) => <span key={m} style={{ "--i": i } as CSSProperties}>{m}</span>)}
                </div>

                <a className="nx-cta" href={`/${market}/${locale}/request-proposal`}>
                  {ar ? "اطلب استشارة لقطاعك" : "Get advice for your industry"}
                </a>
              </div>

              <div className="sx-radar" aria-hidden="true">
                <i className="sx-sweep" />
                {modules.map((m, i) => (
                  <b key={m} style={{ "--a": `${(i * 360) / modules.length}deg`, "--r": i % 2 ? "62px" : "94px", "--i": i } as CSSProperties} />
                ))}
                <span className="sx-radar-core" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
