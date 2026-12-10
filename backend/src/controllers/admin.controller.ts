import { Request, Response } from 'express';
import { z } from 'zod';
import * as adminService from '../services/admin.service';
import { adminLogin } from '../services/auth.service';
import { AUTH_COOKIE, authCookieOptions } from '../utils/jwt';
import { loginSchema } from '../validation/auth.schema';

export async function login(req: Request, res: Response) {
  const { token, admin } = await adminLogin(loginSchema.parse(req.body));
  res.cookie(AUTH_COOKIE, token, authCookieOptions).json({ admin });
}

export async function stats(_req: Request, res: Response) {
  res.json(await adminService.getPlatformStats());
}

export async function organizations(_req: Request, res: Response) {
  res.json({ organizations: await adminService.listOrganizations() });
}

export async function updateOrganization(req: Request, res: Response) {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  res.json({ organization: await adminService.setOrganizationActive(String(req.params.id), isActive) });
}

export async function events(_req: Request, res: Response) {
  res.json({ events: await adminService.listAllEvents() });
}

export async function takedown(req: Request, res: Response) {
  const body = z.object({ takenDown: z.boolean(), reason: z.string().trim().max(500).optional() }).parse(req.body);
  res.json({ event: await adminService.setEventTakedown(String(req.params.id), body.takenDown, body.reason) });
}

export function me(req: Request, res: Response) {
  res.json({ admin: { id: req.adminId } });
}
