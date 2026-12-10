/**
 * SHARED FILE: an identical copy lives in frontend/src/lib/validation/.
 * Source of truth: backend/src/validation/shared/.
 *
 * One function decides whether an event accepts registrations right now.
 * The public page uses it to show the form or a banner, and the register endpoint uses it
 * to reject requests. Because it is evaluated on every request, registrations close
 * automatically when seats run out or the end date passes; no background job is needed.
 */

export type RegistrationClosedReason =
  | 'NOT_PUBLISHED'
  | 'CANCELLED'
  | 'CLOSED'
  | 'NOT_STARTED'
  | 'ENDED'
  | 'SOLD_OUT';

export interface RegistrationStateInput {
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  registrationsClosed: boolean;
  registrationOpensAt: string | Date;
  registrationClosesAt: string | Date;
  maxCapacity: number;
  registeredCount: number;
}

export interface TicketAvailabilityInput {
  capacity: number;
  registeredCount: number;
  isActive: boolean;
}

export type RegistrationState =
  | { open: true; seatsRemaining: number }
  | { open: false; reason: RegistrationClosedReason; seatsRemaining: number };

export const REGISTRATION_CLOSED_MESSAGES: Record<RegistrationClosedReason, string> = {
  NOT_PUBLISHED: 'This event is not published yet.',
  CANCELLED: 'This event has been cancelled.',
  CLOSED: 'Registrations for this event are closed.',
  NOT_STARTED: 'Registrations have not opened yet.',
  ENDED: 'The registration period has ended.',
  SOLD_OUT: 'All seats have been taken. This event is sold out.',
};

/** Seats left in one ticket category, also limited by the event's overall cap. */
export function ticketSeatsRemaining(ticket: TicketAvailabilityInput, eventSeatsRemaining: number): number {
  if (!ticket.isActive) return 0;
  return Math.max(0, Math.min(ticket.capacity - ticket.registeredCount, eventSeatsRemaining));
}

export function getRegistrationState(
  event: RegistrationStateInput,
  tickets: TicketAvailabilityInput[],
  now: Date = new Date(),
): RegistrationState {
  const eventSeats = Math.max(0, event.maxCapacity - event.registeredCount);
  const ticketSeats = tickets.reduce((sum, t) => sum + ticketSeatsRemaining(t, eventSeats), 0);
  const seatsRemaining = Math.min(eventSeats, ticketSeats);

  const closed = (reason: RegistrationClosedReason): RegistrationState => ({ open: false, reason, seatsRemaining });

  if (event.status === 'CANCELLED') return closed('CANCELLED');
  if (event.status !== 'PUBLISHED') return closed('NOT_PUBLISHED');
  if (event.registrationsClosed) return closed('CLOSED');
  if (now < new Date(event.registrationOpensAt)) return closed('NOT_STARTED');
  if (now > new Date(event.registrationClosesAt)) return closed('ENDED');
  if (seatsRemaining <= 0) return closed('SOLD_OUT');
  return { open: true, seatsRemaining };
}
