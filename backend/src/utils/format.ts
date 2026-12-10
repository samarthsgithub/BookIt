/** Formats an event's date range in its own timezone, e.g. "Sat, 14 Mar 2027, 10:00 AM – 5:00 PM". */
export function formatEventWhen(startsAt: Date, endsAt: Date, timeZone: string): string {
  const date = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone });
  const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone });
  const sameDay = date.format(startsAt) === date.format(endsAt);
  return sameDay
    ? `${date.format(startsAt)}, ${time.format(startsAt)} – ${time.format(endsAt)}`
    : `${date.format(startsAt)}, ${time.format(startsAt)} – ${date.format(endsAt)}, ${time.format(endsAt)}`;
}

export function formatEventWhere(e: { mode: string; venueName: string | null; venueAddress: string | null }): string {
  if (e.mode === 'ONLINE') return 'Online (link shared by the organizer)';
  const venue = [e.venueName, e.venueAddress].filter(Boolean).join(', ');
  return e.mode === 'HYBRID' ? `${venue} + online` : venue;
}
