import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import {
  SEED_CHANNELS,
  SEED_DEPARTMENTS,
  SEED_MAINTENANCE,
  SEED_MONITORING_LOGS,
  SEED_NOTIFICATIONS,
  SEED_SKZI,
  SEED_TICKETS,
  SEED_USERS,
  SEED_ZOKII,
} from './seed';
import type { UserRole } from '@/types/domain';

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  department: string;
  position: string;
  active: boolean;
  password_hash: string;
  created_at?: string;
}

const COLLECTION_SEEDS: Record<string, unknown> = {
  departments: SEED_DEPARTMENTS,
  zokii: SEED_ZOKII,
  channels: SEED_CHANNELS,
  skzi: SEED_SKZI,
  tickets: SEED_TICKETS,
  maintenance: SEED_MAINTENANCE,
  notifications: SEED_NOTIFICATIONS,
  monitoring_logs: SEED_MONITORING_LOGS,
};

let _sql: ReturnType<typeof neon> | null = null;

function cleanDatabaseUrl(raw: string): string {
  return raw
    .replace('-pooler', '')
    .replace(/([?&])channel_binding=[^&]+(&|$)/, '$1')
    .replace(/[?&]$/, '');
}

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql() {
  const raw = process.env.DATABASE_URL || '';
  if (!raw.trim()) {
    throw new Error(
      'Не настроена переменная окружения DATABASE_URL. Подключите базу данных Neon Postgres в проекте Vercel (Storage -> Neon) или задайте DATABASE_URL в .env.local.'
    );
  }
  if (!_sql) {
    _sql = neon(cleanDatabaseUrl(raw));
  }
  return _sql;
}

let readyPromise: Promise<void> | null = null;

export async function ensureDbReady(): Promise<void> {
  if (!hasDatabaseUrl()) {
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
      throw new Error(
        'DATABASE_URL не задан в production-окружении. Подключите Neon Postgres в панели Vercel.'
      );
    }
    initMemoryStore();
    return;
  }

  if (!readyPromise) {
    readyPromise = (async () => {
      const sql = getSql();
      await sql`CREATE TABLE IF NOT EXISTS users (
        id text PRIMARY KEY,
        name text NOT NULL,
        email text UNIQUE NOT NULL,
        phone text,
        role text NOT NULL,
        department text,
        position text,
        active boolean DEFAULT true,
        password_hash text NOT NULL,
        created_at timestamptz DEFAULT now()
      )`;

      await sql`CREATE TABLE IF NOT EXISTS collections (
        key text PRIMARY KEY,
        data jsonb NOT NULL,
        updated_at timestamptz DEFAULT now()
      )`;

      const countRows = (await sql`SELECT count(*)::int AS n FROM users`) as Array<{ n: number }>;
      const n = countRows[0]?.n ?? 0;

      if (!n) {
        const hash = bcrypt.hashSync('demo1234', 8);
        for (const u of SEED_USERS) {
          await sql`INSERT INTO users (id, name, email, phone, role, department, position, active, password_hash)
            VALUES (${u.id}, ${u.name}, ${u.email.toLowerCase()}, ${u.phone}, ${u.role}, ${u.department}, ${u.position}, ${u.active}, ${hash})
            ON CONFLICT DO NOTHING`;
        }
      }

      for (const [key, seedValue] of Object.entries(COLLECTION_SEEDS)) {
        const existing = (await sql`SELECT 1 FROM collections WHERE key = ${key}`) as Array<Record<string, unknown>>;
        if (!existing.length) {
          await sql`INSERT INTO collections (key, data) VALUES (${key}, ${JSON.stringify(seedValue)}::jsonb) ON CONFLICT DO NOTHING`;
        }
      }
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }

  await readyPromise;
}

// ---------- Local dev-only in-memory store when DATABASE_URL is absent ----------
interface MemoryStore {
  users: DbUserRow[];
  collections: Record<string, unknown>;
}

const globalForMem = globalThis as unknown as { __donenergoMem?: MemoryStore };

function initMemoryStore(): MemoryStore {
  if (!globalForMem.__donenergoMem) {
    const hash = bcrypt.hashSync('demo1234', 8);
    globalForMem.__donenergoMem = {
      users: SEED_USERS.map((u) => ({
        ...u,
        email: u.email.toLowerCase(),
        password_hash: hash,
        created_at: new Date().toISOString(),
      })),
      collections: JSON.parse(JSON.stringify(COLLECTION_SEEDS)),
    };
  }
  return globalForMem.__donenergoMem;
}

export async function dbGetUserByEmail(email: string): Promise<DbUserRow | null> {
  await ensureDbReady();
  const norm = email.toLowerCase().trim();
  if (!hasDatabaseUrl()) {
    const mem = initMemoryStore();
    return mem.users.find((u) => u.email === norm) || null;
  }
  const sql = getSql();
  const rows = (await sql`SELECT * FROM users WHERE email = ${norm}`) as DbUserRow[];
  return rows[0] || null;
}

export async function dbGetActiveUserById(id: string): Promise<DbUserRow | null> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    const mem = initMemoryStore();
    return mem.users.find((u) => u.id === id && u.active) || null;
  }
  const sql = getSql();
  const rows = (await sql`SELECT * FROM users WHERE id = ${id} AND active = true`) as DbUserRow[];
  return rows[0] || null;
}

