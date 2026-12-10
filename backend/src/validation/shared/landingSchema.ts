/**
 * SHARED FILE: an identical copy lives in frontend/src/lib/validation/.
 * Source of truth: backend/src/validation/shared/.
 *
 * A landing page has a theme, a hero, and an ordered list of sections.
 * Each section's `content` is JSONB in Postgres; its shape depends on `type` and is
 * validated here with a discriminated union, so bad data never reaches the database.
 */
import { z } from 'zod';
import { FONT_CHOICES, LANDING_TEMPLATES } from './enums';
import { hexColorSchema, optionalUrl } from './patterns';

const text = (max: number) => z.string().trim().max(max);
const requiredText = (label: string, max: number) => z.string().trim().min(1, `${label} is required`).max(max);

export const themeSchema = z.object({
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  backgroundColor: hexColorSchema,
  textColor: hexColorSchema,
  headingFont: z.enum(FONT_CHOICES),
  bodyFont: z.enum(FONT_CHOICES),
  buttonRadius: z.enum(['none', 'md', 'full']),
});
export type Theme = z.infer<typeof themeSchema>;

export const DEFAULT_THEME: Theme = {
  primaryColor: '#4f46e5',
  accentColor: '#f59e0b',
  backgroundColor: '#ffffff',
  textColor: '#0f172a',
  headingFont: 'Poppins',
  bodyFont: 'Inter',
  buttonRadius: 'md',
};

// ---- Section content shapes ----

export const aboutContentSchema = z.object({
  body: text(10000).default(''),
  imageUrl: optionalUrl,
});

export const scheduleContentSchema = z.object({
  items: z
    .array(
      z.object({
        time: requiredText('Time', 60),
        title: requiredText('Session title', 200),
        description: text(1000).optional(),
        speaker: text(120).optional(),
      }),
    )
    .max(100)
    .default([]),
});

export const speakersContentSchema = z.object({
  people: z
    .array(
      z.object({
        name: requiredText('Speaker name', 120),
        role: text(160).optional(),
        bio: text(1000).optional(),
        photoUrl: optionalUrl,
      }),
    )
    .max(60)
    .default([]),
});

export const sponsorsContentSchema = z.object({
  sponsors: z
    .array(
      z.object({
        name: requiredText('Sponsor name', 120),
        tier: text(60).optional(),
        logoUrl: optionalUrl,
        website: optionalUrl,
      }),
    )
    .max(60)
    .default([]),
});

export const venueContentSchema = z.object({
  venueName: text(200).optional(),
  address: text(500).optional(),
  mapUrl: optionalUrl,
  directions: text(2000).optional(),
});

export const faqContentSchema = z.object({
  items: z
    .array(z.object({ question: requiredText('Question', 300), answer: requiredText('Answer', 3000) }))
    .max(50)
    .default([]),
});

export const contactContentSchema = z.object({
  email: z.union([z.literal(''), z.string().trim().email('Enter a valid email')]).optional(),
  phone: text(30).optional(),
  website: optionalUrl,
  note: text(1000).optional(),
});

export const galleryContentSchema = z.object({
  images: z.array(z.string().url()).max(30).default([]),
});

export const customContentSchema = z.object({
  body: text(10000).default(''),
  imageUrl: optionalUrl,
});

const sectionBase = {
  id: z.string().optional(), // existing sections keep their id; new ones have none
  title: requiredText('Section title', 120),
  isVisible: z.boolean().default(true),
};

export const sectionSchema = z.discriminatedUnion('type', [
  z.object({ ...sectionBase, type: z.literal('ABOUT'), content: aboutContentSchema }),
  z.object({ ...sectionBase, type: z.literal('SCHEDULE'), content: scheduleContentSchema }),
  z.object({ ...sectionBase, type: z.literal('SPEAKERS'), content: speakersContentSchema }),
  z.object({ ...sectionBase, type: z.literal('SPONSORS'), content: sponsorsContentSchema }),
  z.object({ ...sectionBase, type: z.literal('VENUE'), content: venueContentSchema }),
  z.object({ ...sectionBase, type: z.literal('FAQ'), content: faqContentSchema }),
  z.object({ ...sectionBase, type: z.literal('CONTACT'), content: contactContentSchema }),
  z.object({ ...sectionBase, type: z.literal('GALLERY'), content: galleryContentSchema }),
  z.object({ ...sectionBase, type: z.literal('CUSTOM'), content: customContentSchema }),
]);
export type LandingSectionInput = z.infer<typeof sectionSchema>;

/** Body of PUT /events/:id/landing. Section order in the array is the display order. */
export const landingPageSchema = z.object({
  template: z.enum(LANDING_TEMPLATES),
  theme: themeSchema,
  heroHeading: requiredText('Page heading', 160),
  heroSubheading: text(300).optional(),
  highlights: z.array(requiredText('Highlight', 120)).max(8),
  sections: z.array(sectionSchema).max(30),
});
export type LandingPageInput = z.infer<typeof landingPageSchema>;
