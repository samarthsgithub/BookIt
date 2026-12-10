import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const TZ = 'Asia/Kolkata';

export const formatDate = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }).format(new Date(value));

export const formatDateTime = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: TZ,
  }).format(new Date(value));

export const formatTime = (value: string | Date) =>
  new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }).format(new Date(value));

export function formatEventWhen(startsAt: string, endsAt: string) {
  const sameDay = formatDate(startsAt) === formatDate(endsAt);
  return sameDay
    ? `${formatDate(startsAt)} · ${formatTime(startsAt)} – ${formatTime(endsAt)}`
    : `${formatDateTime(startsAt)} – ${formatDateTime(endsAt)}`;
}

/** "2027-03-14T04:30:00Z" -> "2027-03-14T10:00" (IST) for <input type="datetime-local">. */
export function toLocalInput(value?: string | Date | null) {
  if (!value) return '';
  const d = new Date(value);
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour') === '24' ? '00' : get('hour')}:${get('minute')}`;
}

/** Inverse of toLocalInput: treats the input value as IST and returns an ISO string. */
export function fromLocalInput(value: string) {
  return value ? new Date(`${value}:00+05:30`).toISOString() : '';
}

export const titleCase = (value: string) =>
  value.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const publicEventUrl = (slug: string) =>
  `${typeof window !== 'undefined' ? window.location.origin : ''}/event/${slug}`;
