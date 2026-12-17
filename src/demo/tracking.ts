// Consent banner and event tracking, set up the way dromo.io does it (website repo:
// src/lib/components/common/CookieConsent.svelte and src/routes/+layout.svelte).
//
// - The banner is the same cookieconsent v2.9.1 library, loaded in public/index.html.
// - Google Tag Manager (GTM-54KTHXZN) loads only on dromo.io and its subdomains, never on
//   localhost or preview builds, and only once the visitor accepts analytics cookies.
// - Events go to the GTM dataLayer only after that consent. GTM forwards them to analytics and
//   HubSpot. Events never carry file contents or row values.

declare global {
  interface Window {
    dataLayer?: any[];
    initCookieConsent?: () => any;
    dromoCookieConsent?: any;
  }
}

const GTM_ID = "GTM-54KTHXZN";
const onDromoHost = () => /(^|\.)dromo\.io$/.test(window.location.hostname);

let consentCc: any = null;
let gtmLoaded = false;

const analyticsAllowed = (): boolean => {
  try {
    return !!consentCc && consentCc.allowedCategory("analytics");
  } catch {
    return false;
  }
};

const loadGtm = () => {
  if (gtmLoaded || !onDromoHost()) return;
  gtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
  document.head.appendChild(s);
};

const pushConsent = (categories: string[]) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "consent_update",
    analytics_consent: categories.includes("analytics") ? "granted" : "denied",
    ad_consent: categories.includes("advertising") ? "granted" : "denied",
  });
};

const onConsent = (cookie: { categories?: string[] }) => {
  const categories = (cookie && cookie.categories) || [];
  if (!categories.includes("analytics")) return;
  loadGtm();
  pushConsent(categories);
};

// EU visitors get analytics and advertising off by default, as on dromo.io.
const inEu = (): boolean => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return tz.startsWith("Europe/");
  } catch {
    return false;
  }
};

export const initConsent = () => {
  const start = () => {
    if (!window.initCookieConsent || consentCc) return false;
    const cc = window.initCookieConsent();
    consentCc = cc;
    // The footer "Manage cookies" button reopens the settings through this, as on dromo.io.
    window.dromoCookieConsent = cc;
    const eu = inEu();
    cc.run({
      current_lang: "en",
      autoclear_cookies: false,
      page_scripts: true,
      autorun: true,
      onAccept: onConsent,
      onChange: () => window.location.reload(),
      languages: {
        en: {
          consent_modal: {
            title: "We use cookies!",
            description:
              'We use cookies to provide, secure, and improve our service. You have the right to accept or decline certain cookies. <button type="button" data-cc="c-settings" class="cc-link">Let me choose</button>',
            primary_btn: { text: "Accept", role: "accept_all" },
            secondary_btn: { text: "Decline", role: "accept_necessary" },
          },
          settings_modal: {
            title: "Cookie settings",
            save_settings_btn: "Save settings",
            accept_all_btn: "Accept all",
            reject_all_btn: "Decline all",
            close_btn_label: "Close",
            blocks: [
              {
                title: "Cookie usage",
                description:
                  'This site uses cookies to provide, secure, and improve our service. Some cookies are required for technical reasons in order to deliver our service, and we refer to these as "essential." All other cookies are considered "non-essential." For each non-essential category, you may opt in or out whenever you want. For more detail, read the full <a href="https://dromo.io/legal/cookies" class="cc-link">cookie notice</a>.',
              },
              {
                title: "Essential",
                description:
                  "These cookies are strictly necessary to provide you with our service. Without these cookies, we could not deliver the service properly.",
                toggle: { value: "necessary", enabled: true, readonly: true },
              },
              {
                title: "Analytics",
                description:
                  "These cookies collect information about your usage of the site, in order to help us understand and improve how the site is used.",
                toggle: { value: "analytics", enabled: !eu },
              },
              {
                title: "Advertising",
                description:
                  "These cookies collect information about how you engage with the site and are used for analyzing ad conversion rates and providing targeted advertising.",
                toggle: { value: "advertising", enabled: !eu },
              },
              {
                title: "More information",
                description:
                  'For more information on cookies and your choices, please <a class="cc-link" href="mailto:privacy@dromo.io">contact us</a>.',
              },
            ],
          },
        },
      },
    });
    return true;
  };
  if (start()) return;
  // The library loads with defer; wait for it, but not forever.
  let tries = 0;
  const t = window.setInterval(() => {
    tries += 1;
    if (start() || tries > 100) window.clearInterval(t);
  }, 100);
};

export type DemoEvent =
  | "demo_industry_selected"
  | "demo_file_downloaded"
  | "demo_importer_opened"
  | "demo_importer_step"
  | "demo_import_finished"
  | "demo_setting_changed"
  | "demo_headless_run"
  | "demo_share_link_copied"
  | "demo_link_copied"
  | "demo_book_demo_clicked";

type Props = Record<string, string | number | boolean>;

/** Sends one demo event, only once the visitor has accepted analytics cookies. */
export const track = (event: DemoEvent | string, props: Props = {}) => {
  if (!analyticsAllowed()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...props });
};
