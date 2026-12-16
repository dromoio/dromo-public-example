// The live demo page. Markup follows the design handoff (03_source/demo.html) so demo.css styles
// it; every value on the page comes from DemoLogic. What is real here:
// - the importer is the real DromoUploader, with the fields and settings the page shows
// - results, tiles and the onResults tab come from the real onResults data and metadata
// - a visitor's own file is read in the browser and is never uploaded by this page
// Headless mode is scripted (nothing is sent), as agreed for the rebuild.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DromoUploader from "dromo-uploader-react";
import DemoLogic from "./demoLogic";
import { Shell, BOOK, TABS } from "./Shell";
import { track } from "./tracking";
import { readSharedFields, shareUrl, DemoField } from "./share";
import "./demo.css";
import "./demo.mob.css";

// The public frontend key the demo has always used. Frontend keys are meant to be in the page.
const LICENSE_KEY = "54837493-7b72-49b3-8eb4-0cbda89fcb62";
const SAMPLES = (process.env.PUBLIC_URL || "") + "/samples/";
const MOBILE = "(max-width: 760px)";

type Via = "button" | "skip link" | "your fields" | "review link";
type Line = { n: string; tk: { t: string; c: string }[] };
type Cell = { t: string; cls: string };
type Importer = {
  n: number;
  via: Via;
  fields: DemoField[];
  settings: Record<string, any>;
  industry: string;
  bi: number;
  own: boolean;
  invalid: string;
};

const STEP_NAMES: Record<string, string> = {
  UPLOAD: "upload",
  HEADER_SELECT: "header",
  COLUMN_MATCH: "match",
  SELECT_MATCH: "bulk_fix",
  REVIEW: "review",
};

const Code = ({ lines }: { lines: Line[] }) => (
  <div className="stcl">
    {lines.map((ln) => (
      <div className="stln" key={ln.n}>
        <i>{ln.n}</i>
        <code>
          {ln.tk.map((tk, i) => (
            <b className={tk.c} key={i}>
              {tk.t}
            </b>
          ))}
        </code>
      </div>
    ))}
  </div>
);

const Cells = ({ cells }: { cells: Cell[] }) => (
  <>
    {cells.map((c, i) => (
      <div className={c.cls} key={i}>
        {c.t}
      </div>
    ))}
  </>
);

// Fields as the page keeps them, turned into what the importer takes.
const toImporterFields = (fields: DemoField[]): any[] =>
  fields.map((f) => {
    const validators: any[] = [];
    if (f.required) validators.push({ validate: "required" });
    if (f.unique) validators.push({ validate: "unique" });
    const out: any = { label: f.label, key: f.key, type: f.type === "usd" ? ["number", "usd"] : f.type };
    if (f.type === "select") out.selectOptions = f.selectOptions || [];
    if (validators.length) out.validators = validators;
    return out;
  });

const sampleFile = async (name: string): Promise<File> => {
  const res = await fetch(SAMPLES + name);
  if (!res.ok) throw new Error("sample " + res.status);
  const blob = await res.blob();
  const type = name.endsWith(".csv")
    ? "text/csv"
    : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return new File([blob], name, { type });
};

