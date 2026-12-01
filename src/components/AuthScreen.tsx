'use client';

import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Network,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { BRANCHES, DEMO_ACCOUNTS, ROLE_META } from '@/lib/constants';
import type { UserPublic, UserRole } from '@/types/domain';

interface AuthScreenProps {
  onAuthenticated: (user: UserPublic) => Promise<void> | void;
  onNotify: (message: string, type?: 'success' | 'warning' | 'info') => void;
}

const ROLE_ICON: Record<UserRole, React.ReactNode> = {
  admin: <ShieldCheck className="h-4 w-4" />,
  security: <ShieldAlert className="h-4 w-4" />,
  operator: <Activity className="h-4 w-4" />,
  engineer: <Wrench className="h-4 w-4" />,
  director: <BarChart3 className="h-4 w-4" />,
};

export function AuthScreen({ onAuthenticated, onNotify }: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register form state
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
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-700 to-blue-500 text-white shadow-lg shadow-indigo-200">
            <Network className="h-7 w-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 mb-1.5">
            АО «Донэнерго» • Контур КИИ (187-ФЗ)
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            ДонЭнерго КИИ-Связь
          </h1>
          <p className="mt-1 text-xs text-slate-500 max-w-lg mx-auto">
            Информационная система организации, эксплуатации и контроля защищённых каналов связи значимых объектов критической информационной инфраструктуры
          </p>
        </div>

        {/* Auth Tabs */}
        <div
          role="tablist"
          aria-label="Способ авторизации"
          className="mb-6 flex border-b border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => setTab('login')}
            className={`flex-1 pb-3 text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 border-b-2 ${
              tab === 'login'
                ? 'border-indigo-600 font-bold text-indigo-600'
                : 'border-transparent font-semibold text-slate-500 hover:text-slate-800'
            }`}
          >
            <LogIn className="h-4 w-4" />
            Вход в систему
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => setTab('register')}
            className={`flex-1 pb-3 text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 border-b-2 ${
              tab === 'register'
                ? 'border-indigo-600 font-bold text-indigo-600'
                : 'border-transparent font-semibold text-slate-500 hover:text-slate-800'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Регистрация сотрудника
          </button>
        </div>

        {tab === 'login' ? (
          <div className="space-y-5">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    Корпоративный Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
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
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1 block text-xs font-bold text-slate-700"
                  >
                    Пароль учётной записи
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      name="password"
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Введите пароль"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-10 text-xs outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      aria-pressed={showLoginPass}
                      aria-label={showLoginPass ? 'Скрыть пароль' : 'Показать пароль'}
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                <span>{loading ? 'Проверка учётных данных...' : 'Войти в единое пространство КИИ'}</span>
              </button>
            </form>

            {/* 1-click Demo Accounts for every role */}
            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Демо-аккаунты по ролям (вход в 1 клик):
                </span>
                <span className="text-[11px] font-semibold text-indigo-600">
                  Пароль: <code className="font-mono bg-indigo-50 px-1.5 py-0.5 rounded">demo1234</code>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const meta = ROLE_META[acc.role];
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin(acc.email)}
                      title={`Email: ${acc.email} | Пароль: demo1234`}
                      className={`group flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all disabled:opacity-60 ${meta.cardClass}`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-sm ${meta.iconBgClass}`}
                      >
                        {ROLE_ICON[acc.role]}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-bold">{meta.label}</div>
                        <div className="truncate text-[10px] font-medium opacity-85">{acc.name}</div>
                        <div className="truncate font-mono text-[9px] text-slate-500">
                          {acc.email}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-[11px] leading-snug text-indigo-900">
              Новые учётные записи сотрудников регистрируются с базовой ролью{' '}
              <strong>«Сетевой инженер»</strong>. Администратор ИС может изменить роль и права доступа в разделе «Сотрудники и подразделения».
            </div>

            <div>
              <label htmlFor="reg-name" className="mb-1 block font-bold text-slate-700">
                Фамилия, Имя, Отчество <span className="text-rose-500">*</span>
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
                placeholder="Например: Сидоров Алексей Викторович"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-phone" className="mb-1 block font-bold text-slate-700">
                  Служебный телефон <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+7 (863) 200-00-00"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="mb-1 block font-bold text-slate-700">
                  Корпоративный Email <span className="text-rose-500">*</span>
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-dept" className="mb-1 block font-bold text-slate-700">
                  Подразделение / филиал МЭС <span className="text-rose-500">*</span>
                </label>
                <select
                  id="reg-dept"
                  name="department"
                  value={regDepartment}
                  onChange={(e) => setRegDepartment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-pos" className="mb-1 block font-bold text-slate-700">
                  Должность <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-pos"
                  name="position"
                  type="text"
                  required
                  value={regPosition}
                  onChange={(e) => setRegPosition(e.target.value)}
                  placeholder="Сетевой инженер"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-pass" className="mb-1 block font-bold text-slate-700">
                Пароль (минимум 6 символов) <span className="text-rose-500">*</span>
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
                  placeholder="Минимум 6 символов"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 pr-10 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  aria-pressed={showRegPass}
                  aria-label={showRegPass ? 'Скрыть пароль' : 'Показать пароль'}
                  onClick={() => setShowRegPass((v) => !v)}
                  className="absolute right-2.5 top-2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >
                  {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 font-bold text-white shadow-md shadow-emerald-200 transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              <span>{loading ? 'Регистрация...' : 'Зарегистрироваться и войти'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
