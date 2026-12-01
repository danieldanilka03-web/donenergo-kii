'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BRANCHES, DEMO_ACCOUNTS, ROLE_META } from '@/lib/constants';
import type { UserPublic } from '@/types/domain';

interface AuthScreenProps {
  onAuthenticated: (user: UserPublic) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'warning' | 'info') => void;
}

export function AuthScreen({ onAuthenticated, onNotify }: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState(BRANCHES[1]);
  const [regPosition, setRegPosition] = useState('Сетевой инженер');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  async function postAuth(action: 'login' | 'register', body: Record<string, string>) {
    setLoading(true);
    try {
      const res = await fetch(`/api/auth?action=${action}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => ({}))) as {
        user?: UserPublic;
        error?: string;
      };
      if (!res.ok || !json.user) {
        throw new Error(json.error || `Ошибка авторизации (${res.status})`);
      }
      await onAuthenticated(json.user);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка подключения', 'warning');
    } finally {
      setLoading(false);
    }
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await postAuth('login', { email: loginEmail.trim(), password: loginPassword });
  };

  const handleDemoLogin = async (email: string) => {
    await postAuth('login', { email, password: 'demo1234' });
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await postAuth('register', {
      name: regName.trim(),
      phone: regPhone.trim(),
      email: regEmail.trim(),
      department: regDepartment,
      position: regPosition.trim(),
      password: regPassword,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6">
        {/* Minimal Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            ДонЭнерго КИИ-Связь
          </h1>
          <p className="text-xs text-slate-500">
            Контроль защищённых каналов связи ЗОКИИ АО «Донэнерго»
          </p>
        </div>

        {/* Clean Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-5">
          <div
            role="tablist"
            aria-label="Режим входа"
            className="grid grid-cols-2 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              onClick={() => setTab('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              onClick={() => setTab('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Регистрация
            </button>
          </div>

          {tab === 'login' ? (
            <div className="space-y-5">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      spellCheck={false}
                      autoCapitalize="none"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@donenergo.ru"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Пароль
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      name="password"
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-10 text-xs outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/15"
                    />
                    <button
                      type="button"
                      aria-pressed={showLoginPass}
                      aria-label={showLoginPass ? 'Скрыть пароль' : 'Показать пароль'}
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute right-2.5 top-2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading ? 'Вход...' : 'Войти в систему'}
                </button>
              </form>

              {/* Compact 1-click Demo Role Pills */}
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Демо-вход по ролям</span>
                  <span className="font-mono">demo1234</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc.email)}
                      title={`${acc.name} (${acc.email})`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-60"
                    >
                      {ROLE_META[acc.role].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
              <div>
                <label htmlFor="reg-name" className="mb-1 block font-semibold text-slate-700">
                  ФИО
                </label>
                <input
                  id="reg-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Петров Дмитрий Иванович"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-phone" className="mb-1 block font-semibold text-slate-700">
                    Телефон
                  </label>
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+7 (863) ..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="reg-email" className="mb-1 block font-semibold text-slate-700">
                    Email
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    spellCheck={false}
                    autoCapitalize="none"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="user@donenergo.ru"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-dept" className="mb-1 block font-semibold text-slate-700">
                    Филиал
                  </label>
                  <select
                    id="reg-dept"
                    name="department"
                    value={regDepartment}
                    onChange={(e) => setRegDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 outline-none focus:border-blue-600"
                  >
                    {BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-pos" className="mb-1 block font-semibold text-slate-700">
                    Должность
                  </label>
                  <input
                    id="reg-pos"
                    name="position"
                    type="text"
                    required
                    value={regPosition}
                    onChange={(e) => setRegPosition(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-pass" className="mb-1 block font-semibold text-slate-700">
                  Пароль (от 6 символов)
                </label>
                <div className="relative">
                  <input
                    id="reg-pass"
                    name="new-password"
                    type={showRegPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 pr-10 outline-none focus:border-blue-600 focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-pressed={showRegPass}
                    aria-label={showRegPass ? 'Скрыть пароль' : 'Показать пароль'}
                    onClick={() => setShowRegPass((v) => !v)}
                    className="absolute right-2.5 top-1.5 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 py-2.5 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? 'Регистрация...' : 'Создать аккаунт'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
