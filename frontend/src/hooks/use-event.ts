'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { EventDetail } from '@/lib/types';

export const eventKey = (id: string) => ['event', id] as const;

export function useEvent(id: string) {
  return useQuery({
    queryKey: eventKey(id),
    queryFn: () => api.get<{ event: EventDetail }>(`/events/${id}`).then((r) => r.event),
  });
}
