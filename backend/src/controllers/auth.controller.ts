import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { uploadImage } from '../services/upload.service';
import { AUTH_COOKIE, authCookieOptions, verifyToken } from '../utils/jwt';
import { loginSchema, signupSchema } from '../validation/auth.schema';

export async function signup(req: Request, res: Response) {
  // Multipart form: validate the text fields first, only then upload the logo.
  const input = signupSchema.parse(req.body);
  const logoUrl = req.file ? await uploadImage(req.file, 'org-logos') : undefined;
  const { org, token } = await authService.signup(input, logoUrl);
  res.cookie(AUTH_COOKIE, token, authCookieOptions).status(201).json({ organization: org });
}

export async function login(req: Request, res: Response) {
  const { token } = await authService.login(loginSchema.parse(req.body));
  const payload = verifyToken(token)!;
  res.cookie(AUTH_COOKIE, token, authCookieOptions).json({ organization: await authService.getOrgProfile(payload.sub) });
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(AUTH_COOKIE, { ...authCookieOptions, maxAge: undefined }).json({ ok: true });
}

export async function me(req: Request, res: Response) {
  res.json({ organization: await authService.getOrgProfile(req.org!.id) });
}
