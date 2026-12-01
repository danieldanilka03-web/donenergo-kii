import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { dbGetActiveUserById, type DbUserRow } from './db';
import type { UserPublic } from '@/types/domain';

export const AUTH_COOKIE = 'sk_donenergo';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'donenergo-kii-dev-secret-change-me';
}

export function toPublicUser(u: DbUserRow): UserPublic {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    department: u.department,
    position: u.position,
    active: u.active,
  };
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn: '7d' });
}

export function buildAuthCookieHeader(token: string, maxAge = 604800): string {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${AUTH_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function getAuthenticatedUser(): Promise<DbUserRow | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, getJwtSecret()) as { id?: string };
    if (!payload?.id) return null;
    return await dbGetActiveUserById(payload.id);
  } catch {
    return null;
  }
}

const attempts = new Map<string, { count: number; reset: number }>();

export function isRateLimited(ip: string, maxAttempts = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const rec = attempts.get(ip) || { count: 0, reset: now + windowMs };
  if (now > rec.reset) {
    rec.count = 0;
    rec.reset = now + windowMs;
  }
  rec.count += 1;
  attempts.set(ip, rec);
  return rec.count > maxAttempts;
}
