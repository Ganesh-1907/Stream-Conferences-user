// Google Tag Manager for the MAIN website only (streamconferences.com).
//
// Conference microsites must NOT use this: their tracking codes come from each conference's own
// SEO settings in the admin hub (see pages/microsite/layout.tsx). It is therefore loaded from the
// main-site branch of App.tsx and never added to index.html, which the microsites share.
export const MAIN_SITE_GTM_ID = 'GTM-NT9HM5LB';

const SCRIPT_MARKER = 'data-main-site-gtm';

/** Adds the Tag Manager loader once; calling it again does nothing. */
export function loadMainSiteTagManager(): void {
  if (typeof document === 'undefined') return;
  if (document.querySelector(`script[${SCRIPT_MARKER}]`)) return;

  const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  const dataLayer = w.dataLayer;
  if (!w.gtag) {
    // Must push the `arguments` object itself (not a spread array); Google's tags expect that shape.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      dataLayer.push(arguments);
    };
  }
  dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  w.gtag('js', new Date());

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(MAIN_SITE_GTM_ID)}`;
  script.setAttribute(SCRIPT_MARKER, '');
  document.head.appendChild(script);
}
