/**
 * SHARED FILE: an identical copy lives in frontend/src/lib/validation/.
 * Source of truth: backend/src/validation/shared/. Edit here, then run `npm run sync:shared` in /frontend.
 */
export const EVENT_CATEGORIES = [
  'CONFERENCE',
  'WORKSHOP',
  'MEETUP',
  'HACKATHON',
  'CULTURAL',
  'SPORTS',
  'WEBINAR',
  'OTHER',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_MODES = ['ONLINE', 'OFFLINE', 'HYBRID'] as const;
export type EventMode = (typeof EVENT_MODES)[number];

export const EVENT_STATUSES = ['DRAFT', 'PUBLISHED', 'CANCELLED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const FIELD_TYPES = [
  'SHORT_TEXT',
  'LONG_TEXT',
  'EMAIL',
  'PHONE',
  'NUMBER',
  'DROPDOWN',
  'RADIO',
  'CHECKBOX',
  'DATE',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/** Field types whose answers must be one (or more) of the organizer-defined options. */
export const OPTION_FIELD_TYPES: readonly FieldType[] = ['DROPDOWN', 'RADIO', 'CHECKBOX'];

export const SECTION_TYPES = [
  'ABOUT',
  'SCHEDULE',
  'SPEAKERS',
  'SPONSORS',
  'VENUE',
  'FAQ',
  'CONTACT',
  'GALLERY',
  'CUSTOM',
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const LANDING_TEMPLATES = ['CLASSIC', 'MODERN'] as const;
export type LandingTemplate = (typeof LANDING_TEMPLATES)[number];

export const FONT_CHOICES = [
  'Inter',
  'Poppins',
  'Montserrat',
  'Space Grotesk',
  'Playfair Display',
  'Lora',
] as const;
export type FontChoice = (typeof FONT_CHOICES)[number];
