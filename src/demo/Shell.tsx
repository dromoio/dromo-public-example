// The dromo.io frame around the demo: header, formula bar, mobile menu, sheet gutter, footer and
// the bar of section tabs. Markup and class names follow the website repo
// (src/lib/site/tpl/Shell.svelte) so the site's CSS styles it; links go to dromo.io.
import { ReactNode, useEffect, useState } from "react";
import { Logo } from "./Logo";

const SITE = "https://dromo.io";
export const BOOK = SITE + "/get-a-quote#from=demo";

const NAV: [string, string][] = [
  ["Platform", "/embedded"],
  ["Why Dromo", "/why-dromo"],
  ["Developers", "/developers"],
  ["Compare", "/compare"],
  ["Pricing", "/pricing"],
  ["Blog", "/blog"],
];

const MMENU: [string, [string, string][]][] = [
  ["Platform", [["Embedded importer", "/embedded"], ["Headless API and SFTP", "/headless"], ["Customer stories", "/customers"]]],
  ["Why Dromo", [["Why Dromo overview", "/why-dromo"], ["AI features", "/ai"], ["Private Mode and deployment", "/deployment"], ["Security and privacy", "/data-privacy"], ["All solutions", "/why-dromo/use-cases"]]],
  ["Developers", [["Developers overview", "/developers"], ["Docs ↗", "https://developer.dromo.io"], ["Quickstarts ↗", "https://developer.dromo.io/getting-started/javascript"], ["API reference ↗", "https://developer.dromo.io/api"]]],
  ["Compare", [["All comparisons", "/compare"], ["Dromo vs Flatfile", "/compare/dromo-vs-flatfile"], ["Dromo vs OneSchema", "/compare/dromo-vs-oneschema"], ["Dromo vs CSVBox", "/compare/dromo-vs-csvbox"], ["Dromo vs Ingestro", "/compare/dromo-vs-ingestro"], ["Dromo vs Building It", "/compare/dromo-vs-build"]]],
];

const IND_SLUGS: [string, string][] = [
  ["Maintenance and field service", "maintenance"],
  ["Financial services", "fintech"],
  ["HR, payroll and benefits", "hris"],
  ["Marketing and CRM", "crm"],
  ["Healthcare", "ehr"],
  ["Education", "edtech"],
  ["Logistics and trade", "logistics"],
  ["Sustainability", "sustainability"],
  ["Construction and real estate", "construction"],
  ["Risk, audit and compliance", "risk"],
  ["ERP, finance and operations", "erp"],
  ["Insurance and benefits", "insurance"],
];

type FootLink = { t: string; u?: string; sub?: boolean };
const FOOT: { name: string; links: FootLink[] }[] = [
  {
    name: "Dromo",
    links: [
      { t: "How Dromo works", u: "/" },
      { t: "Embedded importer", u: "/embedded" },
      { t: "Headless API", u: "/headless" },
      { t: "AI features", u: "/ai" },
      { t: "Private Mode", u: "/deployment#private" },
      { t: "Security and privacy", u: "/data-privacy" },
      { t: "Why Dromo", u: "/why-dromo" },
      { t: "Customers", u: "/customers" },
      { t: "Pricing", u: "/pricing" },
      { t: "Contact", u: "/contact" },
      { t: "Book a demo", u: "/get-a-quote#from=footer" },
    ],
  },
  {
    name: "Developers",
    links: [
      { t: "Developers overview", u: "/developers" },
      { t: "Quickstarts ↗", u: "https://developer.dromo.io/getting-started/javascript" },
      { t: "API reference ↗", u: "https://developer.dromo.io/api" },
      { t: "Guides ↗", u: "https://developer.dromo.io/guides/custom-styling" },
      { t: "Status ↗", u: "https://status.dromo.io" },
      { t: "Release notes ↗", u: "https://developer.dromo.io/changelog" },
    ],
  },
  {
    name: "Resources",
    links: [
      { t: "About", u: "/about" },
      { t: "Blog", u: "/blog" },
      { t: "Glossary", u: "/glossary" },
      { t: "Use cases", u: "/use-cases" },
      { t: "All comparisons", u: "/compare" },
      { t: "vs Flatfile", u: "/compare/dromo-vs-flatfile" },
      { t: "vs OneSchema", u: "/compare/dromo-vs-oneschema" },
      { t: "vs CSVBox", u: "/compare/dromo-vs-csvbox" },
      { t: "vs Ingestro", u: "/compare/dromo-vs-ingestro" },
      { t: "vs Building It", u: "/compare/dromo-vs-build" },
    ],
  },
  {
    name: "Why Dromo",
    links: ([
      { t: "Why Dromo overview", u: "/why-dromo" },
      { t: "By framework", sub: true },
      { t: "React", u: "/why-dromo/csv-importer-for-react" },
      { t: "Next.js", u: "/why-dromo/csv-importer-for-nextjs" },
      { t: "Angular", u: "/why-dromo/csv-importer-for-angular" },
      { t: "JavaScript", u: "/why-dromo/csv-importer-for-js-apps" },
      { t: "By industry", sub: true },
    ] as FootLink[])
      .concat(IND_SLUGS.map(([t, slug]) => ({ t, u: "/why-dromo/csv-importer-for-" + slug })))
      .concat([{ t: "All solutions", u: "/why-dromo/use-cases" }]),
  },
];

