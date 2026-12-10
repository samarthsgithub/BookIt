import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

export const app = createApp();

export async function resetDatabase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Registration", "TicketCategory", "FormField", "LandingSection", "LandingPage", "Event", "Organization", "Admin" CASCADE',
  );
}

/** Signs up an organization and returns an agent that keeps its session cookie. */
export async function signupOrg(email: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/signup')
    .field('name', `Org ${email}`)
    .field('email', email)
    .field('phone', '9876543210')
    .field('password', 'Password1');
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  return agent;
}

const days = (n: number) => new Date(Date.now() + n * 86400000).toISOString();

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Test Event',
    description: 'An event used in automated tests.',
    category: 'MEETUP',
    startsAt: days(10),
    endsAt: days(11),
    mode: 'OFFLINE',
    venueName: 'Hall A',
    organizerName: 'Tester',
    contactEmail: 'tester@example.com',
    maxCapacity: 100,
    registrationOpensAt: days(-1),
    registrationClosesAt: days(9),
    tickets: [{ name: 'General', capacity: 100 }],
    ...overrides,
  };
}