export const DemoPage = () => {
  const [s, setS] = useState<Record<string, any>>({});
  const setState = useCallback((o: Record<string, any>) => setS((p) => ({ ...p, ...o })), []);
  const [imp, setImp] = useState<Importer | null>(null);
  const [openErr, setOpenErr] = useState("");
  const [section, setSection] = useState("#top");
  const vRef = useRef<any>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const opens = useRef(0);
  const stepsSeen = useRef<Set<string>>(new Set());

  const openImporter = useCallback(async (via: Via) => {
    const v = vRef.current;
    const st = sRef.current;
    const review = via === "review link";
    const own = !!st.dmo && !review && st.dmode !== 1;
    const preload = !own && (via === "skip link" || review || !!v.dmPreload);
    track("demo_importer_opened", {
      industry: v.dmIndustry,
      mode: review ? "headless" : "embedded",
      own_file: own,
      via,
    });
    setOpenErr("");
    const style: Record<string, any> = { ...(v.dmStyle || {}) };
    if (window.matchMedia && window.matchMedia(MOBILE).matches) {
      style.global = { ...(style.global || {}), fullScreen: true };
    }
    const settings: Record<string, any> = { ...v.dmSettings };
    if (Object.keys(style).length) settings.styleOverrides = style;
    // The review link is a file Dromo could not finish: it opens on the cells to fix.
    if (review) settings.invalidDataBehavior = "BLOCK_SUBMIT";
    if (preload) {
      try {
        settings.initialFile = await sampleFile(v.dmFileName);
      } catch {
        setOpenErr("The sample file did not load. Download it above and drop it into the importer.");
      }
    }
    stepsSeen.current = new Set(["upload"]);
    track("demo_importer_step", { step: "upload" });
    opens.current += 1;
    setImp({
      n: opens.current,
      via,
      fields: v.dmFields,
      settings,
      industry: v.dmIndustry,
      bi: ["BLOCK_SUBMIT", "REMOVE_INVALID_ROWS", "INCLUDE_INVALID_ROWS"].indexOf(settings.invalidDataBehavior),
      own,
      invalid: settings.invalidDataBehavior,
    });
  }, []);

  const share = useCallback((fields: DemoField[]) => {
    const url = shareUrl(fields, vRef.current.dmImportId);
    try {
      navigator.clipboard.writeText(url);
    } catch {
      /* the button still says the link was made; the address bar has it too */
    }
    window.history.replaceState(null, "", url);
    track("demo_share_link_copied");
  }, []);

  const logic = useMemo(
    () => new DemoLogic(setState, { open: openImporter, track, share }),
    [setState, openImporter, share]
  );
  const v: any = logic.dmVals(s);
  vRef.current = v;

  // Industry slugs in page order, for ?industry= links.
  const slugs = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < v.dmInd.length; i++) out.push(logic.dmVals({ dmi: i }).dmIndustry);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logic]);

  // Links in: ?industry=, ?mode=headless, ?schema= (old Schema Builder links too), and the old
  // #builder and #fastTrack anchors.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const o: Record<string, any> = {};
    const i = slugs.indexOf(q.get("industry") || "");
    if (i >= 0) o.dmi = i;
    if (q.get("mode") === "headless") o.dmode = 1;
    const shared = readSharedFields();
    if (shared) o.dmcf = shared;
    setState(o);
    let hash = window.location.hash;
    if (hash === "#builder") hash = "#build";
    if (hash === "#fastTrack") hash = "#top";
    if (shared && !hash) hash = "#build";
    if (hash !== window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search + hash);
    }
    if (hash) {
      window.setTimeout(() => document.querySelector(hash)?.scrollIntoView?.(), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the address in step with the industry and mode, so it can be sent on.
  const firstUrl = useRef(true);
  useEffect(() => {
    if (firstUrl.current) {
      firstUrl.current = false;
      return;
    }
    const url = new URL(window.location.href);
    if (s.dmi !== undefined) url.searchParams.set("industry", v.dmIndustry);
    if (s.dmode === 1) url.searchParams.set("mode", "headless");
    else url.searchParams.delete("mode");
    if (!s.dmcf) url.searchParams.delete("schema");
    window.history.replaceState(null, "", url.toString());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.dmi, s.dmode, s.dmcf]);

  // Which section the bar marks as current.
  useEffect(() => {
    const ids = TABS.map(([, h]) => h);
    const onScroll = () => {
      let cur = ids[0];
      ids.forEach((h) => {
        const el = document.querySelector(h);
        if (el && el.getBoundingClientRect().top < 140) cur = h;
      });
      setSection(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const book = useCallback((placement: string) => track("demo_book_demo_clicked", { placement }), []);

  const stepOnce = (name?: string) => {
    if (!name || stepsSeen.current.has(name)) return;
    stepsSeen.current.add(name);
    track("demo_importer_step", { step: name });
  };

  const onResults = (data: any[], metadata: any) => {
    const run = imp;
    if (!run) return;
    const rows = Array.isArray(data) ? data : [];
    track("demo_import_finished", {
      industry: run.industry,
      rows_out: rows.length,
      invalid_data_behavior: run.invalid,
    });
    setImp(null);
    if (run.via === "review link") {
      setState({ dmfx: true, dmr: true, dmrt: 0 });
    } else {
      const errRows: number[] = (metadata && metadata.rowsWithError) || [];
      const fieldsMeta: Record<string, any> = (metadata && metadata.fields) || {};
      const matched = run.fields.filter((f) => {
        const m = fieldsMeta[f.key];
        return m && (m.fileHeader || (m.fileHeaders && m.fileHeaders.some((h: any) => h)));
      }).length;
      // "In" is only shown when it can be worked out: with Remove, the rows out plus the rows
      // left out; otherwise every row comes out.
      const inN = run.bi === 1 ? rows.length + errRows.length : rows.length;
      setState({
        res: {
          rows,
          inN,
          errRows,
          errors: (metadata && metadata.errors) || [],
          matched,
          fields: run.fields,
          bi: run.bi,
          own: run.own,
        },
        dmrt: 0,
      });
    }
    window.setTimeout(() => document.querySelector("#result")?.scrollIntoView?.({ behavior: "smooth" }), 50);
  };

  const outCols = v.dmOCols as number | undefined;

  return (
    <Shell formula={v.dmF} section={section} onBook={book}>
      <section className="sec hero-sec" style={{ paddingTop: 24, paddingBottom: 72 }}>
        <div className="lab">Live demo</div>
        <div className="dmh">
          <h1 className="h h1 ph1" style={{ marginTop: 8 }}>
            Bring a messy file. <span className="pick">Leave with clean rows</span>.
          </h1>
          <p style={{ fontSize: 18, lineHeight: "28px", color: "#4B5565", maxWidth: 620, margin: 0 }}>
            This is the real Dromo importer, the same one teams embed in their products. Pick a sample file from
            your industry or use your own, run it through the importer, or send it through the Headless API. No
            sign-up.
          </p>
        </div>
        <div className="dmmode" role="tablist" aria-label="Demo mode">
          {v.dmModes.map((mo: any) => (
            <button key={mo.t} role="tab" aria-selected={mo.on === "true"} onClick={mo.pick}>
              {mo.t}
            </button>
          ))}
        </div>
        <div className="dmx">
          <div className="dmcol dmpick">
            <div className="dmct">
              <span className="m">1</span>Pick a file
            </div>
            <div className="dmlist" role="radiogroup" aria-label="Sample file">
              {v.dmInd.map((it: any) => (
                <button key={it.f} className="dmi" role="radio" aria-checked={it.on === "true"} onClick={it.pick}>
                  <strong>{it.t}</strong>
                  <span className="m">{it.f}</span>
                </button>
              ))}
            </div>
            {v.dmEmb && (
              <button className="dmown" aria-pressed={v.dmOwnOn === "true"} onClick={v.dmOwn}>
                <strong>Use your own file</strong>
                <span>CSV, TSV, XLS, XLSX or XML</span>
              </button>
            )}
            {v.dmHl && (
              <p className="dmpickn">
                Headless mode runs on the sample files. To try your own file, use the embedded importer, where it
                stays in your browser.
              </p>
            )}
          </div>

          <div className="dmcol dmmid">
            {v.dmEmb && (
              <div className="dmflow">
                {v.dmSample && (
                  <div className="dmfs">
                    <span className="m">2</span>
                    <div>
                      <strong>Download the sample file</strong>
                      <p>100 rows with the problems below built in.</p>
                    </div>
                    <a
                      className="dmdl"
                      href={SAMPLES + v.dmFileName}
                      download={v.dmFileName}
                      onClick={() => track("demo_file_downloaded", { industry: v.dmIndustry, file: v.dmFileName })}
                    >
                      {v.dmDl}
                    </a>
                  </div>
                )}
                {v.dmOwnX && (
                  <div className="dmfs">
                    <span className="m">2</span>
                    <div>
                      <strong>Have your own file ready</strong>
                      <p>{v.dmOwnT}</p>
                    </div>
                    <a className="dmdl" href="#build">
                      Set your fields
                    </a>
                  </div>
                )}
                <div className="dmfs">
                  <span className="m">3</span>
                  <div>
                    <strong>Import it with Dromo</strong>
                    <p>{v.dmPriv}</p>
                  </div>
                  <button className="dmgo" onClick={v.dmOpen}>
                    {v.dmOpenL}
                  </button>
                </div>
                {v.dmSample && (
                  <button className="dmskip" onClick={v.dmSkip}>
                    In a hurry? Skip the download and open the importer with this file loaded →
                  </button>
                )}
                {openErr && <p className="dmerr">{openErr}</p>}
              </div>
            )}

            {v.dmHl && (
              <div className="dmhl">
                <div className="dmfs">
                  <span className="m">2</span>
                  <div>
                    <strong>Send the file through the Headless API</strong>
                    <p>No importer on screen. The same file goes in by API and clean rows come back as JSON.</p>
                  </div>
                  <button className="dmgo" onClick={v.dmHRun}>
                    {v.dmHRunL}
                  </button>
                </div>
                <div className="dmhset">
                  <span className="lab">Rows with errors</span>
                  <div className="dmseg">
                    {v.dmBad.map((b: any) => (
                      <button key={b.t} aria-pressed={b.on === "true"} onClick={b.pick}>
                        {b.t}
                      </button>
                    ))}
                  </div>
                  <span>
                    Block sends the file to a person. Remove and Keep finish with no person, as long as Dromo can
                    work out the header and columns.
                  </span>
                </div>
                <div className="dmhcs">
                  {v.dmHChips.map((c: any) => (
                    <span key={c.t} className={c.cls}>
                      {c.t}
                    </span>
                  ))}
                </div>
                {v.dmHNeeds && (
                  <div className="dmhn">
                    <div>
                      <strong>This file needs a person</strong>
                      <p>
                        Rows with errors are set to block the import, so Dromo returns a review link. Whoever opens it
                        lands in the importer, on the cells to fix.
                      </p>
                    </div>
                    <button className="dmgo" onClick={v.dmHReview}>
                      Open the review link
                    </button>
                  </div>
                )}
                {v.dmHDone && (
                  <div className="dmhn ok">
                    <div>
                      <strong>Import successful</strong>
                      <p>{v.dmHDoneT}</p>
                    </div>
                    <button
                      className="dmgo"
                      onClick={() => {
                        v.dmHShow();
                        window.setTimeout(() => document.querySelector("#result")?.scrollIntoView?.({ behavior: "smooth" }), 50);
                      }}
                    >
                      See the rows
                    </button>
                  </div>
                )}
                {v.dmHSent && (
                  <div className="stcode m dmterm">
                    <div className="stcbar">
                      <span>terminal</span>
                      <span>The API calls behind it</span>
                    </div>
                    <Code lines={v.dmHTerm} />
                  </div>
                )}
                {openErr && <p className="dmerr">{openErr}</p>}
              </div>
            )}

            {v.dmOwnX && (
              <div className="dmowndz">
                <strong>Your file never leaves your browser</strong>
                <span>
                  CSV, TSV, XLS, XLSX or XML. Pick the industry on the left whose fields are closest to yours, or set
                  your own under Your fields.
                </span>
              </div>
            )}

            {v.dmSample && (
              <>
                <div className="dmfile">
                  <div className="dmfbar m">
                    <span>{v.dmFile}</span>
                    <span>{v.dmMeta}</span>
                  </div>
                  <div className="dmsheet">
                    <div className="dmrn m">1</div>
                    <div className="dmtl">{v.dmTitle}</div>
                    <div className="dmrn m">2</div>
                    <div className="dmtl"> </div>
                    <div className="dmrn m">3</div>
                    <div className="dmhr">
                      {v.dmHead.map((h: any, i: number) => (
                        <div className="dmc hd" key={i}>
                          {h.t}
                        </div>
                      ))}
                    </div>
                    <div className="dmrn m dmrns">
                      <span>4</span>
                      <span>5</span>
                      <span>6</span>
                      <span>7</span>
                      <span>8</span>
                    </div>
                    <div className="dmg">
                      <Cells cells={v.dmGrid} />
                    </div>
                  </div>
                  <div className="dmkey m">
                    <span className="k fix"></span>Dromo fixes it<span className="k bad"></span>
                    {v.dmKeyB}
                    <span className="dmscr">scroll sideways →</span>
                  </div>
                </div>
                <div className="dmdo">
                  <div className="dmct">
                    <span className="m">→</span>What Dromo does with this file
                  </div>
                  {v.dmSteps.map((st: any) => (
                    <div className="dmst" key={st.n}>
                      <span className="m">{st.n}</span>
                      <div>
                        <strong>{st.t}</strong>
                        <p>{st.d}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {v.dmEmb && (
            <div className="dmcol dmset">
              <div className="dmct">
                <span className="m opt">+</span>Turn features on<em>optional</em>
              </div>
              <p className="dmsetn">{v.dmGrpN}</p>
              {v.dmGrp.map((g: any) => (
                <div className="dmacc" key={g.t}>
                  <button className="dmah" aria-expanded={g.exp === "true"} onClick={g.pick}>
                    <strong>{g.t}</strong>
                    <span className="m">{g.cnt}</span>
                  </button>
                  {g.open && (
                    <div>
                      {g.items.map((tg: any) => (
                        <button
                          key={tg.k + tg.t}
                          className="dmtg"
                          role="switch"
                          aria-checked={tg.on === "true"}
                          onClick={tg.flip}
                        >
                          <span className="sw" aria-hidden="true"></span>
                          <span className="tx">
                            <strong>{tg.t}</strong>
                            <span>{tg.d}</span>
                            <code className="m">{tg.k}</code>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="dmacc">
                <button className="dmah" aria-expanded={v.dmG4x === "true"} onClick={v.dmG4p}>
                  <strong>Rows with errors</strong>
                  <span className="m">{v.dmG4c}</span>
                </button>
                {v.dmG4 && (
                  <div className="dmgrp">
                    <div className="dmseg">
                      {v.dmBad.map((b: any) => (
                        <button key={b.t} aria-pressed={b.on === "true"} onClick={b.pick}>
                          {b.t}
                        </button>
                      ))}
                    </div>
                    <p>{v.dmBadD}</p>
                    <code className="m">invalidDataBehavior</code>
                  </div>
                )}
              </div>
              <div className="dmacc">
                <button className="dmah" aria-expanded={v.dmG5x === "true"} onClick={v.dmG5p}>
                  <strong>Language and look</strong>
                  <span className="m">{v.dmG5c}</span>
                </button>
                {v.dmG5 && (
                  <div>
                    <div className="dmgrp">
                      <div className="lab">Language</div>
                      <div className="dmchips">
                        {v.dmLoc.map((l: any) => (
                          <button key={l.t} aria-pressed={l.on === "true"} onClick={l.pick}>
                            {l.t}
                          </button>
                        ))}
                      </div>
                      <p>12 of 34 languages shown. One setting switches the whole importer.</p>
                    </div>
                    <div className="dmgrp">
                      <div className="lab">Look</div>
                      <div className="dmchips">
                        {v.dmTh.map((t: any) => (
                          <button key={t.t} aria-pressed={t.on === "true"} onClick={t.pick}>
                            <i style={{ background: t.sw.replace("background:", "") }}></i>
                            {t.t}
                          </button>
                        ))}
                      </div>
                      <p>White label: your colors, your fonts, no Dromo branding.</p>
                    </div>
                  </div>
                )}
              </div>
              <a
                className="m dget"
                href="https://developer.dromo.io/reference/settings/settings"
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: "14px 18px 18px" }}
              >
                Read the docs: every setting →
              </a>
            </div>
          )}

          {v.dmHl && (
            <div className="dmcol dmset">
              <div className="dmct">
                <span className="m opt">i</span>Where headless fits
              </div>
              {v.dmHFacts.map((f: any) => (
                <div className="dmhf" key={f.t}>
                  <strong>{f.t}</strong>
                  <p>{f.d}</p>
                </div>
              ))}
              <a
                className="m dget"
                href="https://developer.dromo.io/getting-started/headless"
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: "14px 18px 18px" }}
              >
                Read the docs: Headless quickstart →
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="sec" id="result" style={{ background: "#fff" }}>
        <div className="lab">What your app receives</div>
        <h2 className="h h2">
          Clean rows, <span className="pick">straight into your code</span>.
        </h2>
        <p style={{ fontSize: 18, lineHeight: "28px", color: "#4B5565", maxWidth: 760, margin: "16px 0 0" }}>{v.dmResP}</p>
        <div className="dmres">
          {v.dmShown && (
            <div className={"dmsum" + (s.res ? " cols" : "")} style={s.res ? ({ "--n": v.dmSum.length } as any) : undefined}>
              {v.dmSum.map((x: any) => (
                <div key={x.k}>
                  <span className="lab">{x.k}</span>
                  <strong>{x.v}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="dmrt" role="tablist" aria-label="Result view">
            {v.dmRT.map((t: any) => (
              <button key={t.t} role="tab" aria-selected={t.on === "true"} onClick={t.pick}>
                {t.t}
              </button>
            ))}
            {v.dmShown && (
              <button className="dmagain" onClick={v.dmReset}>
                Run it again
              </button>
            )}
          </div>
          {v.dmWaitOn && (
            <div className="dmwait">
              <p>{v.dmWaitT}</p>
            </div>
          )}
          {v.dmRows && (
            <div className={"dmout" + (outCols ? " cols" : "")} style={outCols ? ({ "--n": outCols } as any) : undefined}>
              <div className="dmoh">
                {v.dmOHead.map((h: any, i: number) => (
                  <div className="dmc hd" key={i}>
                    {h.t}
                  </div>
                ))}
              </div>
              <div className="dmog">
                <Cells cells={v.dmOGrid} />
              </div>
              <p className="m dmcap">{v.dmOCap}</p>
            </div>
          )}
          {v.dmJson && (
            <div className="stcode m dmjs">
              <div className="stcbar">
                <span>{v.dmOutL}</span>
                <span>rows</span>
              </div>
              <Code lines={v.dmOut} />
            </div>
          )}
          {v.dmCode && (
            <div className="stcode m dmcd">
              <div className="dvtabs" role="tablist" aria-label="Framework">
                {v.dmFwTabs.map((tb: any) => (
                  <button key={tb.t} role="tab" aria-selected={tb.on === "true"} onClick={tb.pick}>
                    {tb.t}
                  </button>
                ))}
              </div>
              <div className="dvinst">
                <span>
                  <i>$</i> {v.dmInstall}
                </span>
                <button onClick={v.dmCopyI}>{v.dmCopyIL}</button>
              </div>
              <Code lines={v.dmCodeL} />
              <div className="dvfoot">
                <a href={v.dmDoc} target="_blank" rel="noopener noreferrer">
                  Read the {v.dmDocL} →
                </a>
                <span className="dvnote">{v.dmCodeNote}</span>
                <button onClick={v.dmCopyC}>{v.dmCopyCL}</button>
              </div>
            </div>
          )}
          {v.dmShown && (
            <div className="dmnext">
              <div>
                <strong>{s.res && s.res.own ? "That was your file." : "That was a sample file."}</strong>
                <span>
                  {s.res && s.res.own
                    ? "See how it fits your product, with a Dromo engineer."
                    : "See the same thing on the file your customers actually send."}
                </span>
              </div>
              <a className="b1" href={BOOK} onClick={() => book("after_results")}>
                Book a demo
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="sec" id="build">
        <div className="lab">Your fields</div>
        <h2 className="h h2">
          Try it with <span className="pick">your own schema</span>.
        </h2>
        <p style={{ fontSize: 18, lineHeight: "28px", color: "#4B5565", maxWidth: 760, margin: "16px 0 0" }}>
          Rename the fields, set types and rules, then run the importer on them. Copy the link to show your team the
          exact setup.
        </p>
        <div className="dmbf">
          <div className="dmbfh m">
            <span>
              {v.dmBFFrom}
              {v.dmBReset && (
                <>
                  {" "}
                  <button className="dmdel" style={{ border: 0, background: "none", color: "#0052CC", cursor: "pointer", font: "inherit", padding: 0 }} onClick={v.dmBReset}>
                    Start over
                  </button>
                </>
              )}
            </span>
            <span>Required and Unique: click to switch. The code above follows.</span>
          </div>
          <div className="dmbfr dmbfhd lab">
            <span>#</span>
            <span>Label</span>
            <span>Key</span>
            <span>Type</span>
            <span>Required</span>
            <span>Unique</span>
          </div>
          {v.dmBF.map((f: any) => (
            <div className="dmbfr" key={f.n}>
              <span className="m">
                {f.n}
                {f.del && (
                  <button className="dmdel" onClick={f.del} aria-label={"Remove " + f.l}>
                    ×
                  </button>
                )}
              </span>
              <input className="dmin" value={f.l} aria-label={"Label for field " + f.n} onChange={(e) => f.setL(e.target.value)} />
              <input className="dmin m" value={f.k} aria-label={"Key for field " + f.n} onChange={(e) => f.setK(e.target.value)} />
              <select className="dmin" value={f.ty} aria-label={"Type for field " + f.n} onChange={(e) => f.setTy(e.target.value)}>
                {f.tyOpts.map((o: any) => (
                  <option key={o.v} value={o.v}>
                    {o.t}
                  </option>
                ))}
              </select>
              <button className="dmck" aria-pressed={f.req === "true"} onClick={f.fr} aria-label="Required"></button>
              <button className="dmck" aria-pressed={f.uni === "true"} onClick={f.fu} aria-label="Unique"></button>
            </div>
          ))}
          <div className="dmbff">
            <button className="dmadd" onClick={v.dmBAdd}>
              + Add a field
            </button>
            <span></span>
            <button
              className="dmgo2"
              onClick={() => {
                v.dmBRun();
                document.querySelector("#top")?.scrollIntoView?.({ behavior: "smooth" });
              }}
            >
              Run with these fields
            </button>
            <button className="dmadd" onClick={v.dmBShare}>
              {v.dmBShareL}
            </button>
          </div>
        </div>
        <p className="m" style={{ fontSize: 12, lineHeight: "20px", color: "#5B6472", margin: "12px 0 0" }}>
          For your real schemas, Schema Studio in the dashboard does the same and loads by schemaId.{" "}
          <a href="https://developer.dromo.io/guides/schema-builder" target="_blank" rel="noopener noreferrer" style={{ color: "#0052CC" }}>
            Read the docs →
          </a>
        </p>
      </section>

      <section className="sec" id="more" style={{ background: "#fff" }}>
        <div className="lab">More to try</div>
        <h2 className="h h2">
          What the importer does <span className="pick">past the basics</span>.
        </h2>
        <div className="nfg dmm">
          {v.dmMore.map((mo: any) => (
            <a key={mo.n} href={mo.url} target="_blank" rel="noopener noreferrer">
              <span className="m">{mo.n}</span>
              <strong>{mo.t}</strong>
              <p>{mo.d}</p>
              <span className="m dget" style={{ textTransform: "none", color: "#0052CC", letterSpacing: 0, marginTop: "auto", paddingTop: 10 }}>
                Read the docs →
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="sec dk ruled" id="cta" style={{ paddingTop: 112, paddingBottom: 112 }}>
        <h2 className="h ctah" style={{ fontSize: 64, lineHeight: "68px", maxWidth: 900 }}>
          See it on <span className="pick">your real file</span>.
        </h2>
        <p style={{ fontSize: 20, lineHeight: "30px", color: "#A0A7B4", maxWidth: 640, margin: "20px 0 0" }}>
          45 minutes with a Dromo engineer. Bring the file your customers actually send.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 36, flexWrap: "wrap" }}>
          <a className="b1" href={BOOK} onClick={() => book("closing")}>
            Book a demo
          </a>
          <a className="b2" href="https://developer.dromo.io" target="_blank" rel="noopener noreferrer">
            Read the docs
          </a>
        </div>
      </section>

      {imp && (
        <DromoUploader
          key={imp.n}
          open
          licenseKey={LICENSE_KEY}
          fields={toImporterFields(imp.fields)}
          settings={imp.settings as any}
          user={{ id: "demo-visitor" }}
          onResults={onResults}
          onCancel={() => setImp(null)}
          onUserEvent={(e: any) => stepOnce(STEP_NAMES[e?.payload?.step])}
          stepHooks={[
            { type: "UPLOAD_STEP" as any, callback: () => stepOnce("header") },
            { type: "REVIEW_STEP" as any, callback: () => stepOnce("review") },
          ]}
        />
      )}
    </Shell>
  );
};

export default DemoPage;
