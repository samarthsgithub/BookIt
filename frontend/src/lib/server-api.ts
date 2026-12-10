import 'server-only';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';

/** Server-side fetch straight to the API (used by server components for public pages). Returns null on 404. */
export async function serverGet<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BACKEND_URL}/api/v1${path}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API request failed: ${res.status}`);
  return res.json() as Promise<T>;
}
