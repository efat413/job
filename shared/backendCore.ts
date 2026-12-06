export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_bootstrap (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  company_logo TEXT NOT NULL,
  category TEXT NOT NULL,
  salary TEXT NOT NULL,
  type TEXT NOT NULL,
  location TEXT NOT NULL,
  posted_date TEXT NOT NULL,
  description TEXT NOT NULL,
  requirements TEXT NOT NULL,
  responsibilities TEXT NOT NULL,
  benefits TEXT NOT NULL,
  cpc_link TEXT NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1,
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

export interface DbAdapter {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  first<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<void>;
}

export interface AuthEnv {
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
}

interface TokenPayload extends SessionUser {
  exp: number;
}

// Ephemeral fallback secret per runtime isolate when SESSION_SECRET env is not set
let ephemeralSecret: string | null = null;
function getSigningSecret(env: AuthEnv): string {
  const configured = (env.SESSION_SECRET || '').trim();
  if (configured.length >= 16) return configured;
  // Derive deterministic fallback only if ADMIN_PASSWORD is set so Cloudflare isolates agree,
  // otherwise use a random per-process 32-byte key.
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim().length > 0) {
    return `rc-derived:${env.ADMIN_EMAIL || ''}:${env.ADMIN_PASSWORD}`;
  }
  if (!ephemeralSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    ephemeralSecret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return ephemeralSecret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const keyBytes = new Uint8Array(32);
  crypto.getRandomValues(keyBytes);
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigA = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(a)));
  const sigB = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(b)));
  if (sigA.length !== sigB.length) return false;
  let diff = 0;
  for (let i = 0; i < sigA.length; i++) {
    diff |= sigA[i] ^ sigB[i];
  }
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const iterations = 100000;
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2:${iterations}:${toBase64Url(salt)}:${toBase64Url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000) return false;
  const salt = fromBase64Url(parts[2]);
  const expectedHex = parts[3];

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const actualHex = toBase64Url(new Uint8Array(bits));
  return constantTimeEqual(actualHex, expectedHex);
}

async function signToken(user: SessionUser, env: AuthEnv): Promise<string> {
  const payload: TokenPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const secret = getSigningSecret(env);
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64)));
  return `${payloadB64}.${toBase64Url(sig)}`;
}

async function verifyToken(token: string, env: AuthEnv): Promise<SessionUser | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const secret = getSigningSecret(env);
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  );
  const expectedB64 = toBase64Url(expectedSig);
  const valid = await constantTimeEqual(sigB64, expectedB64);
  if (!valid) return null;

  try {
    const parsed = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'user') return null;
    return {
      id: String(parsed.id),
      email: String(parsed.email),
      name: String(parsed.name || ''),
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function sanitizeSafeUrl(raw: unknown, maxLen = 500): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, maxLen) : '';
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function sanitizeLogoOrEmoji(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim().slice(0, 500) : '';
  if (!s) return '💼';
  if (/^(javascript:|data:text\/html|vbscript:)/i.test(s)) return '💼';
  if (/^https?:\/\//i.test(s) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(s)) {
    return s;
  }
  // Treat as emoji / short text badge
  return s.slice(0, 16);
}

function sanitizeStringArray(val: unknown, maxItems: number, maxItemLen = 300): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, maxItemLen) : ''))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `offer-${Date.now()}`;
}

const VALID_JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance'] as const;

function sanitizeSiteSettingsInput(raw: Record<string, unknown>) {
  return {
    brandFirst: (typeof raw.brandFirst === 'string' ? raw.brandFirst.trim() : 'Remote').slice(0, 40) || 'Remote',
    brandSecond: (typeof raw.brandSecond === 'string' ? raw.brandSecond.trim() : '').slice(0, 40),
    logoUrl: sanitizeSafeUrl(raw.logoUrl, 500),
    navBadgeText: (typeof raw.navBadgeText === 'string' ? raw.navBadgeText.trim() : '').slice(0, 60),
    showDownloadHtmlButton: false,
    heroBadgeText: (typeof raw.heroBadgeText === 'string' ? raw.heroBadgeText.trim() : '').slice(0, 80),
    heroTitlePrefix: (typeof raw.heroTitlePrefix === 'string' ? raw.heroTitlePrefix.trim() : '').slice(0, 100),
    heroTitleHighlight: (typeof raw.heroTitleHighlight === 'string' ? raw.heroTitleHighlight.trim() : '').slice(0, 80),
    heroTitleSuffix: (typeof raw.heroTitleSuffix === 'string' ? raw.heroTitleSuffix.trim() : '').slice(0, 100),
    heroSubtitle: (typeof raw.heroSubtitle === 'string' ? raw.heroSubtitle.trim() : '').slice(0, 400),
    securityCardLabel: (typeof raw.securityCardLabel === 'string' ? raw.securityCardLabel.trim() : '').slice(0, 60),
    securityCardValue: (typeof raw.securityCardValue === 'string' ? raw.securityCardValue.trim() : '').slice(0, 80),
    defaultSmartLink: sanitizeSafeUrl(raw.defaultSmartLink, 500),
    footerText: (typeof raw.footerText === 'string' ? raw.footerText.trim() : '').slice(0, 160),
    hotSectors: sanitizeStringArray(raw.hotSectors, 12, 80),
    categories: sanitizeStringArray(raw.categories, 50, 80),
    hiddenOfferIds: sanitizeStringArray(raw.hiddenOfferIds, 100, 128),
    isPublic: true,
  };
}

