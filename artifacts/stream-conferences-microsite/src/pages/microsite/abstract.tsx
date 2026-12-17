import { useState, useEffect, useMemo, type FormEvent } from 'react';
import { CalendarDays, MapPin, ChevronDown, FileText, ArrowRight, Check, Loader2, Download } from 'lucide-react';
import type { EventData } from './layout';
import { MicrositeHero } from '@/components/microsite-hero';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { COUNTRIES } from '@/lib/countries';
import { withDownloadName } from '@/lib/download-name';

const SERVER_ORIGIN = import.meta.env.VITE_SERVER_ORIGIN || 'http://localhost:7867';
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:7867/api';
const mediaUrl = (u: string): string => (!u ? '' : u.startsWith('http') ? u : `${SERVER_ORIGIN}${u}`);

// Abstract uploads accept PDF and Word documents (the server enforces the same list).
const ABSTRACT_ACCEPT =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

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

type FeeItem = { type: string; dateLabel: string; deadline?: string | Date; usd: number; gbp: number; eur: number };

function isFeeDateExpired(item: FeeItem): boolean {
  if (!item.deadline) return false;
  const d = new Date(item.deadline);
  return !isNaN(d.getTime()) && d < new Date();
}

const TITLE_OPTIONS = ['Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Prof.', 'Assist Prof.', 'Assoc Prof.'];

