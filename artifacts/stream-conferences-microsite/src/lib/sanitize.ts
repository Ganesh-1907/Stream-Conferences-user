import DOMPurify from 'dompurify';

// Rich text written in the admin editor (event description, banners, track text, biographies, ...)
// is shown with dangerouslySetInnerHTML. It is cleaned here first so a script or an event handler
// such as onerror=... can never run in a visitor's browser, whoever managed to save it.

// Video / map embeds are kept, but only from these hosts and only over https.
const EMBED_HOSTS = [
  /^(www\.)?youtube\.com$/,
  /^(www\.)?youtube-nocookie\.com$/,
  /^player\.vimeo\.com$/,
  /^maps\.google\.com$/,
  /^(www\.)?google\.com$/
];

function embedAllowed(src: string | null): boolean {
  if (!src) return false;
  try {
    const url = new URL(src, window.location.href);
    if (url.protocol !== 'https:') return false;
    if (!EMBED_HOSTS.some((pattern) => pattern.test(url.hostname))) return false;
    // google.com is only allowed for Maps embeds.
    if (/google\.com$/.test(url.hostname) && url.hostname !== 'maps.google.com' && !url.pathname.startsWith('/maps')) return false;
    return true;
  } catch {
    return false;
  }
}

let hooksInstalled = false;
function installHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;
  // Links that open in a new tab must not get access to this page.
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

/** Returns `html` with anything that could execute script removed. Safe to pass to dangerouslySetInnerHTML. */
export function sanitizeHtml(html: unknown): string {
  if (typeof html !== 'string' || !html) return '';
  installHooks();
  const clean = DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['target', 'allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy']
  });
  if (!clean.includes('<iframe')) return clean;

  // Second pass for embeds: drop every iframe that is not from an allowed host.
  const doc = new DOMParser().parseFromString(clean, 'text/html');
  doc.querySelectorAll('iframe').forEach((frame) => {
    if (!embedAllowed(frame.getAttribute('src'))) {
      frame.remove();
    } else {
      frame.setAttribute('referrerpolicy', 'no-referrer');
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups');
    }
  });
  return doc.body.innerHTML;
}
