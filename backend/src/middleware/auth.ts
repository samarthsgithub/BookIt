import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { AUTH_COOKIE, verifyToken } from '../utils/jwt';

/** Requires a logged-in, active organization. Loads it from the DB on every request so deactivation is immediate. */
export async function requireOrg(req: Request, _res: Response, next: NextFunction) {
  const payload = verifyToken(req.cookies?.[AUTH_COOKIE] ?? '');
  if (!payload || payload.role !== 'org') throw AppError.unauthorized();

  const org = await prisma.organization.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, isActive: true },
  });
  if (!org) throw AppError.unauthorized();
  if (!org.isActive) throw AppError.forbidden('This organization has been deactivated. Contact the platform admin.');

  req.org = { id: org.id, name: org.name, email: org.email };
  next();
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const payload = verifyToken(req.cookies?.[AUTH_COOKIE] ?? '');
  if (!payload || payload.role !== 'admin') throw AppError.unauthorized();
  const admin = await prisma.admin.findUnique({ where: { id: payload.sub }, select: { id: true } });
  if (!admin) throw AppError.unauthorized();
  req.adminId = admin.id;
  next();
}
