import { describe, expect, it } from 'vitest';
import { buildFormSchema, getRegistrationState, type FormFieldDefinition } from '../src/validation/shared';

const fields: FormFieldDefinition[] = [
  { key: 'full_name', label: 'Full name', type: 'SHORT_TEXT', required: true, options: [], validation: { minLength: 2 } },
  { key: 'email', label: 'Email', type: 'EMAIL', required: true, options: [] },
  { key: 'phone', label: 'Phone', type: 'PHONE', required: false, options: [] },
  { key: 'age', label: 'Age', type: 'NUMBER', required: false, options: [], validation: { min: 16, max: 60 } },
  { key: 'year', label: 'Year', type: 'DROPDOWN', required: true, options: ['1st', '2nd'] },
  { key: 'tracks', label: 'Tracks', type: 'CHECKBOX', required: false, options: ['AI', 'Web'] },
  { key: 'dob', label: 'DOB', type: 'DATE', required: false, options: [] },
];
const schema = buildFormSchema(fields);

describe('buildFormSchema', () => {
  it('accepts valid answers and normalizes them', () => {
    const result = schema.parse({ full_name: ' Asha ', email: 'ASHA@X.COM', phone: '+91 98765-43210', age: '22', year: '2nd', tracks: ['AI'] });
    expect(result).toMatchObject({ full_name: 'Asha', email: 'asha@x.com', phone: '+919876543210', age: 22, year: '2nd', tracks: ['AI'] });
  });

  it('reports required, format, range and option errors', () => {
    const result = schema.safeParse({ full_name: '', email: 'nope', phone: '123', age: '10', year: '9th', tracks: ['Hacking'], dob: 'yesterday' });
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['full_name', 'email', 'phone', 'age', 'year', 'tracks', 'dob']));
  });

  it('treats empty optional answers as missing', () => {
    expect(schema.safeParse({ full_name: 'Bo Li', email: 'b@x.com', year: '1st', phone: '', age: '', tracks: [] }).success).toBe(true);
  });

  it('drops keys that are not part of the form', () => {
    const result = schema.parse({ full_name: 'Bo Li', email: 'b@x.com', year: '1st', isAdmin: true });
    expect(result).not.toHaveProperty('isAdmin');
  });
});

describe('getRegistrationState', () => {
  const base = {
    status: 'PUBLISHED' as const,
    registrationsClosed: false,
    registrationOpensAt: new Date(Date.now() - 1000),
    registrationClosesAt: new Date(Date.now() + 100000),
    maxCapacity: 10,
    registeredCount: 0,
  };
  const ticket = { capacity: 5, registeredCount: 0, isActive: true };

  it('is open with seats left', () => {
    expect(getRegistrationState(base, [ticket])).toEqual({ open: true, seatsRemaining: 5 });
  });
  it('closes when seats run out, the window ends, or the organizer closes it', () => {
    expect(getRegistrationState(base, [{ ...ticket, registeredCount: 5 }])).toMatchObject({ open: false, reason: 'SOLD_OUT' });
    expect(getRegistrationState({ ...base, registrationClosesAt: new Date(Date.now() - 1) }, [ticket])).toMatchObject({ reason: 'ENDED' });
    expect(getRegistrationState({ ...base, registrationsClosed: true }, [ticket])).toMatchObject({ reason: 'CLOSED' });
    expect(getRegistrationState({ ...base, status: 'DRAFT' }, [ticket])).toMatchObject({ reason: 'NOT_PUBLISHED' });
  });
  it('limits ticket seats by the event-wide cap', () => {
    expect(getRegistrationState({ ...base, maxCapacity: 3 }, [ticket, ticket])).toEqual({ open: true, seatsRemaining: 3 });
  });
});
