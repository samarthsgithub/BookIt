import type { ReactNode } from 'react';
import { Clock, Globe, Mail, MapPin, Phone } from 'lucide-react';
import type { LandingEvent, LandingSection } from '@/lib/types';
import { cn } from '@/lib/utils';

/*
 * One component per section type. Layout responds to the *container* width (@md:, @lg:)
 * rather than the viewport, so the builder's mobile preview looks exactly like a phone.
 */

export type SectionVariant = 'classic' | 'modern';

export function SectionShell({ id, title, children, variant, className }: { id?: string; title: string; children: ReactNode; variant: SectionVariant; className?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-6', variant === 'classic' ? 'py-12 @md:py-16' : 'py-8', className)}>
      <h2
        className={cn('mb-6 font-bold tracking-tight', variant === 'classic' ? 'text-center text-2xl @md:text-3xl' : 'text-xl @md:text-2xl')}
        style={{ fontFamily: 'var(--lp-heading)' }}
      >
        {title}
        {variant === 'classic' && <span className="mx-auto mt-3 block h-1 w-12 rounded-full bg-[var(--lp-accent)]" />}
      </h2>
      {children}
    </section>
  );
}

const Muted = ({ children }: { children: ReactNode }) => <p className="text-center text-sm opacity-60">{children}</p>;

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed opacity-90">
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

function AboutContent({ content }: { content: { body?: string; imageUrl?: string } }) {
  if (!content.body && !content.imageUrl) return <Muted>Tell attendees what this event is about.</Muted>;
  return (
    <div className={cn('grid items-center gap-8', content.imageUrl && '@lg:grid-cols-2')}>
      {content.body && <Paragraphs text={content.body} />}
      {content.imageUrl && <img src={content.imageUrl} alt="" className="w-full rounded-2xl object-cover shadow-sm" />}
    </div>
  );
}

function ScheduleContent({ content }: { content: { items?: { time: string; title: string; description?: string; speaker?: string }[] } }) {
  const items = content.items ?? [];
  if (!items.length) return <Muted>The schedule will be announced soon.</Muted>;
  return (
    <ol className="relative mx-auto max-w-3xl space-y-4 border-l-2 border-[var(--lp-primary)]/20 pl-6">
      {items.map((item, i) => (
        <li key={i} className="relative">
          <span className="absolute top-1.5 -left-[31px] h-3 w-3 rounded-full border-2 border-[var(--lp-bg)] bg-[var(--lp-primary)]" />
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--lp-primary)]">
            <Clock className="h-3.5 w-3.5" /> {item.time}
          </p>
          <p className="mt-0.5 font-semibold">{item.title}</p>
          {item.speaker && <p className="text-sm opacity-70">with {item.speaker}</p>}
          {item.description && <p className="mt-1 text-sm opacity-80">{item.description}</p>}
        </li>
      ))}
    </ol>
  );
}

function SpeakersContent({ content }: { content: { people?: { name: string; role?: string; bio?: string; photoUrl?: string }[] } }) {
  const people = content.people ?? [];
  if (!people.length) return <Muted>Speakers will be announced soon.</Muted>;
  return (
    <div className="grid grid-cols-2 gap-5 @lg:grid-cols-3 @4xl:grid-cols-4">
      {people.map((p, i) => (
        <div key={i} className="text-center">
          {p.photoUrl ? (
            <img src={p.photoUrl} alt={p.name} className="mx-auto aspect-square w-28 rounded-full object-cover shadow @md:w-32" />
          ) : (
            <div className="mx-auto flex aspect-square w-28 items-center justify-center rounded-full bg-[var(--lp-primary)]/10 text-3xl font-bold text-[var(--lp-primary)] @md:w-32">
              {p.name.charAt(0)}
            </div>
          )}
          <p className="mt-3 font-semibold">{p.name}</p>
          {p.role && <p className="text-sm opacity-70">{p.role}</p>}
          {p.bio && <p className="mt-1 text-xs opacity-70">{p.bio}</p>}
        </div>
      ))}
    </div>
  );
}

function SponsorsContent({ content }: { content: { sponsors?: { name: string; tier?: string; logoUrl?: string; website?: string }[] } }) {
  const sponsors = content.sponsors ?? [];
  if (!sponsors.length) return <Muted>Interested in sponsoring? Get in touch!</Muted>;
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {sponsors.map((s, i) => {
        const card = (
          <div className="flex h-24 w-40 flex-col items-center justify-center rounded-xl border border-black/5 bg-white p-3 text-slate-900 shadow-sm">
            {s.logoUrl ? <img src={s.logoUrl} alt={s.name} className="max-h-12 max-w-full object-contain" /> : <span className="font-semibold">{s.name}</span>}
            {s.tier && <span className="mt-1 text-[10px] tracking-wide text-slate-500 uppercase">{s.tier}</span>}
          </div>
        );
        return s.website ? (
          <a key={i} href={s.website} target="_blank" rel="noreferrer noopener" className="transition-transform hover:-translate-y-0.5">
            {card}
          </a>
        ) : (
          <div key={i}>{card}</div>
        );
      })}
    </div>
  );
}

