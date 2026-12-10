'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Eye } from 'lucide-react';
import { EventLandingPage } from '@/components/landing/event-landing-page';
import { ErrorState, Spinner } from '@/components/ui/states';
import { useEvent } from '@/hooks/use-event';
import { api, errorMessage } from '@/lib/api';
import type { FormField, LandingPage } from '@/lib/types';

/** Full-screen preview of the saved landing page, available before the event is published. */
export default function PreviewPage() {
  const { id } = useParams<{ id: string }>();
  const event = useEvent(id);
  const landing = useQuery({ queryKey: ['landing', id], queryFn: () => api.get<{ landingPage: LandingPage }>(`/events/${id}/landing`).then((r) => r.landingPage) });
  const form = useQuery({ queryKey: ['form', id], queryFn: () => api.get<{ fields: FormField[] }>(`/events/${id}/form`).then((r) => r.fields) });

  const error = event.error ?? landing.error ?? form.error;
  if (error) return <div className="p-6"><ErrorState message={errorMessage(error)} /></div>;
  if (!event.data || !landing.data || !form.data) return <Spinner label="Loading preview…" />;

  const e = event.data;
  const tickets = e.ticketCategories
    .filter((t) => t.isActive)
    .map((t) => ({ id: t.id, name: t.name, description: t.description, capacity: t.capacity, seatsRemaining: Math.max(0, t.capacity - t.registeredCount) }));

  return (
    <div>
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2 text-sm text-white">
        <span className="inline-flex items-center gap-2">
          <Eye className="h-4 w-4" /> Preview of the saved page. {e.status === 'PUBLISHED' ? 'This page is live.' : 'Not visible to the public until you publish.'}
        </span>
        <Link href={`/events/${id}/page-builder`} className="inline-flex items-center gap-1 rounded-md bg-white/10 px-3 py-1 hover:bg-white/20">
          <ArrowLeft className="h-4 w-4" /> Back to builder
        </Link>
      </div>
      <EventLandingPage
        event={e}
        page={{ ...landing.data, sections: landing.data.sections.filter((s) => s.isVisible) }}
        fields={form.data}
        tickets={tickets}
        registrationState={{ open: true, seatsRemaining: Math.max(0, e.maxCapacity - e.registeredCount) }}
        preview
      />
    </div>
  );
}
