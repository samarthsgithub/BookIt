'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarDays, MapPin, Plus, Search, Video } from 'lucide-react';
import { CapacityBar } from '@/components/events/capacity-bar';
import { EventStatusBadge } from '@/components/events/status-badge';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { api, errorMessage } from '@/lib/api';
import type { EventSummary } from '@/lib/types';
import { formatDateTime, titleCase } from '@/lib/utils';

export default function EventsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['events'],
    queryFn: () => api.get<{ events: EventSummary[] }>('/events').then((r) => r.events),
  });

  const filtered = useMemo(
    () =>
      (data ?? []).filter(
        (e) => e.name.toLowerCase().includes(search.toLowerCase()) && (status === 'ALL' || e.status === status),
      ),
    [data, search, status],
  );

  const createButton = (
    <Link href="/events/new" className={buttonClass('primary')}>
      <Plus className="h-4 w-4" /> Create event
    </Link>
  );

  return (
    <>
      <PageHeader title="Events" description="Create, publish and manage your events." actions={createButton} />

      {data && data.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search events" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search events" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-44" aria-label="Filter by status">
            <option value="ALL">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      )}

      {error && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      )}

      {data && data.length === 0 && (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No events yet"
          description="Create your first event. We'll set up a landing page, registration form and tickets for you to customize."
          action={createButton}
        />
      )}

      {data && data.length > 0 && filtered.length === 0 && <EmptyState title="No events match your filters" />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((event) => (
          <Link key={event.id} href={`/events/${event.id}`} className="group">
            <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-md">
              <div className="aspect-[3/1] bg-gradient-to-br from-brand-500 to-brand-700">
                {event.bannerUrl && <img src={event.bannerUrl} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{event.name}</h3>
                  <EventStatusBadge event={event} />
                </div>
                <div className="space-y-1 text-sm text-slate-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" /> {formatDateTime(event.startsAt)}
                  </p>
                  <p className="flex items-center gap-2">
                    {event.mode === 'ONLINE' ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                    {event.mode === 'ONLINE' ? 'Online' : event.venueName} · {titleCase(event.category)}
                  </p>
                </div>
                <CapacityBar used={event.registeredCount} total={event.maxCapacity} />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
