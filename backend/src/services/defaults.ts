import { FieldType, Prisma, SectionType } from '@prisma/client';
import { DEFAULT_THEME } from '../validation/shared';

/** Fields that every registration form has. They are needed for search, email and de-duplication. */
export const SYSTEM_FIELDS: {
  key: string;
  label: string;
  type: FieldType;
  placeholder: string;
}[] = [
  { key: 'full_name', label: 'Full name', type: 'SHORT_TEXT', placeholder: 'Your full name' },
  { key: 'email', label: 'Email address', type: 'EMAIL', placeholder: 'you@example.com' },
];
export const SYSTEM_FIELD_KEYS = SYSTEM_FIELDS.map((f) => f.key);
export const PHONE_FIELD_KEY = 'phone';

export function defaultFormFields(eventId: string): Prisma.FormFieldCreateManyInput[] {
  return [
    ...SYSTEM_FIELDS.map((f, i) => ({ ...f, eventId, required: true, isSystem: true, position: i })),
    {
      eventId,
      key: PHONE_FIELD_KEY,
      label: 'Phone number',
      type: 'PHONE' as FieldType,
      placeholder: '+91 98765 43210',
      required: false,
      isSystem: false,
      position: SYSTEM_FIELDS.length,
    },
  ];
}

interface EventSeed {
  name: string;
  description: string;
  venueName?: string | null;
  venueAddress?: string | null;
  contactEmail: string;
  contactPhone?: string | null;
}

/** A new event starts with a sensible page so the organizer edits instead of starting from nothing. */
export function defaultLandingPage(event: EventSeed) {
  const sections: { type: SectionType; title: string; content: Prisma.InputJsonValue }[] = [
    { type: 'ABOUT', title: 'About the event', content: { body: event.description } },
    {
      type: 'SCHEDULE',
      title: 'Event schedule',
      content: { items: [{ time: '10:00 AM', title: 'Opening keynote', description: 'Welcome and introductions' }] },
    },
    { type: 'SPEAKERS', title: 'Speakers & guests', content: { people: [] } },
    {
      type: 'VENUE',
      title: 'Venue details',
      content: { venueName: event.venueName ?? '', address: event.venueAddress ?? '' },
    },
    {
      type: 'FAQ',
      title: 'Frequently asked questions',
      content: { items: [{ question: 'Is registration free?', answer: 'Yes, registration is completely free.' }] },
    },
    {
      type: 'CONTACT',
      title: 'Contact us',
      content: { email: event.contactEmail, phone: event.contactPhone ?? '' },
    },
  ];
  return {
    template: 'CLASSIC' as const,
    theme: DEFAULT_THEME as unknown as Prisma.InputJsonValue,
    heroHeading: event.name,
    heroSubheading: 'Join us for an unforgettable experience',
    highlights: [] as string[],
    sections: sections.map((s, position) => ({ ...s, position, isVisible: true })),
  };
}
