/**
 * Demo data: one admin, one demo organization with a fully built, published event
 * (landing page, custom form, three ticket categories and sample registrations),
 * plus a second organization used to show tenant isolation.
 *
 * Safe to re-run: the demo organizations are deleted and recreated each time, matched
 * strictly by email, so no other organization's data is ever touched.
 *
 * Used by two entry points:
 *  - `prisma/seed.ts` (CLI: `npm run seed`), for local/Docker setups.
 *  - `POST /api/v1/ops/seed` (src/routes/seed.routes.ts), for hosts with no shell access
 *    (e.g. Render's free tier), gated behind the SEED_TOKEN environment variable.
 */
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { generateRegistrationCode } from '../utils/slug';
import { DEFAULT_THEME } from '../validation/shared';
import { createEvent } from './event.service';
import { saveFormFields } from './form.service';
import { saveLandingPage } from './landing.service';

const DEMO_ORG = { email: 'demo@techfest.dev', password: 'Demo@1234' };
const OTHER_ORG = { email: 'other@club.dev', password: 'Other@1234' };
const ADMIN = {
  email: process.env.SEED_ADMIN_EMAIL ?? 'admin@eventhub.dev',
  password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@1234',
};

const days = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
/** A date n days from today at the given IST time. */
const istAt = (n: number, hhmm: string) => new Date(`${days(n).toISOString().slice(0, 10)}T${hhmm}:00+05:30`);

const FIRST = ['Aarav', 'Diya', 'Kabir', 'Ananya', 'Rohan', 'Ishita', 'Vihaan', 'Meera', 'Arjun', 'Saanvi', 'Aditya', 'Kavya', 'Reyansh', 'Tara', 'Krish', 'Nisha', 'Dev', 'Pooja', 'Yash', 'Riya', 'Aryan', 'Sneha'];
const LAST = ['Sharma', 'Patel', 'Iyer', 'Reddy', 'Gupta', 'Nair', 'Singh', 'Khan', 'Das', 'Menon', 'Joshi'];
const COLLEGES = ['IIT Delhi', 'NIT Trichy', 'BITS Pilani', 'DTU', 'VIT Vellore', 'IIIT Hyderabad'];
const YEARS = ['1st year', '2nd year', '3rd year', '4th year'];
const TRACKS = ['AI / ML', 'Web3', 'Robotics', 'Open Innovation'];

