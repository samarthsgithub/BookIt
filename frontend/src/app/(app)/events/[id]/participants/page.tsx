'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { EmptyState, ErrorState, Skeleton, Spinner } from '@/components/ui/states';
import { useDebounce } from '@/hooks/use-debounce';
import { useEvent } from '@/hooks/use-event';
import { api, errorMessage } from '@/lib/api';
import type { RegistrationDetail, RegistrationRow } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

interface ListResponse {
  items: RegistrationRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function ParticipantsPage() {
  const { id } = useParams<{ id: string }>();
  const { data: event } = useEvent(id);
  const [search, setSearch] = useState('');
  const [ticket, setTicket] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search.trim());

  // Any filter change goes back to page 1.
  useEffect(() => setPage(1), [debouncedSearch, ticket, from, to]);

  const params = new URLSearchParams();
  if (debouncedSearch) params.set('search', debouncedSearch);
  if (ticket) params.set('ticketCategoryId', ticket);
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const filterQuery = params.toString();
  params.set('page', String(page));
  params.set('pageSize', '20');

  const list = useQuery({
    queryKey: ['registrations', id, params.toString()],
    queryFn: () => api.get<ListResponse>(`/events/${id}/registrations?${params}`),
    placeholderData: keepPreviousData,
  });

  const hasFilters = Boolean(debouncedSearch || ticket || from || to);
  const clearFilters = () => {
    setSearch('');
    setTicket('');
    setFrom('');
    setTo('');
  };

  if (!event) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {list.data ? `${list.data.total} participant${list.data.total === 1 ? '' : 's'}${hasFilters ? ' match your filters' : ''}` : 'Loading…'}
        </p>
        <a href={`/api/v1/events/${id}/registrations/export.csv${filterQuery ? `?${filterQuery}` : ''}`} className={buttonClass('secondary')} download>
          <Download className="h-4 w-4" /> Export CSV
        </a>
      </div>

      <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_160px_160px_auto]">
        <div className="relative">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name, email, phone or ID" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search participants" />
        </div>
        <Select value={ticket} onChange={(e) => setTicket(e.target.value)} aria-label="Filter by ticket">
          <option value="">All tickets</option>
          {event.ticketCategories.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Registered from" title="Registered from" />
        <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="Registered to" title="Registered to" />
        <Button variant="ghost" onClick={clearFilters} disabled={!hasFilters}>
          <X className="h-4 w-4" /> Clear
        </Button>
      </Card>

      {list.error && <ErrorState message={errorMessage(list.error)} onRetry={() => list.refetch()} />}

      {list.isLoading && <Skeleton className="h-64" />}

      {list.data && list.data.total === 0 && (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={hasFilters ? 'No participants match these filters' : 'No registrations yet'}
          description={hasFilters ? 'Try a different search or clear the filters.' : event.status === 'PUBLISHED' ? 'Share your event link to start getting registrations.' : 'Publish your event to start collecting registrations.'}
          action={hasFilters ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button> : undefined}
        />
      )}

      {list.data && list.data.total > 0 && (
        <Card className="overflow-hidden">
          {/* Table on larger screens */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 font-medium">ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.data.items.map((r) => (
                  <tr key={r.id} onClick={() => setSelected(r.id)} className="cursor-pointer hover:bg-slate-50" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setSelected(r.id)}>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.attendeeName}</td>
                    <td className="px-4 py-3 text-slate-600">{r.attendeeEmail}</td>
                    <td className="px-4 py-3 text-slate-600">{r.attendeePhone ?? '-'}</td>
                    <td className="px-4 py-3">
                      <Badge tone="blue">{r.ticketCategory.name}</Badge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Cards on mobile */}
          <div className="divide-y divide-slate-100 md:hidden">
            {list.data.items.map((r) => (
              <button key={r.id} onClick={() => setSelected(r.id)} className="block w-full p-4 text-left hover:bg-slate-50">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{r.attendeeName}</p>
                  <Badge tone="blue">{r.ticketCategory.name}</Badge>
                </div>
                <p className="text-sm text-slate-500">{r.attendeeEmail}</p>
                <p className="mt-1 text-xs text-slate-400">{formatDateTime(r.createdAt)}</p>
              </button>
            ))}
          </div>
          {list.data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
              <span className="text-slate-500">
                Page {list.data.page} of {list.data.totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= list.data.totalPages}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <ParticipantDrawer eventId={id} registrationId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function ParticipantDrawer({ eventId, registrationId, onClose }: { eventId: string; registrationId: string | null; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['registration', eventId, registrationId],
    queryFn: () => api.get<{ registration: RegistrationDetail }>(`/events/${eventId}/registrations/${registrationId}`).then((r) => r.registration),
    enabled: Boolean(registrationId),
  });

  const format = (value: unknown) => {
    if (value === null || value === undefined || value === '') return <span className="text-slate-400">Not answered</span>;
    return Array.isArray(value) ? value.join(', ') : String(value);
  };

  return (
    <Dialog open={Boolean(registrationId)} onOpenChange={(open) => !open && onClose()} title={data?.attendeeName ?? 'Participant'} description={data ? `Registration ${data.code}` : undefined} side="right">
      {isLoading && <Spinner />}
      {error && <ErrorState message={errorMessage(error)} />}
      {data && (
        <dl className="divide-y divide-slate-100 text-sm">
          <Row label="Ticket" value={data.ticketCategory.name} />
          <Row label="Registered at" value={formatDateTime(data.createdAt)} />
          <Row label="Status" value={data.status} />
          {data.answers.map((a) => (
            <Row key={a.fieldId} label={a.label} value={format(a.value)} />
          ))}
        </dl>
      )}
    </Dialog>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-5 gap-3 py-3">
      <dt className="col-span-2 text-slate-500">{label}</dt>
      <dd className="col-span-3 break-words text-slate-900">{value}</dd>
    </div>
  );
}