const LEGAL: [string, string][] = [
  ["Terms", "/legal/terms"],
  ["Privacy", "/legal/privacy"],
  ["Cookies", "/legal/cookies"],
  ["Subprocessors", "/legal/subprocessors"],
];

export const TABS: [string, string][] = [
  ["Live demo", "#top"],
  ["What you get", "#result"],
  ["Your fields", "#build"],
  ["More to try", "#more"],
];

const abs = (u: string) => (u.startsWith("http") ? u : SITE + u);

export const Shell = (props: {
  formula: string;
  section: string;
  onBook: (placement: string) => void;
  children: ReactNode;
}) => {
  const [mm, setMm] = useState(false);
  const rowNums: number[] = [];
  for (let i = 1; i <= 190; i++) rowNums.push(i);

  useEffect(() => {
    document.body.style.overflow = mm ? "hidden" : "";
  }, [mm]);

  return (
    <div className="root" style={{ width: "100%" }}>
      <header style={{ position: "sticky", top: 0, zIndex: 10, background: "#fff", borderBottom: "1px solid #D3D8DF" }}>
        <div className="wrap hd1" style={{ height: 56, display: "flex", alignItems: "center", gap: 26, padding: "0 var(--hp,24px) 0 84px" }}>
          <a href={SITE} style={{ display: "flex", alignItems: "center" }}>
            <Logo />
          </a>
          <nav className="mainnav" aria-label="Main" style={{ display: "flex", gap: 22, fontSize: 14, fontWeight: 500, flex: 1, flexWrap: "wrap", alignItems: "center" }}>
            {NAV.map(([t, u]) => (
              <a key={t} className="nb" href={abs(u)}>
                {t}
              </a>
            ))}
          </nav>
          <a className="signin" href="https://dashboard.dromo.io" style={{ color: "#4B5565", fontSize: 14, fontWeight: 500 }}>
            Sign in
          </a>
          <a className="b1" href={BOOK} style={{ height: 36, padding: "0 14px" }} onClick={() => props.onBook("header")}>
            Book a demo
          </a>
          <button className="menu" type="button" aria-expanded={mm} aria-controls="mmenu" onClick={() => setMm(!mm)}>
            Menu
          </button>
        </div>
        <div className="wrap m" style={{ display: "flex", alignItems: "stretch", borderTop: "1px solid #D3D8DF", fontSize: 13, lineHeight: "20px" }}>
          <div style={{ width: 44, padding: "5px 0", textAlign: "center", background: "#EDF0F4", borderRight: "1px solid #D3D8DF", color: "#5B6472", flex: "none", fontSize: 12 }}>A1</div>
          <div aria-hidden="true" style={{ width: 40, padding: "5px 0", textAlign: "center", color: "#5B6472", fontStyle: "italic", borderRight: "1px solid #D3D8DF", flex: "none" }}>
            fx
          </div>
          <div style={{ position: "relative", padding: "5px 12px", color: "#0B1220", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flex: 1, minWidth: 0 }}>
            <span className="fn">=DROMO.DEMO</span>
            {props.formula}
          </div>
        </div>
      </header>

      <div id="mmenu" className={"mm" + (mm ? " open" : "")} role="dialog" aria-modal="true" aria-label="Menu">
        <div className="mmbar">
          <a href={SITE} className="mmlogo">
            <Logo />
          </a>
          <button className="menu" type="button" aria-expanded={mm} aria-controls="mmenu" onClick={() => setMm(false)}>
            Close
          </button>
        </div>
        <nav className="mmnav" aria-label="Main">
          {MMENU.map(([name, links], i) => (
            <details className="mmg" key={name}>
              <summary>
                <span className="mmn" aria-hidden="true">
                  {i + 1}
                </span>
                {name}
              </summary>
              <div className="mmsub">
                {links.map(([t, u]) => (
                  <a key={t} href={abs(u)}>
                    {t}
                  </a>
                ))}
              </div>
            </details>
          ))}
          <a className="mmt" href={SITE + "/pricing"}>
            <span className="mmn" aria-hidden="true">5</span>Pricing
          </a>
          <a className="mmt" href={SITE + "/blog"}>
            <span className="mmn" aria-hidden="true">6</span>Blog
          </a>
          <a className="mmt mmsi" href="https://dashboard.dromo.io">
            <span className="mmn" aria-hidden="true">7</span>Sign in
          </a>
        </nav>
        <div className="mmcta">
          <a className="b1" href={BOOK} onClick={() => props.onBook("header")}>
            Book a demo
          </a>
        </div>
      </div>

      <div className="wrap sheet" id="top">
        <div className="gut" aria-hidden="true">
          {rowNums.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>

        {props.children}

        <footer className="sec" id="footer" style={{ paddingTop: 56, paddingBottom: 88, borderBottom: 0, background: "#F7F8FA" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <a href={SITE}>
                <Logo />
              </a>
            </div>
            <a className="m" href="https://status.dromo.io" style={{ fontSize: 12, color: "#4B5565", display: "flex", alignItems: "center", gap: 8 }}>
              System status
            </a>
          </div>
          <div className="footg" style={{ display: "grid", gridTemplateColumns: "1.15fr 1fr 1fr 1fr 1.25fr", gap: 24, marginTop: 40, fontSize: 14, lineHeight: "30px" }}>
            <div className="ftbrand">
              <div>© 2026 Dromo</div>
              {LEGAL.map(([t, u]) => (
                <div key={t}>
                  <a href={abs(u)}>{t}</a>
                </div>
              ))}
              <div>
                <button className="ftck" type="button" onClick={() => window.dromoCookieConsent?.showSettings(0)}>
                  Manage cookies
                </button>
              </div>
              <div className="m ftbadges">
                <span>SOC 2 Type II</span>
                <span>G2 4.9 / 5</span>
                <span>Capterra 5 / 5</span>
              </div>
            </div>
            {FOOT.map((col) => (
              <div key={col.name}>
                <div className="lab" style={{ marginBottom: 8 }}>
                  {col.name}
                </div>
                {col.links.map((l) => (
                  <div key={col.name + l.t}>
                    {l.sub ? (
                      <span className="ftsub">{l.t}</span>
                    ) : (
                      <a href={abs(l.u || "/")} style={{ color: "#4B5565" }} onClick={l.t === "Book a demo" ? () => props.onBook("footer") : undefined}>
                        {l.t}
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </footer>
      </div>

      <nav aria-label="Page sections" style={{ position: "sticky", bottom: 0, zIndex: 9, background: "#EDF0F4", borderTop: "1px solid #C5CBD4" }}>
        <div className="wrap tabsrow" style={{ display: "flex", alignItems: "stretch", height: 40, fontSize: 13, fontWeight: 500, overflowX: "auto", borderColor: "#C5CBD4" }}>
          <span className="tabgut" aria-hidden="true" style={{ width: 44, flex: "none", borderRight: "1px solid #C5CBD4" }}></span>
          {TABS.map(([label, href]) => (
            <a key={href} className="tab" href={href} aria-current={props.section === href ? "true" : undefined}>
              {label}
            </a>
          ))}
          <span style={{ flex: 1 }}></span>
          <a className="tabcta" href={BOOK} onClick={() => props.onBook("bar")} style={{ display: "flex", alignItems: "center", padding: "0 20px", background: "#0B1220", color: "#fff", whiteSpace: "nowrap", position: "sticky", right: 0 }}>
            Book a demo
          </a>
        </div>
      </nav>
    </div>
  );
};
