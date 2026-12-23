/**
 * Google Analytics. The measurement ID comes from VITE_GA_ID at build time, and
 * nothing loads outside the live site, so local play is never counted.
 */
const ID: string | undefined = import.meta.env.VITE_GA_ID;
const HOST = 'findbarry.30products30days.com';

type Params = Record<string, string | number | boolean>;
declare global { interface Window { dataLayer?: unknown[] } }

const on = !!ID && location.hostname === HOST;

// Google's tag only accepts the `arguments` object here, not an array.
function gtag(..._args: unknown[]) { (window.dataLayer ??= []).push(arguments); }

export function startAnalytics() {
  if (!on) return;
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
}

/** `send_to` keeps game events out of any other Google tag on the domain. */
export function track(event: string, params: Params = {}) {
  if (import.meta.env.DEV) console.debug('track', event, JSON.stringify(params));
  if (on) gtag('event', event, { ...params, send_to: ID });
}
