'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Ban, Globe, Lock, LockOpen, Trash2, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { eventKey } from '@/hooks/use-event';
import { api, errorMessage } from '@/lib/api';
import type { EventDetail } from '@/lib/types';

type Action = 'publish' | 'unpublish' | 'close-registrations' | 'reopen-registrations' | 'cancel' | 'delete';

const CONFIRM: Partial<Record<Action, { title: string; description: string; label: string; danger?: boolean }>> = {
  unpublish: { title: 'Unpublish this event?', description: 'The public page will stop working until you publish again. Existing registrations are kept.', label: 'Unpublish' },
  cancel: { title: 'Cancel this event?', description: 'The page stays visible with a "cancelled" notice and registrations are closed. This cannot be undone.', label: 'Cancel event', danger: true },
  delete: { title: 'Delete this event permanently?', description: 'The event, its page, form and ALL registrations will be deleted. This cannot be undone.', label: 'Delete forever', danger: true },
};

const SUCCESS: Record<Action, string> = {
  publish: 'Event published. Your page is live!',
  unpublish: 'Event unpublished',
  'close-registrations': 'Registrations closed',
  'reopen-registrations': 'Registrations reopened',
  cancel: 'Event cancelled',
  delete: 'Event deleted',
};

export function EventActions({ event }: { event: EventDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<Action | null>(null);

  const mutation = useMutation({
    mutationFn: (action: Action) => (action === 'delete' ? api.delete(`/events/${event.id}`) : api.post(`/events/${event.id}/${action}`)),
    onSuccess: async (_data, action) => {
      toast.success(SUCCESS[action]);
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (action === 'delete') {
        queryClient.removeQueries({ queryKey: eventKey(event.id) });
        router.replace('/events');
      } else {
        await queryClient.invalidateQueries({ queryKey: eventKey(event.id) });
      }
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const run = (action: Action) => (CONFIRM[action] ? setConfirm(action) : mutation.mutate(action));
  const busy = (action: Action) => mutation.isPending && mutation.variables === action;
  const cancelled = event.status === 'CANCELLED';

  return (
    <div className="flex flex-wrap gap-2">
      {event.status === 'DRAFT' && (
        <Button onClick={() => run('publish')} loading={busy('publish')} disabled={event.isTakenDown}>
          <Globe className="h-4 w-4" /> Publish
        </Button>
      )}
      {event.status === 'PUBLISHED' && (
        <Button variant="secondary" onClick={() => run('unpublish')}>
          <EyeOff className="h-4 w-4" /> Unpublish
        </Button>
      )}
      {!cancelled &&
        (event.registrationsClosed ? (
          <Button variant="secondary" onClick={() => run('reopen-registrations')} loading={busy('reopen-registrations')}>
            <LockOpen className="h-4 w-4" /> Reopen registrations
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => run('close-registrations')} loading={busy('close-registrations')}>
            <Lock className="h-4 w-4" /> Close registrations
          </Button>
        ))}
      {!cancelled && (
        <Button variant="outlineDanger" onClick={() => run('cancel')}>
          <Ban className="h-4 w-4" /> Cancel event
        </Button>
      )}
      <Button variant="outlineDanger" onClick={() => run('delete')}>
        <Trash2 className="h-4 w-4" /> Delete
      </Button>

      {confirm && CONFIRM[confirm] && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setConfirm(null)}
          title={CONFIRM[confirm]!.title}
          description={CONFIRM[confirm]!.description}
          confirmLabel={CONFIRM[confirm]!.label}
          danger={CONFIRM[confirm]!.danger}
          loading={mutation.isPending}
          onConfirm={() => mutation.mutate(confirm)}
        />
      )}
    </div>
  );
}
