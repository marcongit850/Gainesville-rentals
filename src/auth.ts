import {
  clearSessionCookie,
  hmacSign,
  hmacVerify,
  parseCookies,
  randomToken,
  sessionCookie,
  sha256Hex,
} from "./security";

const SESSION_DAYS = 30;
const MAGIC_MINUTES = 15;
export const SESSION_COOKIE_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

export function adminEmail(env: Env): string {
  return env.ADMIN_EMAIL.trim().toLowerCase();
}

export async function createMagicLink(env: Env, email: string): Promise<string> {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const expires = new Date(Date.now() + MAGIC_MINUTES * 60 * 1000).toISOString();
  await env.DB.prepare(
    `INSERT INTO magic_links (email, token_hash, expires_at) VALUES (?, ?, ?)`,
  )
    .bind(email, tokenHash, expires)
    .run();
  return token;
}

export async function consumeMagicLink(env: Env, token: string): Promise<string | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT id, email, expires_at, used_at FROM magic_links WHERE token_hash = ?`,
  )
    .bind(tokenHash)
    .first<{ id: number; email: string; expires_at: string; used_at: string | null }>();
  if (!row || row.used_at) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  if (row.email.trim().toLowerCase() !== adminEmail(env)) return null;

  const updated = await env.DB.prepare(
    `UPDATE magic_links SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL`,
  )
    .bind(row.id)
    .run();
  if (!updated.meta.changes) return null;
  return row.email;
}

export async function createSession(env: Env, email: string, request: Request): Promise<string> {
  const id = randomToken(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO sessions (id, email, expires_at) VALUES (?, ?, ?)`)
    .bind(id, email, expires)
    .run();
  const signature = await hmacSign(env.SESSION_SECRET, id);
  return sessionCookie(`${id}.${signature}`, request, SESSION_COOKIE_MAX_AGE);
}

export async function readSession(env: Env, request: Request): Promise<{ id: string; email: string } | null> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const raw = cookies.gr_session;
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) return null;
  const id = raw.slice(0, dot);
  const signature = raw.slice(dot + 1);
  if (!id || !signature) return null;
  const valid = await hmacVerify(env.SESSION_SECRET, id, signature);
  if (!valid) return null;
  const row = await env.DB.prepare(`SELECT id, email, expires_at FROM sessions WHERE id = ?`)
    .bind(id)
    .first<{ id: string; email: string; expires_at: string }>();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare(`DELETE FROM sessions WHERE id = ?`).bind(id).run();
    return null;
  }
  if (row.email.trim().toLowerCase() !== adminEmail(env)) return null;
  return { id: row.id, email: row.email };
}

export async function destroySession(env: Env, request: Request): Promise<string> {
  const session = await readSession(env, request);
  if (session) {
    await env.DB.prepare(`DELETE FROM sessions WHERE id = ?`).bind(session.id).run();
  }
  return clearSessionCookie(request);
}

export async function requireAdmin(env: Env, request: Request): Promise<{ id: string; email: string } | null> {
  return readSession(env, request);
}
