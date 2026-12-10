import { Prisma } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { registrationConfirmationEmail } from '../emails/registrationConfirmation';
import { AppError } from '../utils/AppError';
import { formatEventWhen, formatEventWhere } from '../utils/format';
import { generateRegistrationCode } from '../utils/slug';
import { ListRegistrationsQuery } from '../validation/event.schema';
import { RegisterInput } from '../validation/registration.schema';
import {
  FormFieldDefinition,
  REGISTRATION_CLOSED_MESSAGES,
  buildFormSchema,
  getRegistrationState,
} from '../validation/shared';
import { PHONE_FIELD_KEY } from './defaults';
import { sendMail } from './mail.service';
import { findVisibleEventBySlug } from './public.service';
import { generateTicketPdf } from './ticketPdf.service';

export interface AnswerSnapshot {
  fieldId: string;
  key: string;
  label: string;
  type: string;
  value: string | number | string[] | null;
}

/**
 * Public registration. Steps:
 * 1. Event must be visible and open (same rules the page used to show the form).
 * 2. Answers are validated against this event's form with the shared zod builder.
 * 3. Seats are claimed inside a transaction with conditional increments, so two people can
 *    never take the last seat: the second UPDATE matches 0 rows and the transaction rolls back.
 * 4. The confirmation email is sent after commit and never blocks or fails the registration.
 */
export async function register(slug: string, input: RegisterInput) {
  const event = await findVisibleEventBySlug(slug);
  const [fields, tickets] = await Promise.all([
    prisma.formField.findMany({ where: { eventId: event.id }, orderBy: { position: 'asc' } }),
    prisma.ticketCategory.findMany({ where: { eventId: event.id } }),
  ]);

  const state = getRegistrationState(event, tickets);
  if (!state.open) throw AppError.conflict(REGISTRATION_CLOSED_MESSAGES[state.reason], `REGISTRATION_${state.reason}`);

  const ticket = tickets.find((t) => t.id === input.ticketCategoryId && t.isActive);
  if (!ticket) throw AppError.badRequest('Choose a valid ticket category');

  const answers = buildFormSchema(fields as FormFieldDefinition[]).parse(input.answers);
  const attendeeName = String(answers.full_name);
  const attendeeEmail = String(answers.email);
  const attendeePhone = answers[PHONE_FIELD_KEY] ? String(answers[PHONE_FIELD_KEY]) : null;

  const snapshot: AnswerSnapshot[] = fields.map((f) => ({
    fieldId: f.id,
    key: f.key,
    label: f.label,
    type: f.type,
    value: (answers[f.key] as AnswerSnapshot['value']) ?? null,
  }));

  const duplicate = await prisma.registration.findUnique({
    where: { eventId_attendeeEmail: { eventId: event.id, attendeeEmail } },
    select: { id: true },
  });
  if (duplicate) throw AppError.conflict('This email is already registered for this event', 'ALREADY_REGISTERED');

  const registration = await prisma.$transaction(async (tx) => {
    const ticketClaim = await tx.ticketCategory.updateMany({
      where: { id: ticket.id, isActive: true, registeredCount: { lt: tx.ticketCategory.fields.capacity } },
      data: { registeredCount: { increment: 1 } },
    });
    if (ticketClaim.count === 0) throw AppError.conflict(`"${ticket.name}" is sold out. Please choose another ticket.`, 'TICKET_SOLD_OUT');

    const eventClaim = await tx.event.updateMany({
      where: { id: event.id, registeredCount: { lt: tx.event.fields.maxCapacity } },
      data: { registeredCount: { increment: 1 } },
    });
    if (eventClaim.count === 0) throw AppError.conflict(REGISTRATION_CLOSED_MESSAGES.SOLD_OUT, 'REGISTRATION_SOLD_OUT');

    return tx.registration.create({
      data: {
        code: generateRegistrationCode(),
        eventId: event.id,
        ticketCategoryId: ticket.id,
        attendeeName,
        attendeeEmail,
        attendeePhone,
        answers: snapshot as unknown as Prisma.InputJsonValue,
      },
    });
  });

  void sendConfirmationEmail(registration.code).catch((err) =>
    console.error(`[mail] confirmation for ${registration.code} failed:`, err?.message ?? err),
  );

  return { code: registration.code };
}

