import { CalendarDays, MapPin, Sparkles, Video } from 'lucide-react';
import type { FormField, LandingEvent, LandingPage, PublicTicket } from '@/lib/types';
import { cn, formatEventWhen, titleCase } from '@/lib/utils';
import type { RegistrationState } from '@/lib/validation';
import { RegistrationForm } from './registration-form';
import { SectionContent, SectionShell, type SectionVariant } from './sections';
import { themeStyle, toEmbedUrl } from './theme';

export interface EventLandingPageProps {
  event: LandingEvent;
  page: LandingPage;
  fields: FormField[];
  tickets: PublicTicket[];
  registrationState: RegistrationState;
  /** In preview the form renders but cannot be submitted. */
  preview?: boolean;
}

/**
 * Renders an event's landing page. Used in three places: the builder's live preview,
 * the full-screen preview, and the public /event/[slug] page, so what organizers see
 * while editing is exactly what attendees get.
 */
export function EventLandingPage(props: EventLandingPageProps) {
  const { page } = props;
  return (
    <div className="@container min-h-full" style={themeStyle(page.theme)}>
      {props.event.status === 'CANCELLED' && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">This event has been cancelled.</div>
      )}
      {page.template === 'MODERN' ? <ModernTemplate {...props} /> : <ClassicTemplate {...props} />}
      <footer className="border-t border-current/10 px-4 py-6 text-center text-xs opacity-60">
        Organized by {props.event.organizerName} · Powered by EventHub
      </footer>
    </div>
  );
}

function EventMeta({ event, className }: { event: LandingEvent; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2 text-sm', className)}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
        <CalendarDays className="h-4 w-4" /> {formatEventWhen(event.startsAt, event.endsAt)}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
        {event.mode === 'ONLINE' ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
        {event.mode === 'ONLINE' ? 'Online event' : event.venueName}
        {event.mode === 'HYBRID' && ' + online'}
      </span>
    </div>
  );
}

function CtaButton({ className, children = 'Register now' }: { className?: string; children?: React.ReactNode }) {
  return (
    <a
      href="#register"
      className={cn(
        'inline-flex items-center justify-center rounded-[var(--lp-radius)] px-6 py-3 font-semibold shadow-sm transition-transform hover:-translate-y-0.5',
        className,
      )}
    >
      {children}
    </a>
  );
}

function Highlights({ items, variant }: { items: string[]; variant: SectionVariant }) {
  if (!items.length) return null;
  return (
    <ul className={cn('grid gap-3', variant === 'classic' ? '@md:grid-cols-2 @3xl:grid-cols-4' : '@md:grid-cols-2')}>
      {items.map((h, i) => (
        <li key={i} className="flex items-start gap-2 rounded-xl border border-current/10 bg-white/60 p-4 text-sm font-medium">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lp-accent)]" /> {h}
        </li>
      ))}
    </ul>
  );
}

function PromoVideo({ url }: { url: string | null }) {
  const embed = toEmbedUrl(url);
  if (!embed) return null;
  return (
    <div className="aspect-video overflow-hidden rounded-2xl shadow-sm">
      <iframe src={embed} title="Event video" className="h-full w-full" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
    </div>
  );
}

function RegisterSection({ event, fields, tickets, registrationState, preview, variant }: EventLandingPageProps & { variant: SectionVariant }) {
  return (
    <SectionShell id="register" title="Register" variant={variant}>
      <div className={cn(variant === 'classic' && 'mx-auto max-w-3xl')}>
        <RegistrationForm slug={event.slug} fields={fields} tickets={tickets} state={registrationState} preview={preview} />
      </div>
    </SectionShell>
  );
}

