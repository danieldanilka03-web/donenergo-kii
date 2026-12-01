import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, toPublicUser } from '@/lib/auth';
import {
  dbGetAllCollections,
  dbGetCollection,
  dbListUsers,
  dbSetCollection,
  dbUpdateUser,
  hasDatabaseUrl,
} from '@/lib/db';
import {
  applyCollectionWrite,
  CAN_WRITE_KEY,
  WRITABLE_KEYS,
  type WritableKey,
} from '@/lib/rules';
import type {
  AppNotification,
  SecureChannel,
  UserRole,
  ZokiiObject,
} from '@/types/domain';

const ALLOWED_ROLES: UserRole[] = ['admin', 'security', 'operator', 'engineer', 'director'];

export async function GET() {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }

    const collections = await dbGetAllCollections();
    const allUsers = await dbListUsers();
    const publicUsers = allUsers.map((u) => {
      const pub = toPublicUser(u);
      if (authUser.role !== 'admin' && authUser.role !== 'director') {
        delete pub.email;
        delete pub.phone;
      }
      return pub;
    });

    const notifications = ((collections.notifications as AppNotification[]) || [])
      .filter((n) => n.userId === authUser.id)
      .slice(-60);

    return NextResponse.json({
      zokii: collections.zokii || [],
      channels: collections.channels || [],
      skzi: collections.skzi || [],
      tickets: collections.tickets || [],
      maintenance: collections.maintenance || [],
      departments: collections.departments || [],
      monitoring_logs: ((collections.monitoring_logs as unknown[]) || []).slice(-50),
      notifications,
      users: publicUsers,
      dbMode: hasDatabaseUrl() ? 'neon' : 'memory-dev',
    });
  } catch (err) {
    console.error('GET /api/data error:', err);
    const msg = err instanceof Error ? err.message : 'Ошибка сервера';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }

    const action = req.nextUrl.searchParams.get('action');
    if (action === 'read') {
      const cur = ((await dbGetCollection<AppNotification[]>('notifications')) || []).map((n) =>
        n.userId === authUser.id ? { ...n, read: true } : n
      );
      await dbSetCollection('notifications', cur);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/data error:', err);
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }

    const key = req.nextUrl.searchParams.get('key') as WritableKey | null;
    if (!key || !WRITABLE_KEYS.includes(key)) {
      return NextResponse.json({ error: 'Неизвестная коллекция' }, { status: 400 });
    }
    if (!CAN_WRITE_KEY[key].includes(authUser.role)) {
      return NextResponse.json({ error: 'Недостаточно прав для изменения раздела' }, { status: 403 });
    }

    const body = await req.json();
    const collections = await dbGetAllCollections();
    const allUsers = (await dbListUsers()).map(toPublicUser);

    const result = applyCollectionWrite(
      key,
      body,
      (collections[key] as unknown[]) || [],
      toPublicUser(authUser),
      {
        users: allUsers,
        zokii: (collections.zokii as ZokiiObject[]) || [],
        channels: (collections.channels as SecureChannel[]) || [],
      }
    );

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 403 });
    }

    await dbSetCollection(key, result.data);

    if (result.notes.length) {
      const existingNotes = (collections.notifications as AppNotification[]) || [];
      const mergedNotes = existingNotes.concat(result.notes).slice(-400);
      await dbSetCollection('notifications', mergedNotes);
    }

    return NextResponse.json({ ok: true, data: result.data });
  } catch (err) {
    console.error('PUT /api/data error:', err);
    return NextResponse.json({ error: 'Ошибка сохранения данных' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }
    if (authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Недостаточно прав' }, { status: 403 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      id?: string;
      role?: UserRole;
      active?: boolean;
      department?: string;
      position?: string;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'Не указан id пользователя' }, { status: 400 });
    }
    if (body.id === authUser.id) {
      return NextResponse.json(
        { error: 'Нельзя изменять собственную роль или блокировать свою учётную запись' },
        { status: 400 }
      );
    }
    if (body.role !== undefined && !ALLOWED_ROLES.includes(body.role)) {
      return NextResponse.json({ error: 'Неизвестная роль' }, { status: 400 });
    }

    await dbUpdateUser(body.id, {
      role: body.role,
      active: body.active,
      department: body.department,
      position: body.position,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('PATCH /api/data error:', err);
    return NextResponse.json({ error: 'Ошибка обновления пользователя' }, { status: 500 });
  }
}