/** Public lookup by registration code (the code is random and unguessable, like a booking reference). */
export async function getRegistrationByCode(code: string) {
  const registration = await prisma.registration.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      ticketCategory: { select: { name: true } },
      event: {
        select: {
          id: true, slug: true, name: true, startsAt: true, endsAt: true, timezone: true, mode: true,
          venueName: true, venueAddress: true, onlineUrl: true, organizerName: true, contactEmail: true,
          bannerUrl: true, logoUrl: true, status: true,
        },
      },
    },
  });
  if (!registration) throw AppError.notFound('Registration not found');
  return {
    code: registration.code,
    attendeeName: registration.attendeeName,
    attendeeEmail: registration.attendeeEmail,
    ticketName: registration.ticketCategory.name,
    status: registration.status,
    createdAt: registration.createdAt,
    event: registration.event,
    confirmationUrl: confirmationUrl(registration.event.slug, registration.code),
  };
}

const confirmationUrl = (slug: string, code: string) => `${env.FRONTEND_URL}/event/${slug}/registered/${code}`;

export async function getTicketPdf(code: string) {
  const r = await getRegistrationByCode(code);
  return generateTicketPdf({
    code: r.code,
    attendeeName: r.attendeeName,
    attendeeEmail: r.attendeeEmail,
    eventName: r.event.name,
    ticketName: r.ticketName,
    whenText: formatEventWhen(r.event.startsAt, r.event.endsAt, r.event.timezone),
    whereText: formatEventWhere(r.event),
    organizerName: r.event.organizerName,
    verifyUrl: r.confirmationUrl,
  });
}

async function sendConfirmationEmail(code: string) {
  const r = await getRegistrationByCode(code);
  const whenText = formatEventWhen(r.event.startsAt, r.event.endsAt, r.event.timezone);
  const whereText = formatEventWhere(r.event) + (r.event.onlineUrl ? ` (join: ${r.event.onlineUrl})` : '');
  const pdf = await getTicketPdf(code);
  const email = registrationConfirmationEmail({
    attendeeName: r.attendeeName,
    eventName: r.event.name,
    code: r.code,
    ticketName: r.ticketName,
    whenText,
    whereText,
    confirmationUrl: r.confirmationUrl,
    organizerName: r.event.organizerName,
  });
  await sendMail({
    to: r.attendeeEmail,
    ...email,
    attachments: [{ filename: `ticket-${r.code}.pdf`, content: pdf, contentType: 'application/pdf' }],
  });
}

// ---------- Organizer side: participant management ----------

function registrationFilter(eventId: string, q: Omit<ListRegistrationsQuery, 'page' | 'pageSize'>): Prisma.RegistrationWhereInput {
  const where: Prisma.RegistrationWhereInput = { eventId };
  if (q.ticketCategoryId) where.ticketCategoryId = q.ticketCategoryId;
  if (q.from || q.to) {
    // `to` is a date; include the whole day.
    const to = q.to ? new Date(q.to.getTime() + 24 * 60 * 60 * 1000 - 1) : undefined;
    where.createdAt = { ...(q.from ? { gte: q.from } : {}), ...(to ? { lte: to } : {}) };
  }
  if (q.search) {
    const contains = { contains: q.search, mode: 'insensitive' as const };
    where.OR = [
      { attendeeName: contains },
      { attendeeEmail: contains },
      { attendeePhone: { contains: q.search.replace(/[\s()-]/g, '') } },
      { code: contains },
    ];
  }
  return where;
}