function sanitizeOfferInput(raw: Record<string, unknown>) {
  const title = (typeof raw.title === 'string' ? raw.title.trim() : '').slice(0, 150);
  if (title.length < 2) {
    throw new Error('Offer title must be at least 2 characters.');
  }
  const rawType = typeof raw.type === 'string' ? raw.type : 'Full-time';
  const type = (VALID_JOB_TYPES as readonly string[]).includes(rawType) ? rawType : 'Full-time';

  return {
    title,
    company: (typeof raw.company === 'string' ? raw.company.trim() : 'Remote Partner').slice(0, 100) || 'Remote Partner',
    companyLogo: sanitizeLogoOrEmoji(raw.companyLogo),
    category: (typeof raw.category === 'string' ? raw.category.trim() : 'etc / misc').slice(0, 80) || 'etc / misc',
    salary: (typeof raw.salary === 'string' ? raw.salary.trim() : 'Competitive').slice(0, 100) || 'Competitive',
    type,
    location: (typeof raw.location === 'string' ? raw.location.trim() : 'Remote (Worldwide)').slice(0, 120) || 'Remote (Worldwide)',
    postedDate: (typeof raw.postedDate === 'string' ? raw.postedDate.trim() : 'Just now').slice(0, 60) || 'Just now',
    description: (typeof raw.description === 'string' ? raw.description.trim() : 'Remote career opportunity.').slice(0, 4000) || 'Remote career opportunity.',
    requirements: sanitizeStringArray(raw.requirements, 25, 300),
    responsibilities: sanitizeStringArray(raw.responsibilities, 25, 300),
    benefits: sanitizeStringArray(raw.benefits, 25, 300),
    cpcLink: sanitizeSafeUrl(raw.cpcLink, 500),
    isPublished: raw.isPublished !== false,
    isFeatured: Boolean(raw.isFeatured),
  };
}

