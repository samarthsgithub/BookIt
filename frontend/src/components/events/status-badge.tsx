import { Badge } from '@/components/ui/badge';
import type { EventSummary } from '@/lib/types';

export function EventStatusBadge({ event }: { event: Pick<EventSummary, 'status' | 'isTakenDown' | 'registrationsClosed'> }) {
  if (event.isTakenDown) return <Badge tone="red">Taken down</Badge>;
  if (event.status === 'CANCELLED') return <Badge tone="red">Cancelled</Badge>;
  if (event.status === 'DRAFT') return <Badge tone="gray">Draft</Badge>;
  if (event.registrationsClosed) return <Badge tone="yellow">Registrations closed</Badge>;
  return <Badge tone="green">Published</Badge>;
}
