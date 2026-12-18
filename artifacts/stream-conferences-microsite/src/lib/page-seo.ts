// Per-page SEO for the MAIN website (streamconferences.com).
//
// Conference microsites do their own SEO from each conference's saved settings
// (pages/microsite/layout.tsx); nothing here applies to them. This file is used only from the
// main-site branch of App.tsx.
const SITE_NAME = 'Stream Conferences';
const DEFAULT_IMAGE_PATH = '/logo.png';
const DESCRIPTION_MAX = 160;
const TITLE_MAX = 60;

export interface PageSeo {
  title: string;
  description: string;
  /** Address used for the canonical link and og:url. Defaults to the current path. */
  path?: string;
  /** Keeps the page out of search results (thank-you page, unknown addresses, missing items). */
  noindex?: boolean;
  /** Share image; relative addresses are made absolute. Defaults to the site logo. */
  image?: string;
  /** og:type. Defaults to "website". */
  type?: 'website' | 'article' | 'profile';
  /** schema.org data to publish for this page. */
  jsonLd?: Record<string, unknown>;
}

const withSite = (page: string) => `${page} | ${SITE_NAME}`;

/** "<text> | Stream Conferences", with the text shortened so the whole title stays within ~60 characters. */
export function fitTitle(text: string): string {
  const suffix = ` | ${SITE_NAME}`;
  const room = TITLE_MAX - suffix.length;
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return SITE_NAME;
  if (clean.length <= room) return `${clean}${suffix}`;
  // Cut at a word boundary (not mid-word) and drop trailing punctuation before the ellipsis.
  const cut = clean.slice(0, room - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const short = (lastSpace > room * 0.5 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, '');
  return `${short}…${suffix}`;
}

/** Plain-text summary of rich text: tags and entities removed, cut at a word boundary. */
export function toSummary(source: string | undefined | null, max = DESCRIPTION_MAX): string {
  if (!source) return '';
  // DOMParser builds an inert document: nothing in the markup is executed or loaded.
  const text = (new DOMParser().parseFromString(String(source), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`;
}

const ORGANIZATION_LD = (origin: string): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${origin}/#organization`, name: SITE_NAME, url: `${origin}/`, logo: `${origin}${DEFAULT_IMAGE_PATH}` },
    { '@type': 'WebSite', '@id': `${origin}/#website`, name: SITE_NAME, url: `${origin}/`, publisher: { '@id': `${origin}/#organization` } },
  ],
});

export const NOT_FOUND_SEO: PageSeo = {
  title: withSite('Page Not Found'),
  description: 'The page you are looking for could not be found.',
  noindex: true,
};

