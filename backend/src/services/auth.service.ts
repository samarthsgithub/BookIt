import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { LoginInput, SignupInput } from '../validation/auth.schema';

const BCRYPT_ROUNDS = 12;

/** Fields that are safe to send to the browser (never the password hash). */
export const publicOrgSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  logoUrl: true,
  description: true,
  createdAt: true,
} as const;

export async function signup(input: SignupInput, logoUrl?: string) {
  const existing = await prisma.organization.findUnique({ where: { email: input.email } });
  if (existing) throw AppError.conflict('An organization with this email already exists', 'EMAIL_TAKEN');

  const org = await prisma.organization.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      description: input.description,
      logoUrl,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    },
    select: publicOrgSelect,
  });
  return { org, token: signToken({ sub: org.id, role: 'org' }) };
}

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', BCRYPT_ROUNDS);

export async function login(input: LoginInput) {
  const org = await prisma.organization.findUnique({ where: { email: input.email } });
  const valid = await bcrypt.compare(input.password, org?.passwordHash ?? DUMMY_HASH);
  if (!org || !valid) throw AppError.unauthorized('Invalid email or password');
  if (!org.isActive) throw AppError.forbidden('This organization has been deactivated. Contact the platform admin.');
  return { token: signToken({ sub: org.id, role: 'org' }) };
}

export async function getOrgProfile(orgId: string) {
  const org = await prisma.organization.findUnique({ where: { id: orgId }, select: publicOrgSelect });
  if (!org) throw AppError.unauthorized();
  return org;
}

export async function adminLogin(input: LoginInput) {
  const admin = await prisma.admin.findUnique({ where: { email: input.email } });
  const valid = await bcrypt.compare(input.password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) throw AppError.unauthorized('Invalid email or password');
  return { token: signToken({ sub: admin.id, role: 'admin' }), admin: { id: admin.id, name: admin.name, email: admin.email } };
}

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);
