import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import {
  buildAuthCookieHeader,
  getAuthenticatedUser,
  isRateLimited,
  signAuthToken,
  toPublicUser,
} from '@/lib/auth';
import { dbCreateUser, dbGetUserByEmail, ensureDbReady } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    await ensureDbReady();
    const action = req.nextUrl.searchParams.get('action');
    if (action === 'me') {
      const user = await getAuthenticatedUser();
      if (!user) {
        return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
      }
      return NextResponse.json({ user: toPublicUser(user) });
    }
    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 404 });
  } catch (err) {
    console.error('GET /api/auth error:', err);
    const msg = err instanceof Error ? err.message : 'Ошибка сервера';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureDbReady();
    const action = req.nextUrl.searchParams.get('action');

    if (action === 'logout') {
      const res = NextResponse.json({ ok: true });
      res.headers.set('Set-Cookie', buildAuthCookieHeader('', 0));
      return res;
    }

    const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
    if ((action === 'login' || action === 'register') && isRateLimited(ip)) {
      return NextResponse.json(
        { error: 'Слишком много попыток. Пожалуйста, подождите минуту.' },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (password.length > 72) {
      return NextResponse.json(
        { error: 'Пароль слишком длинный (максимум 72 символа)' },
        { status: 400 }
      );
    }

    if (action === 'login') {
      if (!email || !password) {
        return NextResponse.json({ error: 'Укажите email и пароль' }, { status: 400 });
      }
      const user = await dbGetUserByEmail(email);
      if (!user || !user.active || !bcrypt.compareSync(password, user.password_hash)) {
        return NextResponse.json(
          { error: 'Неверный корпоративный email, пароль или учётная запись заблокирована' },
          { status: 401 }
        );
      }
      const token = signAuthToken(user.id);
      const res = NextResponse.json({ user: toPublicUser(user) });
      res.headers.set('Set-Cookie', buildAuthCookieHeader(token));
      return res;
    }

    if (action === 'register') {
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const department =
        String(body.department || '').trim() || 'Ростовские ГЭС (РГЭС)';
      const position = String(body.position || '').trim() || 'Сетевой инженер';

      if (name.length < 2) {
        return NextResponse.json({ error: 'Укажите ФИО сотрудника' }, { status: 400 });
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return NextResponse.json({ error: 'Некорректный формат email' }, { status: 400 });
      }
      if (password.length < 6) {
        return NextResponse.json({ error: 'Пароль должен содержать минимум 6 символов' }, { status: 400 });
      }

      const existing = await dbGetUserByEmail(email);
      if (existing) {
        return NextResponse.json(
          { error: 'Пользователь с таким email уже зарегистрирован' },
          { status: 409 }
        );
      }

      const id = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const created = await dbCreateUser({
        id,
        name,
        email,
        phone,
        role: 'engineer',
        department,
        position,
        active: true,
        password_hash: bcrypt.hashSync(password, 10),
      });

      const token = signAuthToken(created.id);
      const res = NextResponse.json({ user: toPublicUser(created) }, { status: 201 });
      res.headers.set('Set-Cookie', buildAuthCookieHeader(token));
      return res;
    }

    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 404 });
  } catch (err) {
    console.error('POST /api/auth error:', err);
    const msg = err instanceof Error ? err.message : 'Ошибка сервера';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
