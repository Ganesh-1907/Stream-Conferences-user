import { Download, FileText, Image } from 'lucide-react';
import type { EventData } from './layout';
import { withDownloadName } from '@/lib/download-name';

const SERVER_ORIGIN = import.meta.env.VITE_SERVER_ORIGIN || 'http://localhost:7867';
const mediaUrl = (u: string): string => (!u ? '' : u.startsWith('http') ? u : `${SERVER_ORIGIN}${u}`);

export function ResourcesPage({ event }: { event: EventData }) {
  const has = Boolean(event.brochureUrl || event.logoUrl || event.bannerUrl);
  if (!has) {
    return (
      <div className="container-wide py-16 text-center">
        <p className="text-[hsl(var(--muted-foreground))]">No resources available for download yet.</p>
      </div>
    );
  }

  // Each file is saved as "<short-name>-brochure" / "-logo" / "-banner" (applied server-side via ?name=).
  const asset = (label: string, stored: string | undefined, kind: 'brochure' | 'logo' | 'banner', icon: any) => {
    const plain = mediaUrl(stored || '');
    return { label, plain, url: plain ? withDownloadName(plain, event, kind) : '', icon };
  };
  const items = [
    asset('Event Brochure', event.brochureUrl, 'brochure', <FileText size={18} />),
    asset('Event Logo', event.logoUrl, 'logo', <Image size={18} />),
    asset('Banner', event.bannerUrl, 'banner', <Image size={18} />),
  ].filter((i) => i.url);

  return (
    <div className="container-wide py-12">
      <div className="mb-8">
        <p className="display w-full text-left text-2xl sm:text-3xl md:text-4xl font-black leading-tight tracking-tight uppercase text-[hsl(var(--secondary))]">
          Resources
        </p>
        <h1 className="mt-2.5 w-full text-left text-base sm:text-lg md:text-xl font-bold leading-snug text-[hsl(var(--foreground))]">
          Brochure & logo
        </h1>
        <p className="mt-3 w-full text-base sm:text-lg font-medium leading-relaxed text-[hsl(var(--muted-foreground))]">
          Download the official event assets
        </p>
      </div>

      <div className="flex flex-wrap gap-4">
        {items.map((item) => (
          <a key={item.label} href={item.url} {...(item.url === item.plain ? { target: '_blank', rel: 'noreferrer' } : {})} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[hsl(var(--border))] hover:border-[hsl(var(--primary) / .5)] hover:bg-[hsl(var(--primary) / .05)] transition-colors">
            <span className="text-[hsl(var(--primary))]">{item.icon}</span>
            <span className="font-medium text-base">{item.label}</span>
            <Download size={14} className="text-[hsl(var(--muted-foreground))]" />
          </a>
        ))}
      </div>
    </div>
  );
}
