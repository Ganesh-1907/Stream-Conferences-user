import { useEffect, useState, useMemo, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { LiveChatWidget } from '../../components/live-chat-widget';
import {
  Mail, Phone, Globe, ExternalLink, ChevronDown,
  Menu, X, FileText, MapPin, MessageSquare,
  Sun, Moon, Layers, Presentation, Users, CalendarDays,
  Award, Building, FileCheck, HelpCircle, BookOpen, Download, Info,
  History, ArrowRight, Facebook, Twitter, Linkedin, Instagram, Youtube,
} from 'lucide-react';
import { withDownloadName } from '../../lib/download-name';

const SERVER_ORIGIN = import.meta.env.VITE_SERVER_ORIGIN || 'http://localhost:7867';
const MAIN_WEBSITE_URL = import.meta.env.VITE_MAIN_WEBSITE_URL || 'https://streamconferences.com';
const mediaUrl = (u: string): string => (!u ? '' : u.startsWith('http') ? u : `${SERVER_ORIGIN}${u}`);

export interface EventData {
  _id: string;
  eventId?: string;
  eventType: 'conference' | 'webinar';
  title: string;
  shortTitle?: string;
  slug?: string;
  subdomain?: string;
  description?: string;
  welcomeBannerTitle?: string;
  welcomeBannerDescription?: string;
  socialLinks?: { facebook?: string; twitter?: string; linkedin?: string; instagram?: string; youtube?: string };
  country?: string;
  theme?: string;
  themeColor?: string;
  heroThemeColor?: string;
  primaryColor?: string;
  colorTheme?: string;
  day?: string;
  month?: string;
  location?: string;
  venue?: string;
  venueAddress?: string;
  venueMapUrl?: string;
  eventDate?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  speaker?: string;
  brochureUrl?: string;
  bannerUrl?: string;
  logoUrl?: string;
  subjectImageUrl?: string;
  headerBanners?: string[];
  headerBannerLinks?: string[];
  fees?: { type: string; dateLabel: string; deadline?: string | Date; usd: number; gbp: number; eur: number }[];
  globalAddonTitle?: string;
  globalAddons?: { id?: string; title: string; levels: { id?: string; title: string; usd: number; gbp: number; eur: number }[] }[];
  accommodationFees?: { id?: string; title: string; usd: number; gbp: number; eur: number }[];
  tracks?: { title: string; description?: string; image?: string; referenceLinks?: { label: string; url: string }[] }[];
  organizerContact?: { name?: string; email?: string; phone?: string; website?: string; address?: string; country?: string; socials?: any };
  speakers?: { name: string; degree?: string; designation?: string; organization?: string; bio?: string; avatar?: string; linkedin?: string; twitter?: string; website?: string; topic?: string; isKeynote?: boolean; category?: string }[];
  program?: { dayNumber: number; date?: string; title?: string; description?: string; sessions: any[] }[];
  faqs?: { question: string; answer: string; category?: string; order?: number }[];
  partners?: { title: string; order?: number }[];
  sponsors?: { name?: string; logo?: string; title?: string; order?: number }[];
  mediaPartners?: { name?: string; logo?: string }[];
  exhibitors?: { title: string; order?: number }[];
  guidelines?: string;
  scientificProgramUrl?: string;
  organizingCommittee?: any[];
  termsAndConditions?: string;
  venueDetails?: { name?: string; address?: string; city?: string; state?: string; country?: string; pincode?: string; description?: string; mainImage?: string; subImages?: string[]; cityHighlights?: (string | { name?: string; image?: string; link?: string })[]; cityAttractions?: { name?: string; image?: string; link?: string }[]; images?: string[]; mapUrl?: string; directions?: string; parking?: string; accommodation?: string; nearestAirport?: string; importantDates?: { label?: string; date?: string | Date }[] };
  itinerary?: any[];
  about?: string;
  terms?: string;
  privacy?: string;
  registerSteps?: any[];
  brochure?: any;
  feeLevels?: any[];
  gtmCode?: string;
  gaCode?: string;
  mcCode?: string;
  metaTitle?: string;
  metaDescription?: string;
  pageMeta?: Record<string, { title?: string; description?: string; keywords?: string }>;
  cohorts?: Cohort[];
  currentCohort?: Cohort | null;
  activeCohort?: Cohort | null;
}

export interface Cohort {
  _id: string;
  courseType?: 'conference' | 'webinar';
  courseId?: string;
  cohortId?: string;
  year: number;
  batchNo: number;
  title?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  isCurrent?: boolean;
  label?: string;
  subdomain?: string | null;
  assignedMentor?: string | null;
  content?: Record<string, any>;
}

/**
 * Turns rich-text (HTML) content into a short plain-text summary for meta descriptions:
 * tags and entities are removed, whitespace is collapsed, and long text is cut at a word
 * boundary (search engines show roughly the first 155-160 characters).
 */
const META_DESCRIPTION_MAX = 160;
function toMetaSummary(html: string | undefined | null, max = META_DESCRIPTION_MAX): string {
  if (!html) return '';
  // DOMParser builds an inert document: nothing in the markup is executed or loaded.
  const text = (new DOMParser().parseFromString(html, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`;
}

/** Creates the <meta> tag if it does not exist yet, then sets its content. */
function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}='${key}']`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** schema.org needs ISO 8601 dates; returns '' for anything that is not a valid date. */
function toIsoDate(value: string | undefined | null): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function pageMetaKeyFor(location: string): string | undefined {
  if (location === '/') return 'homePage';
  const routeToKey: Record<string, string> = {
    '/about': 'aboutUs',
    '/speakers': 'renownedSpeakers',
    '/sponsors': 'sponsors',
    '/exhibitors': 'sponsors',
    '/sponsors-exhibitors': 'sponsors',
    '/partners': 'sponsors',
    '/media-partners': 'mediaPartners',
    '/tracks': 'tracks',
    '/faq': 'faq',
    '/guidelines': 'speakerGuidelines',
    '/venue': 'venue',
    '/contact': 'helpDesk',
    '/terms': 'termsAndConditions',
    '/register': 'registration',
    '/submit-abstract': 'abstractSubmission',
    '/brochure': 'conferenceBrochure',
    '/organizing-committee': 'organizingCommittee',
  };
  const match = Object.keys(routeToKey)
    .sort((a, b) => b.length - a.length)
    .find((p) => location === p || location.startsWith(p + '/') || location.startsWith(p + '?'));
  return match ? routeToKey[match] : undefined;
}

function formatDateRange(event: EventData): string {
  const start = event.startDate || event.eventDate;
  if (!start) return event.day && event.month ? `${event.month} ${event.day}` : '';
  const startD = new Date(start);
  const end = event.endDate ? new Date(event.endDate) : null;
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  if (end && end.getTime() !== startD.getTime()) {
    return `${startD.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`;
  }
  return startD.toLocaleDateString(undefined, opts);
}

function useTheme() {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = window.localStorage.getItem('stream-theme');
    if (stored) return stored === 'dark';
    return document.documentElement.classList.contains('dark');
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('stream-theme', dark ? 'dark' : 'light'); } catch { /* ignore */ }
  }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: ReactNode;
  show: boolean;
  isExternal?: boolean;
  isDownload?: boolean;
  downloadFilename?: string;
}

export function buildNavItems(event: EventData): NavItem[] {
  const items: NavItem[] = [
    { id: 'about', label: 'About', path: '/about', icon: <Layers size={16} />, show: Boolean(event.description) },
    { id: 'program', label: 'Program', path: '/program', icon: <Presentation size={16} />, show: Boolean(event.program?.length) },
    { id: 'speakers', label: 'Speakers', path: '/speakers', icon: <Users size={16} />, show: Boolean(event.speakers?.length) },
    { id: 'sponsors', label: 'Sponsors/Exhibitors', path: '/sponsors', icon: <Award size={16} />, show: true },
    { id: 'tracks', label: 'Tracks', path: '/tracks', icon: <Layers size={16} />, show: Boolean(event.tracks?.length) },
    { id: 'media-partners', label: 'Media Partners', path: '/media-partners', icon: <Award size={16} />, show: Boolean(event.mediaPartners?.length) },
    { id: 'faq', label: 'FAQ', path: '/faq', icon: <HelpCircle size={16} />, show: Boolean(event.faqs?.length) },
    { id: 'guidelines', label: 'Guidelines', path: '/guidelines', icon: <BookOpen size={16} />, show: Boolean(event.guidelines) },
    { id: 'venue', label: 'Venue', path: '/venue', icon: <MapPin size={16} />, show: Boolean(event.venueDetails?.name || event.venue || event.location) },
    { id: 'contact', label: 'Contact', path: '/contact', icon: <MessageSquare size={16} />, show: Boolean(event.organizerContact?.email || event.organizerContact?.phone) },
    { id: 'brochure', label: 'Brochure', path: '/brochure', icon: <Download size={16} />, show: Boolean(event.brochureUrl) },
    { id: 'scientific-program', label: 'Scientific Program', path: withDownloadName(mediaUrl(event.scientificProgramUrl || ''), event, 'scientificprogram'), icon: <Download size={16} />, show: Boolean(event.scientificProgramUrl), isDownload: true },
    { id: 'terms', label: 'Terms', path: '/terms', icon: <FileCheck size={16} />, show: true },
    { id: 'organizing-committee', label: 'Committee', path: '/organizing-committee', icon: <Users size={16} />, show: Boolean(event.organizingCommittee?.length) },
  ];
  return items.filter((s) => s.show);
}

function MicrositeHeader({ event, navItems }: { event: EventData; navItems: NavItem[] }) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileProgramOpen, setMobileProgramOpen] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { dark, toggle } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let iconLink = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      document.head.appendChild(iconLink);
    }
    if (event?.logoUrl) {
      iconLink.href = mediaUrl(event.logoUrl);
    } else {
      iconLink.href = '/logo-icon.png';
    }

    // 1. Browser Tab Title: per-page meta first, then metaTitle, then conference title
    const metaKey = pageMetaKeyFor(location);
    const pageMeta = metaKey
      ? (event?.pageMeta?.[metaKey] ?? (metaKey === 'tracks' ? event?.pageMeta?.scientificProgram : undefined))
      : undefined;
    const resolvedTitle = pageMeta?.title?.trim()
      || event?.metaTitle?.trim()
      || (event?.title ? `${event.title} · Stream Conferences` : 'Stream Conferences');
    document.title = resolvedTitle;

    // 2. Meta Description
    const metaDescContent = pageMeta?.description?.trim()
      || event?.metaDescription?.trim()
      // The conference description is rich text (HTML): use a short plain-text summary, never raw markup.
      || toMetaSummary(event?.description)
      || '';
    if (metaDescContent) {
      let metaDesc = document.querySelector<HTMLMetaElement>("meta[name='description']");
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = metaDescContent;
    }

    // 2b. Meta Keywords (per-page only)
    if (pageMeta?.keywords?.trim()) {
      let metaKeywords = document.querySelector<HTMLMetaElement>("meta[name='keywords']");
      if (!metaKeywords) {
        metaKeywords = document.createElement('meta');
        metaKeywords.name = 'keywords';
        document.head.appendChild(metaKeywords);
      }
      metaKeywords.content = pageMeta.keywords.trim();
    } else {
      // Moving to a page without keywords must not keep the previous page's keywords.
      document.querySelector("meta[name='keywords']")?.remove();
    }

    // 3. OpenGraph and Twitter Meta Tags
    let ogTitle = document.querySelector<HTMLMetaElement>("meta[property='og:title']");
    if (!ogTitle) {
      ogTitle = document.createElement('meta');
      ogTitle.setAttribute('property', 'og:title');
      document.head.appendChild(ogTitle);
    }
    ogTitle.content = resolvedTitle;

    let twitterTitle = document.querySelector<HTMLMetaElement>("meta[name='twitter:title']");
    if (!twitterTitle) {
      twitterTitle = document.createElement('meta');
      twitterTitle.name = 'twitter:title';
      document.head.appendChild(twitterTitle);
    }
    twitterTitle.content = resolvedTitle;

    if (metaDescContent) {
      let ogDesc = document.querySelector<HTMLMetaElement>("meta[property='og:description']");
      if (!ogDesc) {
        ogDesc = document.createElement('meta');
        ogDesc.setAttribute('property', 'og:description');
        document.head.appendChild(ogDesc);
      }
      ogDesc.content = metaDescContent;

      let twitterDesc = document.querySelector<HTMLMetaElement>("meta[name='twitter:description']");
      if (!twitterDesc) {
        twitterDesc = document.createElement('meta');
        twitterDesc.name = 'twitter:description';
        document.head.appendChild(twitterDesc);
      }
      twitterDesc.content = metaDescContent;
    }

    if (event?.logoUrl || event?.bannerUrl) {
      const imgUrl = mediaUrl(event.logoUrl || event.bannerUrl || '');
      let ogImg = document.querySelector<HTMLMetaElement>("meta[property='og:image']");
      if (!ogImg) {
        ogImg = document.createElement('meta');
        ogImg.setAttribute('property', 'og:image');
        document.head.appendChild(ogImg);
      }
      ogImg.content = imgUrl;
    }

    // 3b. Canonical URL, og:url / og:type / og:site_name and the Twitter card.
    // The canonical is the page's own address without query string or hash (keeps custom domains
    // and batch paths such as /b1 correct).
    const { origin, pathname } = window.location;
    const pageUrl = `${origin}${pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname}`;
    let canonical = document.head.querySelector<HTMLLinkElement>("link[rel='canonical']");
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;
    upsertMeta('property', 'og:url', pageUrl);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'Stream Conferences');
    const shareImage = event?.logoUrl || event?.bannerUrl ? mediaUrl(event.logoUrl || event.bannerUrl || '') : '';
    upsertMeta('name', 'twitter:card', shareImage ? 'summary_large_image' : 'summary');
    if (shareImage) {
      upsertMeta('name', 'twitter:image', shareImage);
    } else {
      document.head.querySelector("meta[name='twitter:image']")?.remove();
    }

    // 3c. Structured data (schema.org Event) for search engines. Only fields the event really has
    // are included; nothing (offers, prices, attendance mode) is invented. Replaced on every run so
    // navigating never leaves duplicates.
    const LD_ID = 'stream-event-jsonld';
    document.getElementById(LD_ID)?.remove();
    if (event?.title) {
      const startIso = toIsoDate(event.startDate || event.eventDate);
      const endIso = toIsoDate(event.endDate);
      const placeName = (event.venue || event.location || '').trim();
      const placeAddress = (event.venueAddress || event.location || '').trim();
      const summary = toMetaSummary(event.description);
      const eventLd: Record<string, any> = {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: event.title,
        url: `${origin}/`,
        eventStatus: 'https://schema.org/EventScheduled',
        organizer: { '@type': 'Organization', name: 'Stream Conferences' },
        ...(startIso ? { startDate: startIso } : {}),
        ...(endIso ? { endDate: endIso } : {}),
        ...(summary ? { description: summary } : {}),
        ...(shareImage ? { image: [shareImage] } : {}),
        ...(placeName ? { location: { '@type': 'Place', name: placeName, ...(placeAddress ? { address: placeAddress } : {}) } } : {}),
      };
      const ldScript = document.createElement('script');
      ldScript.id = LD_ID;
      ldScript.type = 'application/ld+json';
      ldScript.textContent = JSON.stringify(eventLd); // textContent: never parsed as HTML
      document.head.appendChild(ldScript);
    }

    // 4. Inject Google Tag Manager (GTM)
    if (event?.gtmCode?.trim()) {
      const gtmId = event.gtmCode.trim();
      if (!document.getElementById('stream-gtm-script')) {
        const script = document.createElement('script');
        script.id = 'stream-gtm-script';
        script.innerHTML = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'dataLayer','${gtmId}');`;
        document.head.appendChild(script);
      }
    }

    // 5. Inject Google Analytics (GA)
    if (event?.gaCode?.trim()) {
      const gaId = event.gaCode.trim();
      if (!document.getElementById('stream-ga-script')) {
        const scriptTag = document.createElement('script');
        scriptTag.id = 'stream-ga-script-src';
        scriptTag.async = true;
        scriptTag.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
        document.head.appendChild(scriptTag);

        const initScript = document.createElement('script');
        initScript.id = 'stream-ga-script';
        initScript.innerHTML = `window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}');`;
        document.head.appendChild(initScript);
      }
    }
  }, [event?.logoUrl, event?.bannerUrl, event?.title, event?.metaTitle, event?.metaDescription, event?.description, event?.gtmCode, event?.gaCode, event?.pageMeta, event?.startDate, event?.endDate, event?.eventDate, event?.venue, event?.venueAddress, event?.location, location]);

  const isActive = (path: string) => location === path;

  const isHomeTop = location === '/' && !scrolled;

  const navLinkCls = (path: string) => {
    const base = 'flex items-center gap-1.5 xl:gap-2 px-2.5 lg:px-3 xl:px-4 py-1.5 xl:py-2 text-xs lg:text-sm font-bold transition-all rounded-full whitespace-nowrap ';
    return isActive(path)
      ? base + 'bg-[hsl(var(--primary))] text-white font-black shadow-md'
      : base + 'text-slate-800 dark:text-slate-100 hover:text-[hsl(var(--primary))] hover:bg-slate-100 dark:hover:bg-white/10';
  };

  const mobileLinkCls = (path: string) => {
    const base = 'w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-base font-bold transition-all whitespace-nowrap ';
    return isActive(path)
      ? base + 'bg-[hsl(var(--primary))] text-white font-black shadow-md'
      : base + 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10';
  };

  // Program dropdown items: Scientific Program, Speakers, Tracks, Committee, FAQ, Terms
  const programItems: NavItem[] = [
    ...(event.scientificProgramUrl ? [{
      id: 'scientific-program',
      label: 'Scientific Program',
      path: withDownloadName(mediaUrl(event.scientificProgramUrl), event, 'scientificprogram'),
      icon: <Download size={18} />,
      show: true,
      isDownload: true,
    }] : []),
    {
      id: 'speakers',
      label: 'Speakers',
      path: '/speakers',
      icon: <Users size={18} />,
      show: true,
    },
    {
      id: 'tracks',
      label: 'Tracks',
      path: '/tracks',
      icon: <Layers size={18} />,
      show: true,
    },
    {
      id: 'organizing-committee',
      label: 'Committee',
      path: '/organizing-committee',
      icon: <Users size={18} />,
      show: true,
    },
    {
      id: 'faq',
      label: 'FAQ',
      path: '/faq',
      icon: <HelpCircle size={18} />,
      show: true,
    },
    {
      id: 'terms',
      label: 'Terms',
      path: '/terms',
      icon: <FileCheck size={18} />,
      show: true,
    },
  ];

  // More dropdown items: Sponsors & Exhibitors, Media Partners, Venue, Guidelines, Contact
  const moreItems: NavItem[] = [
    {
      id: 'sponsors',
      label: 'Sponsors & Exhibitors',
      path: '/sponsors',
      icon: <Award size={18} />,
      show: true,
    },
    {
      id: 'media-partners',
      label: 'Media Partners',
      path: '/media-partners',
      icon: <Award size={18} />,
      show: true,
    },
    {
      id: 'venue',
      label: 'Venue',
      path: '/venue',
      icon: <MapPin size={18} />,
      show: true,
    },
    {
      id: 'guidelines',
      label: 'Guidelines',
      path: '/guidelines',
      icon: <BookOpen size={18} />,
      show: true,
    },
    {
      id: 'contact',
      label: 'Contact',
      path: '/contact',
      icon: <MessageSquare size={18} />,
      show: true,
    },
  ];

  const isProgramActive = programItems.some((item) => isActive(item.path)) || location === '/program';
  const isMoreActive = moreItems.some((item) => isActive(item.path));

  return (
    <header className={`z-40 transition-all duration-300 text-white ${
      !scrolled
        ? 'absolute top-0 left-0 right-0 bg-transparent border-b-0 shadow-none pt-2 sm:pt-2.5'
        : 'fixed top-0 left-0 right-0 bg-[hsl(var(--primary))]/95 dark:bg-[#141820]/95 border-b border-white/15 dark:border-white/10 backdrop-blur-xl shadow-lg py-1'
    }`}>
      <div className="container-wide flex h-[64px] sm:h-[72px] md:h-[78px] items-center justify-between gap-2 sm:gap-4">
        <a
          href={MAIN_WEBSITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex shrink-0 items-center min-w-fit"
          data-testid="link-microsite-logo"
          title="Visit Stream Conferences"
        >
          <img
            src="/logo.png"
            alt="Stream Conferences"
            className="h-12 sm:h-14 md:h-16 lg:h-[64px] xl:h-[72px] w-auto max-w-none shrink-0 object-contain drop-shadow-md brightness-105 transition-transform duration-200 group-hover:scale-105"
          />
        </a>

        <nav className="hidden xl:flex items-center gap-0.5 xl:gap-1 bg-[#FAF8F5]/95 dark:bg-[#0f172a]/95 text-slate-800 dark:text-white shadow-xl backdrop-blur-xl border border-white/30 dark:border-white/20 rounded-full p-1 xl:p-1.5 mx-auto">
          <Link href="/" className={navLinkCls('/')}>
            <Globe size={16} />Home
          </Link>

          <Link href="/about" className={navLinkCls('/about')}>
            <Layers size={16} />About
          </Link>

          {/* Program Dropdown */}
          <div className="relative group">
            <button
              type="button"
              className={`flex items-center gap-1 xl:gap-1.5 px-2.5 lg:px-3 xl:px-4 py-1.5 xl:py-2 rounded-full text-xs lg:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                isProgramActive
                  ? 'bg-[hsl(var(--primary))] text-white font-black shadow-md'
                  : 'text-slate-800 dark:text-slate-100 hover:text-[hsl(var(--primary))] hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Presentation size={16} />
              <span>Program</span>
              <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-200" />
            </button>
            <div className="absolute left-0 top-full pt-1.5 hidden group-hover:block z-50 w-56">
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/20 bg-[#FAF8F5] dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xl py-1.5 backdrop-blur-xl transition-colors overflow-hidden">
                {programItems.map((item) => (
                  item.isDownload ? (
                    <a
                      key={item.id}
                      href={item.path}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-4 py-2.5 text-base font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-100/90 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/15 transition-colors"
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </a>
                  ) : (
                    <Link
                      key={item.id}
                      href={item.path}
                      className={`flex items-center gap-3 px-4 py-2.5 text-base font-bold transition-colors ${
                        isActive(item.path)
                          ? 'bg-[hsl(var(--primary))] text-white font-extrabold'
                          : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/90 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/15'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  )
                ))}
              </div>
            </div>
          </div>

          <Link href="/brochure" className={navLinkCls('/brochure')}>
            <Download size={16} />Brochure
          </Link>

          <Link href="/submit-abstract" className={navLinkCls('/submit-abstract')}>
            <FileText size={16} />Submit Abstract
          </Link>

          <Link href="/register" className={navLinkCls('/register')}>
            <FileText size={16} />Register
          </Link>

          {/* Info Dropdown */}
          {moreItems.length > 0 && (
            <div className="relative group">
              <button
                type="button"
                className={`flex items-center gap-1 xl:gap-1.5 px-2.5 lg:px-3 xl:px-4 py-1.5 xl:py-2 rounded-full text-xs lg:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isMoreActive
                    ? 'bg-[hsl(var(--primary))] text-white font-black shadow-md'
                    : 'text-slate-800 dark:text-slate-100 hover:text-[hsl(var(--primary))] hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <span>Info</span>
                <ChevronDown size={14} className="group-hover:rotate-180 transition-transform duration-200" />
              </button>
              <div className="absolute right-0 top-full pt-1.5 hidden group-hover:block z-50 w-56">
                <div className="rounded-2xl border border-slate-200/80 dark:border-white/20 bg-[#FAF8F5] dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xl py-1.5 backdrop-blur-xl transition-colors overflow-hidden">
                  {moreItems.map((item) => (
                    item.isDownload ? (
                      <a
                        key={item.id}
                        href={item.path}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-4 py-2.5 text-base font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-100/90 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/15 transition-colors"
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </a>
                    ) : item.isExternal ? (
                      <a
                        key={item.id}
                        href={item.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-4 py-2.5 text-base font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-100/90 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/15 transition-colors"
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </a>
                    ) : (
                      <Link
                        key={item.id}
                        href={item.path}
                        className={`flex items-center gap-3 px-4 py-2.5 text-base font-bold transition-colors ${
                          isActive(item.path)
                            ? 'bg-[hsl(var(--primary))] text-white font-extrabold'
                            : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/90 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/15'
                        }`}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    )
                  ))}
                </div>
              </div>
            </div>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle dark/light theme"
            title={dark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#FAF8F5]/95 dark:bg-[#0f172a]/95 hover:bg-[#FAF8F5] dark:hover:bg-[#1e293b] border border-white/30 dark:border-white/20 text-slate-800 dark:text-white font-extrabold text-xs sm:text-sm shadow-md backdrop-blur-xl transition-all cursor-pointer active:scale-95"
          >
            {dark ? (
              <>
                <Sun size={15} className="sm:w-[18px] sm:h-[18px] text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon size={15} className="sm:w-[18px] sm:h-[18px] text-slate-700" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="xl:hidden p-1.5 sm:p-2 rounded-xl bg-[#FAF8F5]/95 dark:bg-[#0f172a]/95 hover:bg-[#FAF8F5] dark:hover:bg-[#1e293b] border border-white/30 dark:border-white/20 text-slate-800 dark:text-white shadow-md backdrop-blur-xl transition-colors" aria-label="Toggle Navigation">
            {mobileMenuOpen ? <X size={22} className="sm:w-[26px] sm:h-[26px]" /> : <Menu size={22} className="sm:w-[26px] sm:h-[26px]" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-[hsl(var(--border))] bg-[hsl(var(--background))] py-4 max-h-[75vh] overflow-y-auto">
          <nav className="container-wide space-y-1">
            <Link href="/" onClick={() => setMobileMenuOpen(false)} className={mobileLinkCls('/')}>
              <Globe size={16} /><span>Home</span>
            </Link>
            <Link href="/about" onClick={() => setMobileMenuOpen(false)} className={mobileLinkCls('/about')}>
              <Layers size={16} /><span>About</span>
            </Link>

            {/* Program Accordion */}
            {programItems.length > 0 && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setMobileProgramOpen((prev) => !prev)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                    isProgramActive
                      ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-black shadow-md'
                      : 'text-[hsl(var(--foreground))] hover:bg-white/10 hover:text-[hsl(var(--primary))]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Presentation size={16} />
                    <span>Program</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${mobileProgramOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {mobileProgramOpen && (
                  <div className="space-y-1 pl-4 border-l-2 border-[hsl(var(--border))] ml-4 py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                    {programItems.map((item) => (
                      item.isDownload ? (
                        <a
                          key={item.id}
                          href={item.path}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkCls(item.path)}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </a>
                      ) : (
                        <Link
                          key={item.id}
                          href={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkCls(item.path)}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </Link>
                      )
                    ))}
                  </div>
                )}
              </div>
            )}

            <Link href="/brochure" onClick={() => setMobileMenuOpen(false)} className={mobileLinkCls('/brochure')}>
              <Download size={16} /><span>Brochure</span>
            </Link>

            <Link href="/submit-abstract" onClick={() => setMobileMenuOpen(false)} className={mobileLinkCls('/submit-abstract')}>
              <FileText size={16} /><span>Submit Abstract</span>
            </Link>

            <Link href="/register" onClick={() => setMobileMenuOpen(false)} className={mobileLinkCls('/register')}>
              <FileText size={16} /><span>Register</span>
            </Link>

            {/* Info Accordion */}
            {moreItems.length > 0 && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setMobileInfoOpen((prev) => !prev)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                    isMoreActive
                      ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-black shadow-md'
                      : 'text-[hsl(var(--foreground))] hover:bg-white/10 hover:text-[hsl(var(--primary))]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Info size={16} />
                    <span>Info</span>
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${mobileInfoOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {mobileInfoOpen && (
                  <div className="space-y-1 pl-4 border-l-2 border-[hsl(var(--border))] ml-4 py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                    {moreItems.map((item) => (
                      item.isDownload ? (
                        <a
                          key={item.id}
                          href={item.path}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkCls(item.path)}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </a>
                      ) : item.isExternal ? (
                        <a
                          key={item.id}
                          href={item.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkCls(item.path)}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </a>
                      ) : (
                        <Link
                          key={item.id}
                          href={item.path}
                          onClick={() => setMobileMenuOpen(false)}
                          className={mobileLinkCls(item.path)}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </Link>
                      )
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
function PersistentContactFooter({ event }: { event: EventData }) {
  const contact = event.organizerContact;
  if (!contact || (!contact.email && !contact.phone && !contact.website)) return null;

  return (
    <section className="border-t border-[hsl(var(--border))] py-6 md:py-8">
      <div className="container-wide">
        <div className="grid lg:grid-cols-[1fr_1.25fr] gap-8 lg:gap-14 items-center">
          {/* Left Side: Eyebrow, Heading, Description & Assurance Badges */}
          <div>
            <p className="display w-full text-left text-2xl sm:text-3xl md:text-4xl font-black leading-tight tracking-tight uppercase text-[hsl(var(--secondary))]">
              Contact
            </p>
            <h2 className="mt-2.5 w-full text-left text-base sm:text-lg md:text-xl font-bold leading-snug text-[hsl(var(--foreground))]">
              Get in Touch
            </h2>
            <p className="mt-3 text-base sm:text-lg font-medium text-[hsl(var(--muted-foreground))] leading-relaxed max-w-lg">
              Have questions regarding registration, abstract submissions, or venue logistics?
              Our organizers are available to assist you.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-xs font-semibold text-[hsl(var(--muted-foreground))] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Quick Response Guarantee</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[hsl(var(--card))] border border-[hsl(var(--border))] text-xs font-semibold text-[hsl(var(--muted-foreground))] shadow-sm">
                <Building size={13} className="text-[hsl(var(--primary))]" />
                <span>Dedicated Organizer Desk</span>
              </div>
            </div>
          </div>

          {/* Right Side Box: Email, Phone, Website, Address & Send Message Button */}
          <div className="card-lift rounded-3xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 sm:p-7 shadow-xl shadow-black/5 relative overflow-hidden">
            {/* Subtle decorative glow */}
            <div className="absolute -top-20 -right-20 w-44 h-44 rounded-full bg-[hsl(var(--primary)/0.08)] blur-3xl pointer-events-none" />

            <div className="relative space-y-3">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="group flex items-center gap-4 p-3 rounded-2xl bg-[hsl(var(--background))] border border-[hsl(var(--border)/0.7)] hover:border-[hsl(var(--primary)/0.5)] hover:bg-[hsl(var(--primary)/0.04)] transition-all duration-200 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Mail size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Email Address</p>
                    <p className="text-sm sm:text-base font-semibold text-[hsl(var(--foreground))] group-hover:text-[hsl(var(--primary))] truncate transition-colors">
                      {contact.email}
                    </p>
                  </div>
                  <ExternalLink size={14} className="text-[hsl(var(--muted-foreground))] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1" />
                </a>
              )}

              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="group flex items-center gap-4 p-3 rounded-2xl bg-[hsl(var(--background))] border border-[hsl(var(--border)/0.7)] hover:border-emerald-500/50 hover:bg-emerald-500/[0.04] transition-all duration-200 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Phone size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Telephone</p>
                    <p className="text-sm sm:text-base font-semibold text-[hsl(var(--foreground))] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate transition-colors">
                      {contact.phone}
                    </p>
                  </div>
                  <ExternalLink size={14} className="text-[hsl(var(--muted-foreground))] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1" />
                </a>
              )}

              {contact.website && (
                <a
                  href={contact.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4 p-3 rounded-2xl bg-[hsl(var(--background))] border border-[hsl(var(--border)/0.7)] hover:border-cyan-500/50 hover:bg-cyan-500/[0.04] transition-all duration-200 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Globe size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">Official Website</p>
                    <p className="text-sm sm:text-base font-semibold text-[hsl(var(--foreground))] group-hover:text-cyan-600 dark:group-hover:text-cyan-400 truncate transition-colors">
                      {contact.website}
                    </p>
                  </div>
                  <ExternalLink size={14} className="text-[hsl(var(--muted-foreground))] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1" />
                </a>
              )}

              {/* Send Message Button inside the Box */}
              <div className="pt-1.5">
                <Link
                  href="/contact"
                  className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-[hsl(var(--primary))] hover:bg-[hsl(var(--primary)/0.88)] text-[hsl(var(--primary-foreground))] font-bold text-xs uppercase tracking-wider shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 border border-white/15 cursor-pointer group"
                >
                  <MessageSquare size={16} className="transition-transform group-hover:scale-110 text-white/90" />
                  <span>Send a Message</span>
                  <ArrowRight size={14} className="ml-1 opacity-75 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PreviousCohortsStrip({ event }: { event: EventData }) {
  const previousCohorts = useMemo(() => {
    const list = Array.isArray(event?.cohorts) ? event.cohorts : [];
    if (list.length === 0) return [];
    const byYear = new Map<number, Cohort[]>();
    list.forEach((c) => {
      const items = byYear.get(c.year) || [];
      items.push(c);
      byYear.set(c.year, items);
    });
    return Array.from(byYear.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([year, items]) => ({ year, items: items.sort((a, b) => a.batchNo - b.batchNo) }));
  }, [event?.cohorts]);

  if (previousCohorts.length === 0) return null;

  const search = typeof window !== 'undefined' ? window.location.search : '';

  return (
    <section aria-label="Previous Cohorts" className="py-2.5 sm:py-3 transition-colors">
      <div className="container-wide flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Left: Title & Subtitle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[hsl(var(--primary))]">
            <History size={14} className="shrink-0" />
            <span>Previous Cohorts:</span>
          </div>
          <span className="text-xs text-[hsl(var(--muted-foreground))] hidden md:inline">
            Past year &amp; batch launches
          </span>
        </div>

        {/* Right: Year & Batch Pills in one line */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {previousCohorts.map(({ year, items }) => (
            <div key={year} className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[hsl(var(--foreground))] mr-0.5">{year}:</span>
              <div className="flex items-center gap-1.5">
                {items.map((c) => {
                  const targetHref = c.isCurrent ? `/${search}` : `/${year}/b${c.batchNo}${search}`;
                  const isCurrentActive = event?.activeCohort
                    ? event.activeCohort._id === c._id
                    : c.isCurrent;
                  return (
                    <a
                      key={c._id}
                      href={targetHref}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                        isCurrentActive
                          ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary)/.12)] text-[hsl(var(--primary))] shadow-xs font-bold'
                          : 'border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--foreground))]'
                      }`}
                    >
                      <span>Batch {c.batchNo}</span>
                      {c.isCurrent && (
                        <span className="rounded-full bg-[hsl(var(--primary))] px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider text-white">
                          Primary
                        </span>
                      )}
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MicrositeFooter({ event, navItems }: { event: EventData; navItems: NavItem[] }) {
  const socials = event?.socialLinks || event?.organizerContact?.socials;

  const navigateLinks = [
    { id: 'home', label: 'Home', path: '/' },
    { id: 'about', label: 'About', path: '/about', show: Boolean(event.description) },
    { id: 'brochure', label: 'Brochure', path: '/brochure', show: Boolean(event.brochureUrl) },
    { id: 'submit-abstract', label: 'Submit Abstract', path: '/submit-abstract', show: true },
    { id: 'register', label: 'Register', path: '/register', show: true },
  ].filter((item) => item.show);

  const quickLinks = [
    { id: 'organizing-committee', label: 'Committee', path: '/organizing-committee', show: Boolean(event.organizingCommittee?.length) },
    { id: 'terms', label: 'Terms', path: '/terms', show: true },
    { id: 'sponsors', label: 'Sponsors/Exhibitors', path: '/sponsors', show: true },
    { id: 'venue', label: 'Venue', path: '/venue', show: Boolean(event.venueDetails?.name || event.venue || event.location) },
    { id: 'guidelines', label: 'Guidelines', path: '/guidelines', show: Boolean(event.guidelines) },
  ].filter((item) => item.show);

  return (
    <footer className="relative overflow-hidden border-t border-[hsl(var(--border))] bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--secondary))] text-white py-14">
      <div className="absolute inset-0 hero-grid-b opacity-60" />
      <div className="relative container-wide">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              {event?.logoUrl ? (
                <img
                  src={mediaUrl(event.logoUrl)}
                  alt={event?.title || "Conference Logo"}
                  className="h-11 w-11 rounded-xl object-contain bg-white/15 p-1 border border-white/25 shrink-0"
                />
              ) : (
                <div className="h-11 w-11 rounded-xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center font-black text-sm  text-white shrink-0 shadow-sm">
                  {((event?.title || 'SC').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('') || 'SC').toUpperCase()}
                </div>
              )}
              <h3 className=" text-lg font-bold line-clamp-2 !text-white">{event?.shortTitle?.trim() || event?.title || 'Stream Conferences'}</h3>
            </div>
            {event?.organizerContact?.name && <p className="mt-3 text-base text-white/90">{event.organizerContact.name}</p>}
            {event?.organizerContact?.address && <p className="mt-1 text-base text-white/90">{event.organizerContact.address}</p>}

            {/* Social Media Links */}
            {socials && (socials.facebook || socials.twitter || socials.linkedin || socials.instagram || socials.youtube) && (
              <div className="flex items-center gap-2.5 mt-4 pt-2">
                {socials.facebook && <a href={socials.facebook} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors" title="Facebook"><Facebook size={15} /></a>}
                {socials.twitter && <a href={socials.twitter} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors" title="Twitter / X"><Twitter size={15} /></a>}
                {socials.linkedin && <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors" title="LinkedIn"><Linkedin size={15} /></a>}
                {socials.instagram && <a href={socials.instagram} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors" title="Instagram"><Instagram size={15} /></a>}
                {socials.youtube && <a href={socials.youtube} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors" title="YouTube"><Youtube size={15} /></a>}
              </div>
            )}
          </div>
          <div>
            <h4 className="font-semibold mb-4 !text-white text-base">Navigate</h4>
            <div className="space-y-2.5">
              {navigateLinks.map((item) => (
                <Link key={item.id} href={item.path} className="block text-base text-white/85 hover:text-white transition-colors">{item.label}</Link>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-4 !text-white text-base">Quick Links</h4>
            <div className="space-y-2.5">
              {quickLinks.map((item) => (
                <Link key={item.id} href={item.path} className="block text-base text-white/85 hover:text-white transition-colors">{item.label}</Link>
              ))}
            </div>
          </div>
          <div>
            <h4 className="font-semibold mb-4 !text-white text-base">Contact</h4>
            <div className="space-y-3 text-base text-white/85">
              {event?.organizerContact?.email && <a href={`mailto:${event.organizerContact.email}`} className="flex items-center gap-2 text-white/85 hover:text-white transition-colors"><Mail size={15} />{event.organizerContact.email}</a>}
              {event?.organizerContact?.phone && <p className="flex items-center gap-2 text-white/85"><Phone size={15} />{event.organizerContact.phone}</p>}
              {(event?.organizerContact?.country || event?.country) && <p className="flex items-center gap-2 text-white/85"><MapPin size={15} />{event.organizerContact?.country || event.country}</p>}
              {event?.organizerContact?.website && <a href={event.organizerContact.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/85 hover:text-white transition-colors"><ExternalLink size={15} />Website</a>}
            </div>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-white/20 text-center text-xs !text-white">
          <p className="!text-white font-medium">
            Powered by{' '}
            <span className="!text-white font-bold">Stream Conferences</span>
          </p>
        </div>
      </div>
    </footer>
  );
}



function parseColorToHsl(colorInput?: string): { h: number; s: number; l: number } | null {
  if (!colorInput || typeof colorInput !== 'string') return null;
  const cleaned = colorInput.trim();
  if (!cleaned) return null;

  const THEME_PRESETS: Record<string, string> = {
    blue: '#0f4c81',
    navy: '#1e3a8a',
    ocean: '#0e7490',
    cyan: '#0891b2',
    teal: '#0f766e',
    emerald: '#047857',
    green: '#15803d',
    ruby: '#991b1b',
    red: '#b91c1c',
    purple: '#581c87',
    violet: '#6d28d9',
    slate: '#334155',
  };

  const hexVal = THEME_PRESETS[cleaned.toLowerCase()] || (cleaned.startsWith('#') ? cleaned : (cleaned.match(/^[0-9a-fA-F]{3,6}$/) ? `#${cleaned}` : null));
  if (hexVal) {
    let hex = hexVal.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let h = 0;
      let s = 0;
      const l = (max + min) / 2;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
        }
        h = Math.round(h * 60);
      }
      return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
    }
  }

  // Check HSL match like "208 79% 34%" or "hsl(208, 79%, 34%)"
  const hslMatch = cleaned.match(/(?:hsl\()?(\d+)[,\s]+(\d+)%?[,\s]+(\d+)%?\)?/);
  if (hslMatch) {
    return {
      h: parseInt(hslMatch[1], 10),
      s: parseInt(hslMatch[2], 10),
      l: parseInt(hslMatch[3], 10),
    };
  }

  return null;
}

export function MicrositeLayout({ event, navItems, children }: { event: EventData; navItems: NavItem[]; children: ReactNode }) {
  const [location] = useLocation();
  const hideContactFooter = location === '/contact' || location === '/submit-abstract';

  // Dynamically inject admin selected color theme into root CSS variables
  useEffect(() => {
    const rawColor = event?.themeColor || event?.primaryColor || event?.colorTheme;
    const hsl = parseColorToHsl(rawColor);
    const root = document.documentElement;

    if (hsl) {
      const { h, s, l } = hsl;
      const primaryHsl = `${h} ${s}% ${l}%`;
      const primaryFgHsl = l > 65 ? '222 47% 11%' : '0 0% 100%';
      const ringHsl = `${h} ${s}% ${l}%`;
      const secondaryHsl = `${(h + 8) % 360} ${Math.min(s + 5, 95)}% ${Math.min(Math.max(l + 12, 35), 58)}%`;
      const accentHsl = `${(h + 15) % 360} ${Math.min(s + 10, 95)}% ${Math.min(Math.max(l + 15, 40), 55)}%`;

      root.style.setProperty('--primary', primaryHsl);
      root.style.setProperty('--primary-foreground', primaryFgHsl);
      root.style.setProperty('--ring', ringHsl);
      root.style.setProperty('--sidebar', primaryHsl);
      root.style.setProperty('--sidebar-primary', secondaryHsl);
      root.style.setProperty('--secondary', secondaryHsl);
      root.style.setProperty('--accent', accentHsl);

      // Mark light/dark theme mode for hero vignette adjustment
      if (l > 55) {
        root.setAttribute('data-theme-mode', 'light');
      } else {
        root.setAttribute('data-theme-mode', 'dark');
      }
    } else {
      root.style.removeProperty('--primary');
      root.style.removeProperty('--primary-foreground');
      root.style.removeProperty('--ring');
      root.style.removeProperty('--sidebar');
      root.style.removeProperty('--sidebar-primary');
      root.style.removeProperty('--secondary');
      root.style.removeProperty('--accent');
      root.removeAttribute('data-theme-mode');
    }

    return () => {
      root.style.removeProperty('--primary');
      root.style.removeProperty('--primary-foreground');
      root.style.removeProperty('--ring');
      root.style.removeProperty('--sidebar');
      root.style.removeProperty('--sidebar-primary');
      root.style.removeProperty('--secondary');
      root.style.removeProperty('--accent');
      root.removeAttribute('data-theme-mode');
    };
  }, [event?.themeColor, event?.primaryColor, event?.colorTheme]);

  // Scroll animations for microsite pages
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    const applyScrollAnimations = () => {
      // 1. Process all grid containers with card elements
      document.querySelectorAll('.grid').forEach((grid) => {
        const children = Array.from(grid.children);
        if (children.length < 2) return;

        children.forEach((child, index) => {
          const el = child as HTMLElement;
          if (el.classList.contains('reveal-on-scroll')) return;

          const isLeft = index % 2 === 0;
          el.classList.add('reveal-on-scroll');
          if (isLeft) {
            el.classList.add('reveal-from-left');
          } else {
            el.classList.add('reveal-from-right');
          }
          el.style.transitionDelay = `${(index % 4) * 80}ms`;
        });
      });

      // 2. Process all standalone .card-lift, cards, or section containers
      document.querySelectorAll('.card-lift, main section > div > div:not(.grid), .space-y-6 > div').forEach((el, index) => {
        const htmlEl = el as HTMLElement;
        if (!htmlEl.classList.contains('reveal-on-scroll')) {
          htmlEl.classList.add('reveal-on-scroll', 'reveal-from-up');
          htmlEl.style.transitionDelay = `${(index % 3) * 60}ms`;
        }
      });

      // 3. Observe all unrevealed elements
      document.querySelectorAll('.reveal-on-scroll:not(.is-visible)').forEach((el) => {
        observer.observe(el);
      });
    };

    applyScrollAnimations();
    const t1 = setTimeout(applyScrollAnimations, 100);
    const t2 = setTimeout(applyScrollAnimations, 400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
    };
  }, [location]);

  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] flex flex-col relative">
      <MicrositeHeader event={event} navItems={navItems} />
      <main className="flex-1">{children}</main>
      {!hideContactFooter && <PersistentContactFooter event={event} />}
      <PreviousCohortsStrip event={event} />
      <MicrositeFooter event={event} navItems={navItems} />
      <LiveChatWidget event={event} />
    </div>
  );
}
