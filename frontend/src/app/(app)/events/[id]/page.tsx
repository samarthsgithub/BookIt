'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CalendarDays, Check, Copy, ListChecks, LayoutTemplate, MapPin, Ticket, Users } from 'lucide-react';
import { EventActions } from '@/components/events/event-actions';
import { RegistrationsChart } from '@/components/events/registrations-chart';
import { Card, CardHeader } from '@/components/ui/card';
import { Skeleton, Spinner } from '@/components/ui/states';
import { useEvent } from '@/hooks/use-event';
import { api } from '@/lib/api';
import type { EventStats } from '@/lib/types';
import { formatDateTime, formatEventWhen, publicEventUrl } from '@/lib/utils';
import { REGISTRATION_CLOSED_MESSAGES } from '@/lib/validation';

export default function EventOverviewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: event } = useEvent(id);
  const stats = useQuery({ queryKey: ['stats', id], queryFn: () => api.get<EventStats>(`/events/${id}/stats`) });
  const [copied, setCopied] = useState(false);

  if (!event) return <Spinner />;
  const url = publicEventUrl(event.slug);
  const state = event.registrationState;

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const cards = [
    { label: 'Registrations', value: stats.data?.totalRegistrations, icon: Users },
    { label: 'Seats remaining', value: stats.data?.seatsRemaining, icon: Ticket },
    { label: 'Event capacity', value: stats.data?.maxCapacity, icon: ListChecks },
  ];

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1.5 text-sm">
            <p className="flex items-center gap-2 text-slate-600">
              <CalendarDays className="h-4 w-4" /> {formatEventWhen(event.startsAt, event.endsAt)}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <MapPin className="h-4 w-4" /> {event.mode === 'ONLINE' ? 'Online' : event.venueName}
            </p>
            <p className={state.open ? 'font-medium text-emerald-700' : 'font-medium text-amber-700'}>
              {state.open ? 'Registrations are open' : REGISTRATION_CLOSED_MESSAGES[state.reason]}
              <span className="font-normal text-slate-500">
                {' '}
                · window {formatDateTime(event.registrationOpensAt)} – {formatDateTime(event.registrationClosesAt)}
              </span>
            </p>
          </div>
          <EventActions event={event} />
        </div>
        <div className="mt-4 flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row sm:items-center">
          <span className="text-xs font-medium text-slate-500">Public link</span>
          <code className="min-w-0 flex-1 truncate text-sm text-slate-800">{url}</code>
          <button onClick={copy} className="inline-flex items-center gap-1 self-start rounded-md px-2 py-1 text-sm text-brand-700 hover:bg-brand-50 sm:self-auto">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        {event.status === 'DRAFT' && (
          <p className="mt-3 text-sm text-slate-500">
            This event is a draft. Design the{' '}
            <Link href={`/events/${id}/page-builder`} className="font-medium text-brand-600">
              landing page
            </Link>{' '}
            and{' '}
            <Link href={`/events/${id}/form-builder`} className="font-medium text-brand-600">
              form
            </Link>
            , then publish to make the link work.
          </p>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              {stats.isLoading ? <Skeleton className="mt-1 h-7 w-12" /> : <p className="text-2xl font-semibold">{value}</p>}
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Registrations over time" />
          <div className="p-4">{stats.data ? <RegistrationsChart data={stats.data.overTime} /> : <Skeleton className="h-56" />}</div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="By ticket category" action={<Link href={`/events/${id}/tickets`} className="text-sm text-brand-600">Edit</Link>} />
          <div className="space-y-4 p-5">
            {stats.data?.byTicket.map((t) => {
              const pct = t.capacity ? Math.round((t.registered / t.capacity) * 100) : 0;
              return (
                <div key={t.id}>
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">
                      {t.name} {!t.isActive && <span className="text-xs font-normal text-slate-400">(off sale)</span>}
                    </span>
                    <span className="text-slate-500">
                      {t.registered} / {t.capacity} · {t.remaining} left
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </div>
              );
            })}
            {stats.isLoading && <Skeleton className="h-20" />}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: 'page-builder', title: 'Design landing page', text: 'Sections, colors, fonts and templates', icon: LayoutTemplate },
          { href: 'form-builder', title: 'Edit registration form', text: 'Choose what to ask attendees', icon: ListChecks },
          { href: 'participants', title: 'View participants', text: 'Search, filter and export to CSV', icon: Users },
        ].map(({ href, title, text, icon: Icon }) => (
          <Link key={href} href={`/events/${id}/${href}`} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300 hover:shadow-sm">
            <Icon className="h-5 w-5 text-brand-600" />
            <p className="mt-2 font-medium">{title}</p>
            <p className="text-sm text-slate-500">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
