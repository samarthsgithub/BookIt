'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { EventStatusBadge } from '@/components/events/status-badge';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useEvent } from '@/hooks/use-event';
import { ApiError, errorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';

const tabs = [
  { href: '', label: 'Overview' },
  { href: '/edit', label: 'Details' },
  { href: '/page-builder', label: 'Landing page' },
  { href: '/form-builder', label: 'Registration form' },
  { href: '/tickets', label: 'Tickets' },
  { href: '/participants', label: 'Participants' },
];

export default function EventLayout({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const { data: event, isLoading, error } = useEvent(id);
  const base = `/events/${id}`;

  if (error) {
    return (
      <ErrorState
        message={error instanceof ApiError && error.status === 404 ? 'This event does not exist or you do not have access to it.' : errorMessage(error)}
      />
    );
  }

  return (
    <div>
      <Link href="/events" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All events
      </Link>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {isLoading || !event ? (
          <Skeleton className="h-8 w-64" />
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight">{event.name}</h1>
            <EventStatusBadge event={event} />
            {event.status !== 'DRAFT' && !event.isTakenDown && (
              <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700">
                View live page <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </>
        )}
      </div>
      {event?.isTakenDown && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          This event was taken down by the platform admin{event.takedownReason ? `: ${event.takedownReason}` : ''}. It is hidden from the public.
        </div>
      )}
      <nav className="-mx-4 mb-6 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0" aria-label="Event sections">
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const href = base + tab.href;
            const active = tab.href === '' ? pathname === base : pathname.startsWith(href);
            return (
              <Link
                key={tab.label}
                href={href}
                className={cn(
                  '-mb-px border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap',
                  active ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
      {children}
    </div>
  );
}
