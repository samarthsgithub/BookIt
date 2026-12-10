import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, MapPin, Video } from 'lucide-react';
import { Logo } from '@/components/logo';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/states';
import { serverGet } from '@/lib/server-api';
import type { PublicEventsResponse } from '@/lib/types';
import { formatEventWhen, titleCase } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Discover events',
  description: 'Browse upcoming events open for registration on EventHub.',
};

// Seat counts change constantly across every organizer, so this is never statically cached.
export const dynamic = 'force-dynamic';

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const data = (await serverGet<PublicEventsResponse>(`/public/events?page=${page}`)) ?? { events: [], total: 0, page: 1, pageSize: 24 };
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className={buttonClass('ghost')}>Log in</Link>
          <Link href="/signup" className={buttonClass('primary')}>Get started</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pt-6 pb-20 sm:px-8">
        <h1 className="font-display text-3xl text-ink sm:text-4xl">Discover events</h1>
        <p className="mt-2 text-ink/60">Open registrations from every organization on EventHub.</p>

        {data.events.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" />}
              title="No events open for registration right now"
              description="Check back soon, or create your own event in a few minutes."
              action={
                <Link href="/signup" className={buttonClass('primary')}>
                  Create an event
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.events.map((event) => (
              <Link
                key={event.slug}
                href={`/event/${event.slug}`}
                className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-[0_16px_40px_-20px_rgba(33,28,24,0.25)]"
              >
                <div className="relative h-40 w-full overflow-hidden bg-stone-100">
                  {event.bannerUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- external, organizer-supplied URLs; see event-landing-page.tsx
                    <img src={event.bannerUrl} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  )}
                </div>
                <div className="p-5">
                  <p className="text-xs font-medium tracking-wide text-brand-600 uppercase">{titleCase(event.category)}</p>
                  <h2 className="font-display mt-1.5 text-lg text-ink">{event.name}</h2>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-ink/60">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" /> {formatEventWhen(event.startsAt, event.endsAt)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/60">
                    {event.mode === 'ONLINE' ? <Video className="h-3.5 w-3.5 shrink-0" /> : <MapPin className="h-3.5 w-3.5 shrink-0" />}
                    {event.mode === 'ONLINE' ? 'Online' : (event.venueName ?? 'In person')}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                    <span className="text-ink/50">By {event.organization.name}</span>
                    <span className={event.seatsRemaining > 0 ? 'font-medium text-emerald-700' : 'font-medium text-red-600'}>
                      {event.seatsRemaining > 0 ? `${event.seatsRemaining} seats left` : 'Sold out'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={n === 1 ? '/discover' : `/discover?page=${n}`}
                className={n === page ? buttonClass('primary', 'sm', 'w-9 p-0') : buttonClass('secondary', 'sm', 'w-9 p-0')}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
      </section>
    </div>
  );
}