function VenueContent({ content, event }: { content: { venueName?: string; address?: string; mapUrl?: string; directions?: string }; event: LandingEvent }) {
  const name = content.venueName || event.venueName;
  const address = content.address || event.venueAddress;
  if (event.mode === 'ONLINE' && !name) {
    return <Muted>This is an online event. The joining link is sent to you after registration.</Muted>;
  }
  const mapQuery = encodeURIComponent([name, address].filter(Boolean).join(', '));
  return (
    <div className="mx-auto grid max-w-4xl gap-6 @lg:grid-cols-2">
      <div className="space-y-3">
        <p className="flex items-start gap-2 text-lg font-semibold">
          <MapPin className="mt-1 h-5 w-5 shrink-0 text-[var(--lp-primary)]" /> {name}
        </p>
        {address && <p className="opacity-80">{address}</p>}
        {content.directions && <p className="text-sm whitespace-pre-line opacity-80">{content.directions}</p>}
        {event.mode === 'HYBRID' && <p className="text-sm opacity-70">You can also join online. The link is in your confirmation email.</p>}
        <a
          href={content.mapUrl || `https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-block text-sm font-semibold text-[var(--lp-primary)] underline-offset-4 hover:underline"
        >
          Open in Google Maps →
        </a>
      </div>
      {mapQuery && (
        <iframe
          title="Venue map"
          className="h-56 w-full rounded-xl border-0"
          loading="lazy"
          src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
        />
      )}
    </div>
  );
}

function FaqContent({ content }: { content: { items?: { question: string; answer: string }[] } }) {
  const items = content.items ?? [];
  if (!items.length) return <Muted>No questions yet.</Muted>;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {items.map((item, i) => (
        <details key={i} className="group rounded-xl border border-current/10 bg-white/50 p-4 open:shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
            {item.question}
            <span className="text-[var(--lp-primary)] transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 text-sm whitespace-pre-line opacity-80">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

function ContactContent({ content, event }: { content: { email?: string; phone?: string; website?: string; note?: string }; event: LandingEvent }) {
  const email = content.email || event.contactEmail;
  const phone = content.phone || event.contactPhone;
  return (
    <div className="mx-auto max-w-2xl text-center">
      {content.note && <p className="mb-4 opacity-80">{content.note}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {email && (
          <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-[var(--lp-radius)] border border-current/15 px-4 py-2 text-sm hover:bg-black/5">
            <Mail className="h-4 w-4 text-[var(--lp-primary)]" /> {email}
          </a>
        )}
        {phone && (
          <a href={`tel:${phone}`} className="inline-flex items-center gap-2 rounded-[var(--lp-radius)] border border-current/15 px-4 py-2 text-sm hover:bg-black/5">
            <Phone className="h-4 w-4 text-[var(--lp-primary)]" /> {phone}
          </a>
        )}
        {content.website && (
          <a href={content.website} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-2 rounded-[var(--lp-radius)] border border-current/15 px-4 py-2 text-sm hover:bg-black/5">
            <Globe className="h-4 w-4 text-[var(--lp-primary)]" /> Website
          </a>
        )}
      </div>
      <p className="mt-4 text-sm opacity-60">Organized by {event.organizerName}</p>
    </div>
  );
}

function GalleryContent({ content, event }: { content: { images?: string[] }; event: LandingEvent }) {
  const images = content.images?.length ? content.images : event.galleryUrls;
  if (!images.length) return <Muted>Photos coming soon.</Muted>;
  return (
    <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3">
      {images.map((src, i) => (
        <img key={i} src={src} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" loading="lazy" />
      ))}
    </div>
  );
}

export function SectionContent({ section, event }: { section: LandingSection; event: LandingEvent }) {
  const c = section.content ?? {};
  switch (section.type) {
    case 'ABOUT':
    case 'CUSTOM':
      return <AboutContent content={c} />;
    case 'SCHEDULE':
      return <ScheduleContent content={c} />;
    case 'SPEAKERS':
      return <SpeakersContent content={c} />;
    case 'SPONSORS':
      return <SponsorsContent content={c} />;
    case 'VENUE':
      return <VenueContent content={c} event={event} />;
    case 'FAQ':
      return <FaqContent content={c} />;
    case 'CONTACT':
      return <ContactContent content={c} event={event} />;
    case 'GALLERY':
      return <GalleryContent content={c} event={event} />;
    default:
      return null;
  }
}
