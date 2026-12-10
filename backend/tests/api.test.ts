import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/config/prisma';
import { app, eventPayload, resetDatabase, signupOrg } from './helpers';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

async function createPublishedEvent(agent: Awaited<ReturnType<typeof signupOrg>>, overrides = {}) {
  const res = await agent.post('/api/v1/events').send(eventPayload(overrides));
  expect(res.status).toBe(201);
  await agent.post(`/api/v1/events/${res.body.event.id}/publish`).expect(200);
  const pub = await request(app).get(`/api/v1/public/events/${res.body.event.slug}`).expect(200);
  return { event: res.body.event, tickets: pub.body.tickets as { id: string }[] };
}

describe('auth', () => {
  it('hashes passwords and sets an httpOnly session cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .field('name', 'Hash Check')
      .field('email', 'hash@example.com')
      .field('phone', '9876543210')
      .field('password', 'Password1');
    expect(res.status).toBe(201);
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    expect(res.body.organization).not.toHaveProperty('passwordHash');
    const org = await prisma.organization.findUnique({ where: { email: 'hash@example.com' } });
    expect(org!.passwordHash).toMatch(/^\$2[aby]\$12\$/);
  });

  it('rejects bad credentials and protected routes without a session', async () => {
    await signupOrg('a@example.com');
    await request(app).post('/api/v1/auth/login').send({ email: 'a@example.com', password: 'wrong' }).expect(401);
    await request(app).get('/api/v1/events').expect(401);
  });
});

describe('tenant isolation', () => {
  it("returns 404 when an organization touches another organization's event", async () => {
    const orgA = await signupOrg('a@example.com');
    const orgB = await signupOrg('b@example.com');
    const { event } = await createPublishedEvent(orgA);

    await orgB.get(`/api/v1/events/${event.id}`).expect(404);
    await orgB.patch(`/api/v1/events/${event.id}`).send({ name: 'Hacked' }).expect(404);
    await orgB.get(`/api/v1/events/${event.id}/registrations`).expect(404);
    await orgB.get(`/api/v1/events/${event.id}/registrations/export.csv`).expect(404);
    await orgB.delete(`/api/v1/events/${event.id}`).expect(404);
    expect((await orgB.get('/api/v1/events')).body.events).toHaveLength(0);
    expect((await prisma.event.findUnique({ where: { id: event.id } }))!.name).toBe('Test Event');
  });
});

describe('public registration', () => {
  it('validates answers on the server against the dynamic form', async () => {
    const org = await signupOrg('a@example.com');
    const { event, tickets } = await createPublishedEvent(org);
    const res = await request(app)
      .post(`/api/v1/public/events/${event.slug}/register`)
      .send({ ticketCategoryId: tickets[0].id, answers: { full_name: '', email: 'not-an-email' } });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details.fields)).toEqual(expect.arrayContaining(['full_name', 'email']));
  });

  it('never oversells seats under concurrent registrations', async () => {
    const org = await signupOrg('a@example.com');
    const { event, tickets } = await createPublishedEvent(org, { maxCapacity: 50, tickets: [{ name: 'General', capacity: 5 }] });

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        request(app)
          .post(`/api/v1/public/events/${event.slug}/register`)
          .send({ ticketCategoryId: tickets[0].id, answers: { full_name: `Person ${i}`, email: `p${i}@example.com` } }),
      ),
    );

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(15);
    expect(await prisma.registration.count({ where: { eventId: event.id } })).toBe(5);
    const ticket = await prisma.ticketCategory.findUnique({ where: { id: tickets[0].id } });
    expect(ticket!.registeredCount).toBe(5);
  });

  it('rejects duplicate emails and hides unpublished events', async () => {
    const org = await signupOrg('a@example.com');
    const { event, tickets } = await createPublishedEvent(org);
    const body = { ticketCategoryId: tickets[0].id, answers: { full_name: 'Asha', email: 'asha@example.com' } };
    await request(app).post(`/api/v1/public/events/${event.slug}/register`).send(body).expect(201);
    await request(app).post(`/api/v1/public/events/${event.slug}/register`).send(body).expect(409);

    await org.post(`/api/v1/events/${event.id}/unpublish`).expect(200);
    await request(app).get(`/api/v1/public/events/${event.slug}`).expect(404);
  });
});