export async function dbListUsers(): Promise<DbUserRow[]> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    return initMemoryStore().users;
  }
  const sql = getSql();
  return (await sql`SELECT id, name, email, phone, role, department, position, active, created_at FROM users ORDER BY created_at ASC`) as DbUserRow[];
}

export async function dbCreateUser(user: Omit<DbUserRow, 'created_at'>): Promise<DbUserRow> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    const mem = initMemoryStore();
    const row: DbUserRow = { ...user, created_at: new Date().toISOString() };
    mem.users.push(row);
    return row;
  }
  const sql = getSql();
  const rows = (await sql`INSERT INTO users (id, name, email, phone, role, department, position, active, password_hash)
    VALUES (${user.id}, ${user.name}, ${user.email}, ${user.phone}, ${user.role}, ${user.department}, ${user.position}, ${user.active}, ${user.password_hash})
    RETURNING *`) as DbUserRow[];
  return rows[0];
}

export async function dbUpdateUser(
  id: string,
  patch: { role?: UserRole; active?: boolean; department?: string; position?: string }
): Promise<void> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    const mem = initMemoryStore();
    const u = mem.users.find((x) => x.id === id);
    if (u) {
      if (patch.role !== undefined) u.role = patch.role;
      if (patch.active !== undefined) u.active = patch.active;
      if (patch.department !== undefined) u.department = patch.department;
      if (patch.position !== undefined) u.position = patch.position;
    }
    return;
  }
  const sql = getSql();
  await sql`UPDATE users
    SET role = COALESCE(${patch.role ?? null}, role),
        active = COALESCE(${typeof patch.active === 'boolean' ? patch.active : null}, active),
        department = COALESCE(${typeof patch.department === 'string' ? patch.department : null}, department),
        position = COALESCE(${typeof patch.position === 'string' ? patch.position : null}, position)
    WHERE id = ${id}`;
}

export async function dbGetAllCollections(): Promise<Record<string, unknown>> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    return JSON.parse(JSON.stringify(initMemoryStore().collections));
  }
  const sql = getSql();
  const rows = (await sql`SELECT key, data FROM collections`) as Array<{ key: string; data: unknown }>;
  return Object.fromEntries(rows.map((r) => [r.key, r.data]));
}

export async function dbGetCollection<T = unknown>(key: string): Promise<T | null> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    const mem = initMemoryStore();
    return (mem.collections[key] as T) ?? null;
  }
  const sql = getSql();
  const rows = (await sql`SELECT data FROM collections WHERE key = ${key}`) as Array<{ data: T }>;
  return rows[0]?.data ?? null;
}

export async function dbSetCollection(key: string, data: unknown): Promise<void> {
  await ensureDbReady();
  if (!hasDatabaseUrl()) {
    initMemoryStore().collections[key] = data;
    return;
  }
  const sql = getSql();
  await sql`INSERT INTO collections (key, data, updated_at)
    VALUES (${key}, ${JSON.stringify(data)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
}