export async function runSeed(): Promise<{ summary: string[] }> {
  // ---- Admin ----
  await prisma.admin.upsert({
    where: { email: ADMIN.email },
    update: { passwordHash: await bcrypt.hash(ADMIN.password, 12) },
    create: { email: ADMIN.email, name: 'Platform Admin', passwordHash: await bcrypt.hash(ADMIN.password, 12) },
  });

  // ---- Fresh demo organizations (cascade removes their events & registrations) ----
  await prisma.organization.deleteMany({ where: { email: { in: [DEMO_ORG.email, OTHER_ORG.email] } } });

  const org = await prisma.organization.create({
    data: {
      name: 'TechFest Society',
      email: DEMO_ORG.email,
      phone: '+919876543210',
      description: 'A student-run society organizing technology festivals and hackathons.',
      logoUrl: 'https://api.dicebear.com/9.x/shapes/png?seed=techfest&size=128',
      passwordHash: await bcrypt.hash(DEMO_ORG.password, 12),
    },
  });

  const other = await prisma.organization.create({
    data: { name: 'Photography Club', email: OTHER_ORG.email, phone: '+919123456780', passwordHash: await bcrypt.hash(OTHER_ORG.password, 12) },
  });

  // ---- Flagship event ----
  const event = await createEvent(org.id, {
    name: 'TechFest 2027',
    slug: 'techfest-2027',
    description:
      'TechFest 2027 is a two-day celebration of technology: a 24-hour hackathon, hands-on workshops, keynote talks from industry leaders and a startup expo.\n\nWhether you are a first-year student or a seasoned builder, there is something for you.',
    category: 'HACKATHON',
    startsAt: istAt(30, '09:00'),
    endsAt: istAt(31, '18:00'),
    mode: 'HYBRID',
    venueName: 'Main Auditorium, IIT Delhi',
    venueAddress: 'Hauz Khas, New Delhi 110016',
    onlineUrl: 'https://meet.google.com/abc-defg-hij',
    organizerName: 'TechFest Society',
    contactEmail: 'hello@techfest.dev',
    contactPhone: '+919876543210',
    bannerUrl: 'https://picsum.photos/seed/techfest-banner/1600/600',
    logoUrl: 'https://api.dicebear.com/9.x/shapes/png?seed=techfest&size=128',
    galleryUrls: [1, 2, 3, 4, 5, 6].map((i) => `https://picsum.photos/seed/techfest-${i}/800/600`),
    maxCapacity: 300,
    registrationOpensAt: days(-12),
    registrationClosesAt: istAt(29, '23:00'),
    tickets: [
      { name: 'General', description: 'Access to talks, expo and workshops', capacity: 150, isActive: true },
      { name: 'Student Pass', description: 'For students with a valid college ID', capacity: 120, isActive: true },
      { name: 'VIP', description: 'Front-row seating and speaker meet & greet', capacity: 30, isActive: true },
    ],
  });

  await saveLandingPage(event.id, {
    template: 'CLASSIC',
    theme: { ...DEFAULT_THEME, primaryColor: '#4f46e5', accentColor: '#facc15' },
    heroHeading: 'TechFest 2027',
    heroSubheading: "Build, learn and connect at India's biggest student tech festival",
    highlights: ['24-hour hackathon', '₹5 lakh in prizes', '20+ hands-on workshops', 'Free for everyone'],
    sections: [
      { type: 'ABOUT', title: 'About the event', isVisible: true, content: { body: event.description, imageUrl: 'https://picsum.photos/seed/techfest-about/900/600' } },
      {
        type: 'SCHEDULE',
        title: 'Event schedule',
        isVisible: true,
        content: {
          items: [
            { time: 'Day 1 · 9:00 AM', title: 'Registration & breakfast' },
            { time: 'Day 1 · 10:00 AM', title: 'Opening keynote: The next decade of AI', speaker: 'Dr. Meera Iyer' },
            { time: 'Day 1 · 12:00 PM', title: 'Hackathon kickoff', description: 'Teams form and problem statements are revealed.' },
            { time: 'Day 1 · 3:00 PM', title: 'Workshops: Rust, LLM apps, PCB design' },
            { time: 'Day 2 · 12:00 PM', title: 'Hackathon demos' },
            { time: 'Day 2 · 5:00 PM', title: 'Awards & closing ceremony' },
          ],
        },
      },
      {
        type: 'SPEAKERS',
        title: 'Speakers & guests',
        isVisible: true,
        content: {
          people: [
            { name: 'Dr. Meera Iyer', role: 'Head of AI Research, Nimbus Labs', photoUrl: 'https://i.pravatar.cc/300?img=47' },
            { name: 'Rahul Verma', role: 'Founder, StackShip', photoUrl: 'https://i.pravatar.cc/300?img=12' },
            { name: 'Ananya Rao', role: 'Staff Engineer, CloudNine', photoUrl: 'https://i.pravatar.cc/300?img=32' },
            { name: 'Vikram Shah', role: 'Partner, Seedstage Ventures', photoUrl: 'https://i.pravatar.cc/300?img=59' },
          ],
        },
      },
      {
        type: 'SPONSORS',
        title: 'Our sponsors',
        isVisible: true,
        content: {
          sponsors: [
            { name: 'Nimbus Labs', tier: 'Title sponsor' },
            { name: 'StackShip', tier: 'Gold' },
            { name: 'CloudNine', tier: 'Gold' },
            { name: 'ByteBazaar', tier: 'Silver' },
          ],
        },
      },
      { type: 'GALLERY', title: 'Last year in pictures', isVisible: true, content: { images: [] } },
      {
        type: 'VENUE',
        title: 'Venue details',
        isVisible: true,
        content: { directions: 'Nearest metro: Hauz Khas (Yellow line). Parking is available at Gate 2.' },
      },
      {
        type: 'FAQ',
        title: 'Frequently asked questions',
        isVisible: true,
        content: {
          items: [
            { question: 'Is registration free?', answer: 'Yes. All passes are completely free.' },
            { question: 'Can I attend online?', answer: 'Yes. Talks are streamed live; the link is in your confirmation email.' },
            { question: 'Do I need a team for the hackathon?', answer: 'No. You can join solo or form a team of up to 4 at the venue.' },
          ],
        },
      },
      { type: 'CONTACT', title: 'Contact us', isVisible: true, content: { website: 'https://example.com', note: 'Questions? We usually reply within a day.' } },
    ],
  });

  const currentFields = await prisma.formField.findMany({ where: { eventId: event.id }, orderBy: { position: 'asc' } });
  const fields = await saveFormFields(event.id, [
    ...currentFields.map((f) => ({
      id: f.id,
      label: f.label,
      type: f.type,
      required: f.key === 'phone' ? true : f.required,
      placeholder: f.placeholder ?? undefined,
      options: f.options,
    })),
    { label: 'College / University', type: 'SHORT_TEXT', required: true, options: [], validation: { minLength: 2, maxLength: 120 } },
    { label: 'Year of study', type: 'DROPDOWN', required: true, options: YEARS },
    { label: 'Hackathon tracks you are interested in', type: 'CHECKBOX', required: false, options: TRACKS },
    { label: 'Gender', type: 'RADIO', required: false, options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'] },
    { label: 'Age', type: 'NUMBER', required: false, options: [], validation: { min: 16, max: 60 } },
  ]);

  await prisma.event.update({ where: { id: event.id }, data: { status: 'PUBLISHED' } });

  // ---- Sample registrations spread over the last 10 days ----
  const tickets = await prisma.ticketCategory.findMany({ where: { eventId: event.id }, orderBy: { position: 'asc' } });
  const counts = new Map<string, number>();
  const rows: Prisma.RegistrationCreateManyInput[] = [];
  for (let i = 0; i < 42; i++) {
    const name = `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`;
    const email = `${name.toLowerCase().replace(' ', '.')}${i}@example.com`;
    const phone = `+9198${String(10000000 + i * 7919).slice(0, 8)}`;
    const ticket = tickets[i % 7 === 0 ? 2 : i % 2];
    counts.set(ticket.id, (counts.get(ticket.id) ?? 0) + 1);
    const values: Record<string, unknown> = {
      full_name: name,
      email,
      phone,
      college_university: COLLEGES[i % COLLEGES.length],
      year_of_study: YEARS[i % YEARS.length],
      hackathon_tracks_you_are_interested_in: [TRACKS[i % TRACKS.length], TRACKS[(i + 1) % TRACKS.length]],
      gender: ['Female', 'Male'][i % 2],
      age: 18 + (i % 6),
    };
    rows.push({
      code: generateRegistrationCode(),
      eventId: event.id,
      ticketCategoryId: ticket.id,
      attendeeName: name,
      attendeeEmail: email,
      attendeePhone: phone,
      answers: fields.map((f) => ({ fieldId: f.id, key: f.key, label: f.label, type: f.type, value: values[f.key] ?? null })),
      createdAt: new Date(days(-10).getTime() + Math.floor((i / 42) * 10 * 24 * 3600 * 1000) + (i % 5) * 3600 * 1000),
    });
  }
  await prisma.registration.createMany({ data: rows });
  for (const [ticketId, count] of counts) {
    await prisma.ticketCategory.update({ where: { id: ticketId }, data: { registeredCount: count } });
  }
  await prisma.event.update({ where: { id: event.id }, data: { registeredCount: rows.length } });

  // ---- A draft and a past event for the dashboard ----
  await createEvent(org.id, {
    name: 'AI Workshop Series',
    description: 'A three-part hands-on workshop on building applications with large language models.',
    category: 'WORKSHOP',
    startsAt: istAt(45, '14:00'),
    endsAt: istAt(45, '17:00'),
    mode: 'ONLINE',
    onlineUrl: 'https://zoom.us/j/123456789',
    organizerName: 'TechFest Society',
    contactEmail: 'hello@techfest.dev',
    maxCapacity: 80,
    registrationOpensAt: days(0),
    registrationClosesAt: istAt(44, '23:00'),
    tickets: [{ name: 'General', capacity: 80, isActive: true }],
  });

  const past = await createEvent(org.id, {
    name: 'Hack Night 2026',
    description: 'An overnight hackathon for beginners with mentors and pizza.',
    category: 'HACKATHON',
    startsAt: istAt(-20, '20:00'),
    endsAt: istAt(-19, '08:00'),
    mode: 'OFFLINE',
    venueName: 'Innovation Lab, IIT Delhi',
    organizerName: 'TechFest Society',
    contactEmail: 'hello@techfest.dev',
    maxCapacity: 60,
    registrationOpensAt: days(-40),
    registrationClosesAt: istAt(-21, '23:00'),
    tickets: [{ name: 'General', capacity: 60, isActive: true }],
  });
  await prisma.event.update({ where: { id: past.id }, data: { status: 'PUBLISHED' } });

  // ---- Another organization's event (to demo isolation) ----
  await createEvent(other.id, {
    name: 'Monsoon Photo Walk',
    description: 'A guided photo walk through Old Delhi during the monsoon.',
    category: 'MEETUP',
    startsAt: istAt(20, '07:00'),
    endsAt: istAt(20, '11:00'),
    mode: 'OFFLINE',
    venueName: 'Jama Masjid Gate 1',
    organizerName: 'Photography Club',
    contactEmail: OTHER_ORG.email,
    maxCapacity: 25,
    registrationOpensAt: days(-1),
    registrationClosesAt: istAt(19, '23:00'),
    tickets: [{ name: 'Walker', capacity: 25, isActive: true }],
  });

  return {
    summary: [
      `Organization: ${DEMO_ORG.email} / ${DEMO_ORG.password}`,
      `Second org:   ${OTHER_ORG.email} / ${OTHER_ORG.password}`,
      `Admin:        ${ADMIN.email} / ${ADMIN.password}`,
      'Public page:  /event/techfest-2027',
    ],
  };
}