export function AbstractPage({ event }: { event: EventData }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('Dr.');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState('');
  const [abstractFile, setAbstractFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [templateData, setTemplateData] = useState<{ title: string; fileUrl: string; fileName: string } | null>(null);
  // "<short-name>-abstract" is applied server-side via ?name= (see lib/download-name.ts)
  const templateHref = templateData?.fileUrl ? withDownloadName(mediaUrl(templateData.fileUrl), event, 'abstract') : '';

  useEffect(() => {
    fetch(`${API_BASE}/abstract-template/main`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.fileUrl) {
          setTemplateData(data);
        }
      })
      .catch(() => {});
  }, []);

  const fees = useMemo(() => (Array.isArray(event.fees) ? (event.fees as FeeItem[]) : []), [event.fees]);

  const groupedFees = useMemo(() => {
    const map = new Map<string, FeeItem[]>();
    for (const f of fees) {
      const key = f.type || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(f);
    }
    return Array.from(map.entries());
  }, [fees]);

  const importantDates = useMemo(() => {
    const list: { label: string; date: string; expired: boolean }[] = [];
    const seen = new Set<string>();
    const src = event.venueDetails?.importantDates;
    if (Array.isArray(src) && src.length > 0) {
      for (const d of src) {
        const label = (d?.label || '').trim();
        if (!label) continue;
        const key = `${label}|${d?.date || ''}`;
        if (seen.has(key.toLowerCase())) continue;
        seen.add(key.toLowerCase());
        const raw = d?.date;
        const dt = raw ? new Date(raw) : null;
        const valid = dt && !isNaN(dt.getTime());
        list.push({
          label,
          date: valid
            ? dt.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
            : '',
          expired: valid ? dt < new Date() : false,
        });
      }
    }
    return list;
  }, [event.venueDetails?.importantDates]);

  const guidelines = Array.isArray(event.guidelines)
    ? event.guidelines.length ? event.guidelines : []
    : event.guidelines
      ? [event.guidelines]
      : [
          'Title: Maximum 25 words, concise and descriptive',
          'Authors: Full names and institutional affiliations',
          'Word Limit: 250-350 words (excluding title and authors)',
          'Keywords: 3-6 relevant keywords, semicolon-separated',
          'Format: PDF, DOC or DOCX file, maximum 5MB',
          'Review: Double-blind peer review by Scientific Advisory Board',
        ];

  const eventPrices = useMemo(() => {
    if (event.fees?.length) {
      return event.fees.map((f) => [f.type, `$${f.usd}`, `$${Math.round(f.usd * 1.2)}`]);
    }
    return [['Student', '₹20000', '₹26000'], ['Academic', '₹32000', '₹39000'], ['Industry Participant', '₹42000', '₹52000'], ['Virtual Attendee', '₹12000', '₹15000']];
  }, [event.fees]);

  const handleStep1 = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email || !institution || !country || !address.trim()) {
      setError('Please fill all required fields.');
      return;
    }
    setError('');
    setStep(2);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!abstractFile) {
      setError('Please upload your abstract as a PDF, DOC or DOCX file.');
      return;
    }
    if (!/\.(pdf|docx?)$/i.test(abstractFile.name)) {
      setError('This file type is not supported. Please upload your abstract as a PDF, DOC or DOCX file.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('fullName', fullName);
      fd.append('name', title ? `${title} ${fullName}`.trim() : fullName.trim());
      fd.append('firstName', title);
      fd.append('lastName', fullName);
      fd.append('email', email);
      fd.append('phone', phone);
      fd.append('institution', institution);
      fd.append('address', address);
      fd.append('country', country);
      fd.append('abstractFile', abstractFile);
      fd.append('eventId', event._id);
      fd.append('eventType', event.eventType);
      fd.append('eventSlug', event.slug || event.subdomain || event.eventId || '');
      fd.append('cohortId', event.activeCohort?.cohortId || '');
      const res = await fetch(`${API_BASE}/abstracts/submit`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error((await res.json()).error || 'Abstract submission failed');
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Abstract submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <MicrositeHero
        badge="ABSTRACT SUBMISSION"
        title="Submit an Abstract"
        tagline="Share your original research findings and connect with leading international scholars."
      />
      <div className="container-wide py-4 sm:py-6 max-w-6xl">

      {/* Step indicators above the grid */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-6 sm:mb-8">
        <div className={`flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold ${step === 1 ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'bg-[hsl(var(--primary)/.1)] text-[hsl(var(--primary))]'}`}>
          <span className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-current text-[hsl(var(--background))] text-xs font-bold">1</span>
          <span>Your Details</span>
        </div>
        <div className="w-6 sm:w-8 h-px bg-[hsl(var(--border))]" />
        <div className={`flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold ${step === 2 ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'}`}>
          <span className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-current text-[hsl(var(--background))] text-xs font-bold">2</span>
          <span>Upload Abstract</span>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[auto_480px] items-start">
        <div className="space-y-6">
          {sent ? (
            <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-10 shadow-sm text-center space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
                <Check size={28} className="text-green-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[hsl(var(--foreground))]">Abstract Submitted Successfully!</h3>
                <p className="mt-2 text-base text-[hsl(var(--muted-foreground))]">Your abstract has been submitted for review. You will receive a confirmation email at {email} within 5-7 business days.</p>
              </div>
              <button onClick={() => { setSent(false); setStep(1); setTitle('Dr.'); setFullName(''); setEmail(''); setPhone(''); setInstitution(''); setAddress(''); setCountry(''); setAbstractFile(null); }} className="mt-4 btn-main btn-primary">Submit Another</button>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleStep1} className="card-lift rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 shadow-sm space-y-5">
                 <div>
                  <p className="label text-[hsl(var(--primary))]">Step 1 of 2</p>
                  <h3 className="display mt-2 text-xl font-bold text-[hsl(var(--foreground))]">Personal Information</h3>
                  <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Tell us about yourself before uploading</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Title *</label>
                    <Select value={title} onValueChange={(val) => setTitle(val)}>
                      <SelectTrigger className="form-field w-full rounded-xl bg-[hsl(var(--card))] border-[hsl(var(--border))] text-[hsl(var(--foreground))] h-11 px-4 flex items-center justify-between cursor-pointer">
                        <SelectValue placeholder="Select Title" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-xl text-[hsl(var(--foreground))] z-50 p-1">
                        {TITLE_OPTIONS.map((t) => (
                          <SelectItem key={t} value={t} className="rounded-lg cursor-pointer py-2 px-3 text-sm focus:bg-[hsl(var(--primary)/.1)] focus:text-[hsl(var(--primary))]">
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Full Name *</label>
                    <input required className="form-field w-full" placeholder="Full name (e.g. John Doe)" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Email Address *</label>
                    <input required type="email" className="form-field w-full" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Phone Number</label>
                    <input type="tel" inputMode="tel" className="form-field w-full" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Institution / Organization *</label>
                    <input required className="form-field w-full" placeholder="Institution or company" value={institution} onChange={(e) => setInstitution(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Country *</label>
                    <Select value={country} onValueChange={setCountry}>
                      <SelectTrigger className="form-field w-full rounded-xl bg-[hsl(var(--card))] border-[hsl(var(--border))] text-[hsl(var(--foreground))] h-11 px-4 flex items-center justify-between cursor-pointer">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-xl text-[hsl(var(--foreground))] z-50 p-1 max-h-64 overflow-auto">
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c.code} value={c.name} className="rounded-lg cursor-pointer py-2 px-3 text-sm focus:bg-[hsl(var(--primary)/.1)] focus:text-[hsl(var(--primary))]">
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Address *</label>
                  <textarea required rows={3} className="form-field w-full resize-y" placeholder="Full mailing address" value={address} onChange={(e) => setAddress(e.target.value)} />
                </div>

                {error && <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-600">{error}</div>}

                <button type="submit" className="w-full btn-main btn-primary py-3 mt-2">Continue <ArrowRight className="ml-1 inline" size={16} /></button>
                <p className="text-xs text-[hsl(var(--muted-foreground))] text-center">Your data is protected and used only for event communication.</p>
              </form>
          ) : (
            <form onSubmit={submit} className="card-lift rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 shadow-sm space-y-5">
                <div>
                  <p className="label text-[hsl(var(--primary))]">Step 2 of 2</p>
                  <h3 className="display mt-2 text-xl font-bold text-[hsl(var(--foreground))]">Upload Your Abstract</h3>
                  <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Upload your abstract as a PDF or Word document (.pdf, .doc, .docx)</p>
                </div>

                <div className="rounded-xl bg-[hsl(var(--muted)/.3)] p-4 border border-[hsl(var(--border))]">
                  <p className="text-sm font-medium text-[hsl(var(--foreground))]">Submitting as: <strong>{title} {fullName}</strong> ({email})</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-[hsl(var(--muted-foreground))]">Abstract File (PDF, DOC or DOCX) *</label>
                  <div className="border-2 border-dashed border-[hsl(var(--border))] rounded-xl p-8 text-center hover:border-[hsl(var(--primary))] transition-colors">
                    <input type="file" accept={ABSTRACT_ACCEPT} className="hidden" id="abstract-upload" onChange={(e) => { setError(''); setAbstractFile(e.target.files?.[0] || null); }} />
                    <label htmlFor="abstract-upload" className="cursor-pointer">
                      {abstractFile ? (
                        <div>
                          <p className="font-semibold text-[hsl(var(--primary))]">{abstractFile.name}</p>
                          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">Click to change file</p>
                        </div>
                      ) : (
                        <div>
                          <FileText size={32} className="mx-auto text-[hsl(var(--muted-foreground))] mb-2" />
                          <p className="font-semibold">Click to upload PDF, DOC or DOCX</p>
                          <p className="text-sm text-[hsl(var(--muted-foreground))]">Maximum file size: 5MB</p>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                {error && <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-600">{error}</div>}

                <div className="flex gap-4 pt-2">
                  <button type="button" onClick={() => { setStep(1); setError(''); }} className="btn-main border border-[hsl(var(--border))] bg-transparent text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] w-1/3 justify-center py-3">Back</button>
                  <button type="submit" disabled={submitting} className="btn-main btn-primary flex-1 justify-center py-3 disabled:opacity-50">{submitting ? <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Submitting...</span> : <>Submit Abstract <ArrowRight className="ml-1 inline" size={16} /></>}</button>
                </div>
                <p className="text-xs text-[hsl(var(--muted-foreground))] text-center">Your submission will be reviewed by our Scientific Advisory Board.</p>
              </form>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-6 lg:sticky lg:top-6">
          <div className="card-lift rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 shadow-sm space-y-6">
            <div>
              <span className={`inline-block mb-3 rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${event.eventType === 'webinar' ? 'bg-orange-500/10 text-orange-600 border border-orange-500/20' : 'bg-green-500/10 text-green-600 border border-green-500/20'}`}>{event.eventType}</span>
              <h2 className="display text-xl font-bold tracking-tight text-[hsl(var(--foreground))]">{event.title}</h2>
            </div>
            <div className="space-y-4 pt-3 border-t border-[hsl(var(--border))]">
              <div className="flex items-start gap-3">
                <CalendarDays className="mt-0.5 text-[hsl(var(--secondary))] shrink-0" size={18} />
                <div><p className="font-bold text-[hsl(var(--foreground))] text-sm">Date</p><p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">{formatDateRange(event)}</p></div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 text-[hsl(var(--primary))] shrink-0" size={18} />
                <div><p className="font-bold text-[hsl(var(--foreground))] text-sm">Location</p><p className="text-sm text-[hsl(var(--muted-foreground))] mt-0.5">{event.location || 'Online / Virtual'}</p></div>
              </div>
            </div>
            <div className="border-t border-[hsl(var(--border))] pt-4 space-y-2">

              {/* Sample Template Accordion */}
              <div className="border-b border-[hsl(var(--border)]/60 pb-3">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'template' ? null : 'template')}
                  className="w-full flex items-center justify-between font-bold text-sm text-[hsl(var(--foreground))] py-2 hover:text-[hsl(var(--secondary))] transition-colors cursor-pointer"
                >
                  <span className="uppercase tracking-wider">Sample Template</span>
                  <ChevronDown size={16} className={`transform transition-transform ${openAccordion === 'template' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'template' && (
                  <div className="mt-2.5 pl-1 space-y-2.5 text-sm text-[hsl(var(--muted-foreground))]">
                    {templateData?.fileUrl ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[hsl(var(--muted-foreground))] font-medium">
                          {templateData.title || 'Official Abstract Submission Template'}
                        </p>
                        <a
                          href={templateHref}
                          // Our stored files are sent as a named download ("<short-name>-abstract") and stay on
                          // this page; any other link (e.g. another site) can only be opened in a new tab.
                          {...(templateHref === mediaUrl(templateData.fileUrl) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                          className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] font-semibold text-xs hover:opacity-90 transition shadow-xs cursor-pointer"
                        >
                          <Download size={14} /> Download Template
                        </a>
                      </div>
                    ) : (
                      <p className="text-xs text-[hsl(var(--muted-foreground))] opacity-75">
                        No template file available.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Important Dates Accordion */}
              <div className="border-b border-[hsl(var(--border)]/60 pb-3">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'dates' ? null : 'dates')}
                  className="w-full flex items-center justify-between font-bold text-sm text-[hsl(var(--foreground))] py-2 hover:text-[hsl(var(--secondary))] transition-colors cursor-pointer"
                >
                  <span className="uppercase tracking-wider">Important Dates</span>
                  <ChevronDown size={16} className={`transform transition-transform ${openAccordion === 'dates' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'dates' && (
                  <div className="mt-2.5 pl-1 space-y-2.5 text-sm text-[hsl(var(--muted-foreground))]">
                    {importantDates.length > 0 ? (
                      importantDates.map((d, i) => (
                        <div key={i} className={`flex items-center justify-between gap-3 border-b border-[hsl(var(--border)/0.4)] pb-2 last:border-0 ${d.expired ? 'opacity-50 line-through' : ''}`}>
                          <span className="font-semibold text-[hsl(var(--foreground))] text-sm">{d.label}</span>
                          <span className="flex items-center gap-2 shrink-0">
                            {d.date && <span className="text-sm text-[hsl(var(--foreground))] font-medium">{d.date}</span>}
                            {d.expired && <span className="text-xs font-bold text-red-500 uppercase shrink-0">Expired</span>}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm opacity-60">No important dates available.</p>
                    )}
                  </div>
                )}
              </div>

              {/* Organizer Contact accordion */}
              <div className="border-b border-[hsl(var(--border)]/60 pb-3">
                <button type="button" onClick={() => setOpenAccordion(openAccordion === 'contact' ? null : 'contact')} className="w-full flex items-center justify-between font-bold text-sm text-[hsl(var(--foreground))] py-2 hover:text-[hsl(var(--secondary))] transition-colors cursor-pointer">
                  <span className="uppercase tracking-wider">Organizer Contact</span>
                  <ChevronDown size={16} className={`transform transition-transform ${openAccordion === 'contact' ? 'rotate-180' : ''}`} />
                </button>
                {openAccordion === 'contact' && (
                  <div className="mt-2.5 pl-1 space-y-2 text-sm text-[hsl(var(--muted-foreground))]">
                    <p><span className="font-medium text-[hsl(var(--foreground))]">Name:</span> {event.organizerContact?.name || '—'}</p>
                    <p><span className="font-medium text-[hsl(var(--foreground))]">Email:</span> {event.organizerContact?.email || '—'}</p>
                    <p><span className="font-medium text-[hsl(var(--foreground))]">Phone:</span> {event.organizerContact?.phone || '—'}</p>
                  </div>
                )}
              </div>
            </div>
            <button type="button" onClick={copyLink} className="w-full rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] py-2.5 text-sm font-semibold uppercase tracking-wider text-[hsl(var(--secondary))] hover:border-[hsl(var(--secondary))] hover:bg-[hsl(var(--secondary)/.02)] transition-all">
              {copied ? 'Copied ✓' : 'Copy Submission Link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
