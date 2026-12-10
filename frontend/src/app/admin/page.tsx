'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Building2, CalendarDays, LogOut, ShieldCheck, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Logo } from '@/components/logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/states';
import { ApiError, api, errorMessage } from '@/lib/api';
import { cn, formatDate } from '@/lib/utils';

interface Stats {
  organizations: number;
  activeOrganizations: number;
  events: number;
  publishedEvents: number;
  registrations: number;
}
interface AdminOrg {
  id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  _count: { events: number };
}
interface AdminEvent {
  id: string;
  name: string;
  slug: string;
  status: string;
  startsAt: string;
  registeredCount: number;
  maxCapacity: number;
  isTakenDown: boolean;
  takedownReason: string | null;
  organization: { id: string; name: string };
}

export default function AdminPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'organizations' | 'events'>('organizations');
  const [takedown, setTakedown] = useState<AdminEvent | null>(null);
  const [reason, setReason] = useState('');

  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api.get<Stats>('/admin/stats') });
  const orgs = useQuery({ queryKey: ['admin', 'orgs'], queryFn: () => api.get<{ organizations: AdminOrg[] }>('/admin/organizations').then((r) => r.organizations) });
  const events = useQuery({ queryKey: ['admin', 'events'], queryFn: () => api.get<{ events: AdminEvent[] }>('/admin/events').then((r) => r.events) });

  useEffect(() => {
    if (stats.error instanceof ApiError && stats.error.status === 401) router.replace('/admin/login');
  }, [stats.error, router]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin'] });
  const toggleOrg = useMutation({
    mutationFn: (org: AdminOrg) => api.patch(`/admin/organizations/${org.id}`, { isActive: !org.isActive }),
    onSuccess: (_d, org) => {
      toast.success(org.isActive ? `${org.name} deactivated` : `${org.name} activated`);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const setTakenDown = useMutation({
    mutationFn: ({ event, takenDown }: { event: AdminEvent; takenDown: boolean }) =>
      api.patch(`/admin/events/${event.id}/takedown`, { takenDown, reason: takenDown ? reason : undefined }),
    onSuccess: (_d, { takenDown }) => {
      toast.success(takenDown ? 'Event taken down' : 'Event restored');
      setTakedown(null);
      setReason('');
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  async function logout() {
    await api.post('/auth/logout').catch(() => undefined);
    queryClient.clear();
    router.replace('/admin/login');
  }

  const cards = [
    { label: 'Organizations', value: stats.data && `${stats.data.activeOrganizations} / ${stats.data.organizations} active`, icon: Building2 },
    { label: 'Events', value: stats.data && `${stats.data.publishedEvents} / ${stats.data.events} live`, icon: CalendarDays },
    { label: 'Total registrations', value: stats.data?.registrations, icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo href="/admin" />
            <Badge tone="blue">
              <ShieldCheck className="mr-1 h-3 w-3" /> Admin
            </Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" /> Log out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map(({ label, value, icon: Icon }) => (
            <Card key={label} className="flex items-center gap-4 p-5">
              <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                {stats.isLoading ? <Skeleton className="mt-1 h-7 w-24" /> : <p className="text-xl font-semibold">{value}</p>}
              </div>
            </Card>
          ))}
        </div>

        <Card className="overflow-hidden">
          <CardHeader
            title={tab === 'organizations' ? 'All organizations' : 'All events'}
            action={
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm" role="tablist">
                {(['organizations', 'events'] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('rounded-md px-3 py-1 capitalize', tab === t ? 'bg-white font-medium shadow-sm' : 'text-slate-600')}>
                    {t}
                  </button>
                ))}
              </div>
            }
          />
          <div className="overflow-x-auto">
            {tab === 'organizations' ? (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-medium">Organization</th>
                    <th className="px-4 py-3 font-medium">Contact</th>
                    <th className="px-4 py-3 font-medium">Events</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orgs.data?.map((org) => (
                    <tr key={org.id}>
                      <td className="px-4 py-3 font-medium">{org.name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {org.email}
                        <br />
                        <span className="text-xs">{org.phone}</span>
                      </td>
                      <td className="px-4 py-3">{org._count.events}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(org.createdAt)}</td>
                      <td className="px-4 py-3">{org.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Deactivated</Badge>}</td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={org.isActive ? 'outlineDanger' : 'secondary'}
                          loading={toggleOrg.isPending && toggleOrg.variables?.id === org.id}
                          onClick={() => toggleOrg.mutate(org)}
                        >
                          {org.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 font-medium">Event</th>
                    <th className="px-4 py-3 font-medium">Organization</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Registrations</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.data?.map((event) => (
                    <tr key={event.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{event.name}</p>
                        <p className="text-xs text-slate-500">/event/{event.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{event.organization.name}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(event.startsAt)}</td>
                      <td className="px-4 py-3">
                        {event.registeredCount} / {event.maxCapacity}
                      </td>
                      <td className="px-4 py-3">
                        {event.isTakenDown ? <Badge tone="red">Taken down</Badge> : <Badge tone={event.status === 'PUBLISHED' ? 'green' : 'gray'}>{event.status.toLowerCase()}</Badge>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {event.isTakenDown ? (
                          <Button size="sm" variant="secondary" onClick={() => setTakenDown.mutate({ event, takenDown: false })}>
                            Restore
                          </Button>
                        ) : (
                          <Button size="sm" variant="outlineDanger" onClick={() => setTakedown(event)}>
                            Take down
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {(orgs.isLoading || events.isLoading) && <Skeleton className="m-4 h-24" />}
          </div>
        </Card>
      </main>

      <Dialog open={Boolean(takedown)} onOpenChange={(o) => !o && setTakedown(null)} title={`Take down "${takedown?.name}"?`} description="The event is unpublished and hidden from the public. The organizer sees your reason.">
        <Textarea rows={3} placeholder="Reason (e.g. reported as spam)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setTakedown(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={setTakenDown.isPending} onClick={() => takedown && setTakenDown.mutate({ event: takedown, takenDown: true })}>
            Take down
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