function mapOfferRow(row: Record<string, unknown>) {
  const parseArr = (val: unknown): string[] => {
    if (typeof val !== 'string') return [];
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };
  return {
    id: String(row.id),
    title: String(row.title),
    company: String(row.company),
    companyLogo: String(row.company_logo || '💼'),
    category: String(row.category),
    salary: String(row.salary),
    type: String(row.type),
    location: String(row.location),
    postedDate: String(row.posted_date),
    description: String(row.description),
    requirements: parseArr(row.requirements),
    responsibilities: parseArr(row.responsibilities),
    benefits: parseArr(row.benefits),
    cpcLink: String(row.cpc_link || ''),
    isPublished: Boolean(Number(row.is_published)),
    isFeatured: Boolean(Number(row.is_featured)),
    isCustom: true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ApiResponse {
  status: number;
  body: unknown;
}

export async function handleApiRequest(args: {
  method: string;
  path: string;
  authHeader: string | null;
  body: unknown;
  env: AuthEnv;
  db: DbAdapter;
}): Promise<ApiResponse> {
  const { method, path, authHeader, body, env, db } = args;
  const cleanPath = path.replace(/\/+$/, '') || '/';

  // Authenticate bearer token if provided
  let currentUser: SessionUser | null = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      currentUser = await verifyToken(token, env);
    }
  }

  const hasEnvAdmin = Boolean(
    env.ADMIN_EMAIL && env.ADMIN_EMAIL.trim() && env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim()
  );

  // Health check
  if (method === 'GET' && cleanPath === '/api/health') {
    return { status: 200, body: { ok: true } };
  }

  // Auth status
  if (method === 'GET' && cleanPath === '/api/auth/status') {
    const bootstrapRow = await db.first<{ email: string }>('SELECT email FROM admin_bootstrap WHERE id = 1');
    return {
      status: 200,
      body: {
        adminConfigured: hasEnvAdmin || Boolean(bootstrapRow),
        canBootstrap: !hasEnvAdmin && !bootstrapRow,
      },
    };
  }

  // Current authenticated user
  if (method === 'GET' && cleanPath === '/api/auth/me') {
    if (!currentUser) {
      return { status: 200, body: { user: null } };
    }
    return { status: 200, body: { user: currentUser } };
  }

  // Login (checks Admin Secret first, then bootstrap admin if no secret, then normal users table)
  if (method === 'POST' && cleanPath === '/api/auth/login') {
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password : '';

    if (!email || !password) {
      return { status: 400, body: { error: 'Email and password are required.' } };
    }

    // 1. Check Cloudflare/Server Secret Admin
    if (hasEnvAdmin) {
      const secretEmail = env.ADMIN_EMAIL!.trim().toLowerCase();
      const emailMatches = await constantTimeEqual(email, secretEmail);
      if (emailMatches) {
        const passMatches = await constantTimeEqual(password, env.ADMIN_PASSWORD!);
        if (!passMatches) {
          return { status: 401, body: { error: 'Invalid email or password.' } };
        }
        const adminUser: SessionUser = {
          id: 'admin-secret',
          email: env.ADMIN_EMAIL!.trim(),
          name: 'Administrator',
          role: 'admin',
        };
        const token = await signToken(adminUser, env);
        return { status: 200, body: { token, user: adminUser } };
      }
    } else {
      // 2. Check one-time preview bootstrap admin if secret is not configured yet
      const bootstrapRow = await db.first<{ email: string; password_hash: string }>(
        'SELECT email, password_hash FROM admin_bootstrap WHERE id = 1'
      );
      if (bootstrapRow && (await constantTimeEqual(email, bootstrapRow.email.toLowerCase()))) {
        const passOk = await verifyPassword(password, bootstrapRow.password_hash);
        if (!passOk) {
          return { status: 401, body: { error: 'Invalid email or password.' } };
        }
        const adminUser: SessionUser = {
          id: 'admin-bootstrap',
          email: bootstrapRow.email,
          name: 'Administrator',
          role: 'admin',
        };
        const token = await signToken(adminUser, env);
        return { status: 200, body: { token, user: adminUser } };
      }
    }

    // 3. Regular user login
    const userRow = await db.first<{
      id: string;
      email: string;
      full_name: string;
      password_hash: string;
    }>('SELECT id, email, full_name, password_hash FROM users WHERE email = ?', [email]);

    if (!userRow) {
      return { status: 401, body: { error: 'Invalid email or password.' } };
    }

    const ok = await verifyPassword(password, userRow.password_hash);
    if (!ok) {
      return { status: 401, body: { error: 'Invalid email or password.' } };
    }

    const sessionUser: SessionUser = {
      id: userRow.id,
      email: userRow.email,
      name: userRow.full_name || userRow.email.split('@')[0],
      role: 'user',
    };
    const token = await signToken(sessionUser, env);
    return { status: 200, body: { token, user: sessionUser } };
  }

  // User Registration
  if (method === 'POST' && cleanPath === '/api/auth/register') {
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password : '';
    const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim().slice(0, 80) : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
      return { status: 400, body: { error: 'Please enter a valid email address.' } };
    }
    if (password.length < 6 || password.length > 128) {
      return { status: 400, body: { error: 'Password must be between 6 and 128 characters.' } };
    }

    if (hasEnvAdmin && email === env.ADMIN_EMAIL!.trim().toLowerCase()) {
      return { status: 403, body: { error: 'This email address is reserved. Please sign in instead.' } };
    }
    const bootstrapCheck = await db.first<{ email: string }>('SELECT email FROM admin_bootstrap WHERE id = 1');
    if (bootstrapCheck && email === bootstrapCheck.email.toLowerCase()) {
      return { status: 403, body: { error: 'This email address is reserved. Please sign in instead.' } };
    }

    const existingUser = await db.first<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUser) {
      return { status: 409, body: { error: 'An account with this email already exists. Please sign in.' } };
    }

    const id = `usr-${crypto.randomUUID()}`;
    const passHash = await hashPassword(password);
    const now = new Date().toISOString();

    await db.run(
      'INSERT INTO users (id, email, full_name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, email, fullName, passHash, 'user', now]
    );

    const sessionUser: SessionUser = {
      id,
      email,
      name: fullName || email.split('@')[0],
      role: 'user',
    };
    const token = await signToken(sessionUser, env);
    return { status: 201, body: { token, user: sessionUser } };
  }

  // First-run Admin Setup (ONLY allowed if ADMIN_EMAIL/ADMIN_PASSWORD env secrets are unset and no bootstrap admin exists)
  if (method === 'POST' && cleanPath === '/api/auth/bootstrap-admin') {
    if (hasEnvAdmin) {
      return { status: 403, body: { error: 'Admin credentials are already configured via environment secrets.' } };
    }
    const existingBootstrap = await db.first<{ id: number }>('SELECT id FROM admin_bootstrap WHERE id = 1');
    if (existingBootstrap) {
      return { status: 403, body: { error: 'Admin account has already been claimed.' } };
    }

    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { status: 400, body: { error: 'Please enter a valid admin email.' } };
    }
    if (password.length < 6 || password.length > 128) {
      return { status: 400, body: { error: 'Password must be at least 6 characters.' } };
    }

    const passHash = await hashPassword(password);
    const now = new Date().toISOString();
    await db.run(
      'INSERT INTO admin_bootstrap (id, email, password_hash, created_at) VALUES (1, ?, ?, ?)',
      [email, passHash, now]
    );

    const adminUser: SessionUser = {
      id: 'admin-bootstrap',
      email,
      name: 'Administrator',
      role: 'admin',
    };
    const token = await signToken(adminUser, env);
    return { status: 201, body: { token, user: adminUser } };
  }

  // Public GET Site Settings
  if (method === 'GET' && cleanPath === '/api/site-settings') {
    const row = await db.first<{ data: string }>('SELECT data FROM site_settings WHERE id = 1');
    if (!row) {
      return { status: 200, body: { settings: null } };
    }
    try {
      return { status: 200, body: { settings: JSON.parse(row.data) } };
    } catch {
      return { status: 200, body: { settings: null } };
    }
  }

  // Admin PUT Site Settings
  if (method === 'PUT' && cleanPath === '/api/site-settings') {
    if (!currentUser || currentUser.role !== 'admin') {
      return { status: 403, body: { error: 'Admin privileges required.' } };
    }
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const cleanSettings = sanitizeSiteSettingsInput(payload);
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO site_settings (id, data, updated_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      [JSON.stringify(cleanSettings), now]
    );

    return { status: 200, body: { settings: cleanSettings } };
  }

  // GET Offers (Admin sees all, public/user sees only published)
  if (method === 'GET' && cleanPath === '/api/offers') {
    const isAdminUser = currentUser?.role === 'admin';
    const rows = isAdminUser
      ? await db.all<Record<string, unknown>>('SELECT * FROM offers ORDER BY is_featured DESC, created_at DESC LIMIT 200')
      : await db.all<Record<string, unknown>>('SELECT * FROM offers WHERE is_published = 1 ORDER BY is_featured DESC, created_at DESC LIMIT 200');
    return { status: 200, body: { offers: rows.map(mapOfferRow) } };
  }

  // Admin POST Create/Upsert Offer
  if (method === 'POST' && cleanPath === '/api/offers') {
    if (!currentUser || currentUser.role !== 'admin') {
      return { status: 403, body: { error: 'Admin privileges required.' } };
    }
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    let clean;
    try {
      clean = sanitizeOfferInput(payload);
    } catch (err) {
      return { status: 400, body: { error: err instanceof Error ? err.message : 'Invalid offer payload.' } };
    }

    const offerId =
      typeof payload.id === 'string' && payload.id.trim()
        ? sanitizeId(payload.id)
        : `offer-${Date.now()}`;
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO offers (
        id, title, company, company_logo, category, salary, type, location,
        posted_date, description, requirements, responsibilities, benefits,
        cpc_link, is_published, is_featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        company = excluded.company,
        company_logo = excluded.company_logo,
        category = excluded.category,
        salary = excluded.salary,
        type = excluded.type,
        location = excluded.location,
        posted_date = excluded.posted_date,
        description = excluded.description,
        requirements = excluded.requirements,
        responsibilities = excluded.responsibilities,
        benefits = excluded.benefits,
        cpc_link = excluded.cpc_link,
        is_published = excluded.is_published,
        is_featured = excluded.is_featured,
        updated_at = excluded.updated_at`,
      [
        offerId,
        clean.title,
        clean.company,
        clean.companyLogo,
        clean.category,
        clean.salary,
        clean.type,
        clean.location,
        clean.postedDate,
        clean.description,
        JSON.stringify(clean.requirements),
        JSON.stringify(clean.responsibilities),
        JSON.stringify(clean.benefits),
        clean.cpcLink,
        clean.isPublished ? 1 : 0,
        clean.isFeatured ? 1 : 0,
        now,
        now,
      ]
    );

    const saved = await db.first<Record<string, unknown>>('SELECT * FROM offers WHERE id = ?', [offerId]);
    return { status: 200, body: { offer: saved ? mapOfferRow(saved) : null } };
  }

  // Admin Batch Sync Starter Offers
  if (method === 'POST' && cleanPath === '/api/offers/sync-starters') {
    if (!currentUser || currentUser.role !== 'admin') {
      return { status: 403, body: { error: 'Admin privileges required.' } };
    }
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const list = Array.isArray(payload.offers) ? payload.offers.slice(0, 60) : [];
    const now = new Date().toISOString();
    let inserted = 0;

    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const id = typeof rec.id === 'string' ? sanitizeId(rec.id) : '';
      if (!id) continue;
      const exists = await db.first<{ id: string }>('SELECT id FROM offers WHERE id = ?', [id]);
      if (exists) continue;
      try {
        const clean = sanitizeOfferInput(rec);
        await db.run(
          `INSERT INTO offers (
            id, title, company, company_logo, category, salary, type, location,
            posted_date, description, requirements, responsibilities, benefits,
            cpc_link, is_published, is_featured, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            clean.title,
            clean.company,
            clean.companyLogo,
            clean.category,
            clean.salary,
            clean.type,
            clean.location,
            clean.postedDate,
            clean.description,
            JSON.stringify(clean.requirements),
            JSON.stringify(clean.responsibilities),
            JSON.stringify(clean.benefits),
            clean.cpcLink,
            clean.isPublished ? 1 : 0,
            clean.isFeatured ? 1 : 0,
            now,
            now,
          ]
        );
        inserted++;
      } catch {
        // skip invalid item
      }
    }

    return { status: 200, body: { inserted } };
  }

  // Admin PUT / DELETE /api/offers/:id
  if (cleanPath.startsWith('/api/offers/')) {
    const offerId = sanitizeId(decodeURIComponent(cleanPath.slice('/api/offers/'.length)));
    if (!currentUser || currentUser.role !== 'admin') {
      return { status: 403, body: { error: 'Admin privileges required.' } };
    }

    if (method === 'PUT') {
      const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
      let clean;
      try {
        clean = sanitizeOfferInput(payload);
      } catch (err) {
        return { status: 400, body: { error: err instanceof Error ? err.message : 'Invalid offer payload.' } };
      }
      const now = new Date().toISOString();

      await db.run(
        `INSERT INTO offers (
          id, title, company, company_logo, category, salary, type, location,
          posted_date, description, requirements, responsibilities, benefits,
          cpc_link, is_published, is_featured, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          company = excluded.company,
          company_logo = excluded.company_logo,
          category = excluded.category,
          salary = excluded.salary,
          type = excluded.type,
          location = excluded.location,
          posted_date = excluded.posted_date,
          description = excluded.description,
          requirements = excluded.requirements,
          responsibilities = excluded.responsibilities,
          benefits = excluded.benefits,
          cpc_link = excluded.cpc_link,
          is_published = excluded.is_published,
          is_featured = excluded.is_featured,
          updated_at = excluded.updated_at`,
        [
          offerId,
          clean.title,
          clean.company,
          clean.companyLogo,
          clean.category,
          clean.salary,
          clean.type,
          clean.location,
          clean.postedDate,
          clean.description,
          JSON.stringify(clean.requirements),
          JSON.stringify(clean.responsibilities),
          JSON.stringify(clean.benefits),
          clean.cpcLink,
          clean.isPublished ? 1 : 0,
          clean.isFeatured ? 1 : 0,
          now,
          now,
        ]
      );
      const saved = await db.first<Record<string, unknown>>('SELECT * FROM offers WHERE id = ?', [offerId]);
      return { status: 200, body: { offer: saved ? mapOfferRow(saved) : null } };
    }

    if (method === 'DELETE') {
      await db.run('DELETE FROM offers WHERE id = ?', [offerId]);
      return { status: 200, body: { deleted: true, id: offerId } };
    }
  }

  return { status: 404, body: { error: 'API route not found.' } };
}
