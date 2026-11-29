import crypto from 'crypto';
import { NextResponse } from 'next/server';

/**
 * Signed session tokens.
 *
 * The session cookie used to hold the literal string "authenticated", and the role/user id
 * lived in separate plain cookies, so anyone could forge an admin session by setting cookies
 * by hand. The cookie now carries `payload.signature`, an HMAC-SHA256 over the user id, role
 * and expiry. Role and user id are read only from the verified token.
 *
 * Set SESSION_SECRET in production (any long random string). If it is missing, a key is
 * derived from MONGODB_URI so existing deployments keep working, but a dedicated secret
 * is strongly recommended.
 */

export const SESSION_COOKIE = 'gop_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 1 day

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  const fallback = process.env.MONGODB_URI;
  if (!fallback) throw new Error('SESSION_SECRET (or MONGODB_URI) must be set');
  return crypto.createHash('sha256').update(`svr-session:${fallback}`).digest('hex');
}

const b64url = buf => Buffer.from(buf).toString('base64url');

function sign(data) {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
}

export function createSessionToken({ userID, role }) {
  const payload = b64url(
    JSON.stringify({
      uid: userID,
      role,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    })
  );
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, signature] = token.split('.');
  const expected = sign(payload);
  const a = Buffer.from(signature || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { userID: data.uid, role: data.role };
  } catch {
    return null;
  }
}

/** Returns { userID, role } for a valid session, otherwise null. */
export function getSession(request) {
  return verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export function isAuthenticated(request) {
  return getSession(request) !== null;
}

export function isAdmin(request) {
  return getSession(request)?.role === 'admin';
}

/** Returns a 401/403 response if the request is not allowed, otherwise null. */
export function requireAuth(request, { admin = false } = {}) {
  const session = getSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  if (admin && session.role !== 'admin') {
    return NextResponse.json(
      { success: false, error: 'Admin access required' },
      { status: 403 }
    );
  }
  return null;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: SESSION_TTL_SECONDS,
  path: '/',
};

/** Simple in-memory rate limiter (per process). Good enough for a single PM2 instance. */
const buckets = new Map();
export function rateLimit(key, { limit = 10, windowMs = 15 * 60 * 1000 } = {}) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  entry.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  }
  return entry.count <= limit;
}

export function clientIp(request) {
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}