export async function listRegistrations(eventId: string, q: ListRegistrationsQuery) {
  const where = registrationFilter(eventId, q);
  const [items, total] = await Promise.all([
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      select: {
        id: true, code: true, attendeeName: true, attendeeEmail: true, attendeePhone: true,
        status: true, createdAt: true, ticketCategory: { select: { id: true, name: true } },
      },
    }),
    prisma.registration.count({ where }),
  ]);
  return { items, total, page: q.page, pageSize: q.pageSize, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) };
}

export async function getRegistrationDetail(eventId: string, registrationId: string) {
  // Scoped by eventId (which is already verified to belong to the organization).
  const registration = await prisma.registration.findFirst({
    where: { id: registrationId, eventId },
    include: { ticketCategory: { select: { id: true, name: true } } },
  });
  if (!registration) throw AppError.notFound('Participant not found');
  return registration;
}

const csvCell = (value: unknown): string => {
  let text = Array.isArray(value) ? value.join('; ') : value === null || value === undefined ? '' : String(value);
  // Prevent CSV/formula injection when the file is opened in Excel or Sheets.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** CSV with fixed columns plus one column per form field (current fields first, then any removed ones). */
export async function exportRegistrationsCsv(eventId: string, q: Omit<ListRegistrationsQuery, 'page' | 'pageSize'>) {
  const [fields, registrations] = await Promise.all([
    prisma.formField.findMany({ where: { eventId }, orderBy: { position: 'asc' } }),
    prisma.registration.findMany({
      where: registrationFilter(eventId, q),
      orderBy: { createdAt: 'asc' },
      include: { ticketCategory: { select: { name: true } } },
    }),
  ]);

  const columns = new Map<string, string>(); // key -> label
  for (const f of fields) if (!['full_name', 'email'].includes(f.key)) columns.set(f.key, f.label);
  for (const r of registrations) {
    for (const a of r.answers as unknown as AnswerSnapshot[]) {
      if (!columns.has(a.key) && !['full_name', 'email'].includes(a.key)) columns.set(a.key, a.label);
    }
  }

  const header = ['Registration ID', 'Name', 'Email', 'Ticket', 'Status', 'Registered at', ...columns.values()];
  const lines = [header.map(csvCell).join(',')];
  for (const r of registrations) {
    const byKey = new Map((r.answers as unknown as AnswerSnapshot[]).map((a) => [a.key, a.value]));
    lines.push(
      [
        r.code,
        r.attendeeName,
        r.attendeeEmail,
        r.ticketCategory.name,
        r.status,
        r.createdAt.toISOString(),
        ...[...columns.keys()].map((key) => byKey.get(key)),
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return '﻿' + lines.join('\r\n'); // BOM so Excel opens UTF-8 correctly
}

// ---------- Per-event statistics ----------

export async function getEventStats(eventId: string) {
  const [event, tickets, daily] = await Promise.all([
    prisma.event.findUniqueOrThrow({ where: { id: eventId }, select: { maxCapacity: true, registeredCount: true } }),
    prisma.ticketCategory.findMany({ where: { eventId }, orderBy: { position: 'asc' } }),
    // createdAt is stored in UTC; convert to the event's local day before grouping.
    prisma.$queryRaw<{ day: string; count: bigint }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day,
             COUNT(*)::bigint AS count
      FROM "Registration"
      WHERE "eventId" = ${eventId}
      GROUP BY day
      ORDER BY day ASC`,
  ]);

  return {
    totalRegistrations: event.registeredCount,
    maxCapacity: event.maxCapacity,
    seatsRemaining: Math.max(0, event.maxCapacity - event.registeredCount),
    byTicket: tickets.map((t) => ({
      id: t.id,
      name: t.name,
      capacity: t.capacity,
      registered: t.registeredCount,
      remaining: Math.max(0, t.capacity - t.registeredCount),
      isActive: t.isActive,
    })),
    overTime: daily.map((d) => ({ date: d.day, count: Number(d.count) })),
  };
}