/** Title and description for every static page of the main website, keyed by path. */
const PAGES: Record<string, PageSeo> = {
  '/': {
    title: `${SITE_NAME} | Connecting Minds, Advancing Science`,
    description: 'Stream Conferences brings academia, industry and clinical excellence together on one global stage. Explore upcoming conferences, speakers and programs.',
  },
  '/about': {
    title: withSite('About Us'),
    description: 'Learn how Stream Conferences connects academia, industry and clinical excellence on one global stage, bridging discovery and global impact.',
  },
  '/why-us': {
    title: withSite('Why Choose Us'),
    description: 'A platform built on scholarly depth, international networking and enduring research impact across interdisciplinary domains.',
  },
  '/conferences': {
    title: withSite('Upcoming Conferences'),
    description: 'Find your space to present ideas, exchange knowledge and inspire progress. Browse the Stream Conferences calendar of events.',
  },
  '/program': {
    title: withSite('Conference Program'),
    description: 'The program is organized around translation: what we know, what we can test, and what we can build together.',
  },
  '/speakers': {
    title: withSite('Speakers & Organizing Committee'),
    description: 'Meet the organizing committee and invited faculty shaping the scientific agenda of Stream Conferences events.',
  },
  '/abstract-submission-guidelines': {
    title: withSite('Abstract Submission Guidelines'),
    description: 'Everything authors and presenters need to prepare and submit an abstract for a Stream Conferences event.',
  },
  '/guidelines': {
    title: withSite('Conference Guidelines'),
    description: 'Essential guidance to help you prepare, participate and present with impact at Stream Conferences events.',
  },
  '/brochure': {
    title: withSite('Company Brochure'),
    description: 'Download the Stream Conferences brochure: tracks, program architecture, venue notes and the details that help you make the most of our events.',
  },
  '/venues': {
    title: withSite('Conference Venues'),
    description: 'Explore the venues available for Stream Conferences events.',
  },
  '/sponsors': {
    title: withSite('Sponsorship Opportunities'),
    description: 'Showcase your brand and connect with global experts. Explore sponsorship options and build lasting partnerships with Stream Conferences.',
  },
  '/exhibitors': {
    title: withSite('Exhibitors'),
    description: 'Organizations showcasing the tools, services and ideas shaping their fields at Stream Conferences events.',
  },
  '/gallery': {
    title: withSite('Gallery'),
    description: 'Explore the people, moments and ideas behind every Stream Conferences event.',
  },
  '/blog': {
    title: withSite('Blog'),
    description: 'Fresh perspectives, research insights and conversations from the Stream Conferences community.',
  },
  '/faq': {
    title: withSite('FAQ'),
    description: 'Quick answers on abstract submissions, registration, presentations and participation at Stream Conferences events.',
  },
  '/contact': {
    title: withSite('Contact Us'),
    description: 'Get in touch with Stream Conferences about research participation, partnerships and collaboration. We are here to help.',
  },
  '/terms': {
    title: withSite('Terms & Conditions'),
    description: 'Terms of attendance, cancellation policies, intellectual property rights and the code of conduct for all Stream Conferences participants.',
  },
  '/thank-you': {
    title: withSite('Thank You'),
    description: 'Thank you for your submission to Stream Conferences.',
    noindex: true,
  },
};

/** Both /venue and /venues show the same page; the plural address is the canonical one. */
const ALIASES: Record<string, string> = { '/venue': '/venues' };

const normalize = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path) || '/';

/** SEO for a static main-site path, or the "not found" SEO for an unknown one. */
export function seoForPath(path: string): PageSeo {
  const clean = normalize(path);
  const key = ALIASES[clean] || clean;
  const page = PAGES[key];
  if (!page) return NOT_FOUND_SEO;
  return { ...page, path: key };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}='${key}']`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

const LD_ID = 'stream-main-jsonld';

/** Writes the page's title, description, canonical link, robots rule and sharing tags into <head>. */
export function applyPageSeo(seo: PageSeo): void {
  if (typeof document === 'undefined') return;
  const { origin, pathname } = window.location;
  const pageUrl = `${origin}${normalize(seo.path || pathname)}`;
  const imageUrl = new URL(seo.image || DEFAULT_IMAGE_PATH, `${origin}/`).href;
  const description = seo.description.length > DESCRIPTION_MAX ? toSummary(seo.description) : seo.description;

  document.title = seo.title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', seo.noindex ? 'noindex, follow' : 'index, follow');

  let canonical = document.head.querySelector<HTMLLinkElement>("link[rel='canonical']");
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = pageUrl;

  upsertMeta('property', 'og:title', seo.title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', pageUrl);
  upsertMeta('property', 'og:type', seo.type || 'website');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('name', 'twitter:card', seo.image ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', seo.title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', imageUrl);

  document.getElementById(LD_ID)?.remove();
  const ld = seo.jsonLd || (normalize(seo.path || pathname) === '/' ? ORGANIZATION_LD(origin) : null);
  if (ld) {
    const script = document.createElement('script');
    script.id = LD_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(ld); // textContent: never parsed as HTML
    document.head.appendChild(script);
  }
}
