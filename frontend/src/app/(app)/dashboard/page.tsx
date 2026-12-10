'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarCheck, CalendarDays, Plus, Users } from 'lucide-react';
import { CapacityBar } from '@/components/events/capacity-bar';
import { EventStatusBadge } from '@/components/events/status-badge';
import { buttonClass } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useCurrentOrg } from '@/hooks/use-auth';
import { api, errorMessage } from '@/lib/api';
import type { EventSummary } from '@/lib/types';
import { cn, formatDateTime } from '@/lib/utils';

type DashboardEvent = Pick<EventSummary, 'id' | 'name' | 'slug' | 'startsAt' | 'status' | 'registeredCount' | 'maxCapacity' | 'bannerUrl'> & {
  isTakenDown?: boolean;
  registrationsClosed?: boolean;
};

interface DashboardData {
  stats: { totalEvents: number; activeEvents: number; totalRegistrations: number };
  upcoming: DashboardEvent[];
  past: DashboardEvent[];
  recentRegistrations: {
    id: string;
    code: string;
    attendeeName: string;
    attendeeEmail: string;
    createdAt: string;
    event: { id: string; name: string };
    ticketCategory: { name: string };
  }[];
}

export default function DashboardPage() {
  const { data: org } = useCurrentOrg();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<DashboardData>('/org/dashboard'),
  });

  const createButton = (
    <Link href="/events/new" className={buttonClass('primary')}>
      <Plus className="h-4 w-4" /> Create event
    </Link>
  );

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;

  const stats = [
    { label: 'Total events', value: data?.stats.totalEvents, icon: CalendarDays },
    { label: 'Active events', value: data?.stats.activeEvents, icon: CalendarCheck },
    { label: 'Total registrations', value: data?.stats.totalRegistrations, icon: Users },
  ];
  const events = data ? data[tab] : [];

  return (
    <>
      <PageHeader title={`Welcome${org ? `, ${org.name}` : ''}`} description="Here's what's happening with your events." actions={createButton} />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              {isLoading ? <Skeleton className="mt-1 h-7 w-12" /> : <p className="text-2xl font-semibold">{value}</p>}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Your events"
            action={
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm" role="tablist">
                {(['upcoming', 'past'] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={cn('rounded-md px-3 py-1 capitalize', tab === t ? 'bg-white font-medium shadow-sm' : 'text-slate-600')}
                  >
                    {t}
                  </button>
                ))}
              </div>
            }
          />
          <div className="divide-y divide-slate-100">
            {isLoading &&
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="p-5">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="mt-2 h-4 w-1/3" />
                </div>
              ))}
            {!isLoading && events.length === 0 && (
              <div className="p-5">
                <EmptyState
                  title={tab === 'upcoming' ? 'No upcoming events' : 'No past events yet'}
                  description={tab === 'upcoming' ? 'Create your first event and share its page in minutes.' : 'Events appear here after they end.'}
                  action={tab === 'upcoming' ? createButton : undefined}
                />
              </div>
            )}
            {events.map((event) => (
              <Link key={event.id} href={`/events/${event.id}`} className="flex flex-col gap-3 p-5 hover:bg-slate-50 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-slate-900">{event.name}</p>
                    <EventStatusBadge event={{ status: event.status, isTakenDown: !!event.isTakenDown, registrationsClosed: !!event.registrationsClosed }} />
                  </div>
                  <p className="mt-0.5 text-sm text-slate-500">{formatDateTime(event.startsAt)}</p>
                </div>
                <div className="w-full sm:w-44">
                  <CapacityBar used={event.registeredCount} total={event.maxCapacity} />
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Recent registrations" />
          <div className="divide-y divide-slate-100">
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-3">
                  <Skeleton className="h-4 w-2/3" />
                </div>
              ))}
            {!isLoading && data?.recentRegistrations.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-slate-500">No registrations yet. Publish an event to start collecting them.</p>
            )}
            {data?.recentRegistrations.map((r) => (
              <Link key={r.id} href={`/events/${r.event.id}/participants`} className="block px-5 py-3 hover:bg-slate-50">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">{r.attendeeName}</p>
                  <span className="shrink-0 text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
                </div>
                <p className="truncate text-xs text-slate-500">
                  {r.event.name} · {r.ticketCategory.name}
                </p>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