/** Classic: full-width banner hero and centered, stacked sections. */
function ClassicTemplate(props: EventLandingPageProps) {
  const { event, page } = props;
  return (
    <>
      <header className="relative isolate overflow-hidden text-white">
        {event.bannerUrl ? (
          <img src={event.bannerUrl} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 -z-10 bg-[var(--lp-primary)]" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/50 via-black/40 to-black/70" />
        <div className="mx-auto max-w-5xl px-5 py-20 text-center @md:py-28">
          {event.logoUrl && <img src={event.logoUrl} alt="" className="mx-auto mb-5 h-16 w-16 rounded-2xl bg-white object-contain p-1 shadow" />}
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-white/80 uppercase">{titleCase(event.category)}</p>
          <h1 className="text-4xl leading-tight font-bold @md:text-6xl" style={{ fontFamily: 'var(--lp-heading)' }}>
            {page.heroHeading}
          </h1>
          {page.heroSubheading && <p className="mx-auto mt-4 max-w-2xl text-lg text-white/85">{page.heroSubheading}</p>}
          <EventMeta event={event} className="mt-6 justify-center" />
          <CtaButton className="mt-8 bg-[var(--lp-accent)] text-slate-900" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        {page.highlights.length > 0 && (
          <div className="pt-12">
            <Highlights items={page.highlights} variant="classic" />
          </div>
        )}
        {event.promoVideoUrl && (
          <div className="mx-auto max-w-3xl pt-12">
            <PromoVideo url={event.promoVideoUrl} />
          </div>
        )}
        <div className="divide-y divide-current/10">
          {page.sections.map((section, i) => (
            <SectionShell key={section.id ?? i} title={section.title} variant="classic">
              <SectionContent section={section} event={event} />
            </SectionShell>
          ))}
          <RegisterSection {...props} variant="classic" />
        </div>
      </main>
    </>
  );
}

/** Modern: split hero, card sections, and a sticky registration column on wide screens. */
function ModernTemplate(props: EventLandingPageProps) {
  const { event, page } = props;
  return (
    <>
      <header className="relative overflow-hidden bg-[var(--lp-primary)] text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[var(--lp-accent)] opacity-30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 @3xl:grid-cols-2 @3xl:py-20">
          <div>
            <div className="mb-5 flex items-center gap-3">
              {event.logoUrl && <img src={event.logoUrl} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1" />}
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase">{titleCase(event.category)}</span>
            </div>
            <h1 className="text-4xl leading-tight font-bold @md:text-5xl" style={{ fontFamily: 'var(--lp-heading)' }}>
              {page.heroHeading}
            </h1>
            {page.heroSubheading && <p className="mt-4 text-lg text-white/85">{page.heroSubheading}</p>}
            <EventMeta event={event} className="mt-6" />
            <CtaButton className="mt-8 bg-white text-[var(--lp-primary)]" />
          </div>
          <div className="relative">
            {event.bannerUrl ? (
              <img src={event.bannerUrl} alt="" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl ring-4 ring-white/20" />
            ) : (
              <DateCard startsAt={event.startsAt} />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 @4xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-6">
          {page.highlights.length > 0 && <Highlights items={page.highlights} variant="modern" />}
          {event.promoVideoUrl && <PromoVideo url={event.promoVideoUrl} />}
          {page.sections.map((section, i) => (
            <div key={section.id ?? i} className="rounded-2xl border border-current/10 bg-white/60 px-5 @md:px-7">
              <SectionShell title={section.title} variant="modern">
                <SectionContent section={section} event={event} />
              </SectionShell>
            </div>
          ))}
        </div>
        <aside className="@4xl:sticky @4xl:top-6 @4xl:self-start">
          <RegisterSection {...props} variant="modern" />
        </aside>
      </main>
    </>
  );
}

/** Shown in the Modern hero when there is no banner image. */
function DateCard({ startsAt }: { startsAt: string }) {
  const d = new Date(startsAt);
  const part = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { ...opts, timeZone: 'Asia/Kolkata' }).format(d);
  return (
    <div className="mx-auto flex aspect-square w-full max-w-xs flex-col items-center justify-center rounded-3xl bg-white text-[var(--lp-primary)] shadow-2xl">
      <span className="text-sm font-semibold tracking-[0.3em] uppercase opacity-70">{part({ month: 'long' })}</span>
      <span className="text-8xl leading-none font-bold" style={{ fontFamily: 'var(--lp-heading)' }}>
        {part({ day: 'numeric' })}
      </span>
      <span className="mt-1 text-sm font-medium opacity-70">
        {part({ weekday: 'long' })}, {part({ year: 'numeric' })}
      </span>
    </div>
  );
}
