'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Radio,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wrench,
  Zap,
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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Command Blueprint Panel */}
      <section className="blueprint-grid lg:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-12 text-zinc-100 border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-teal-400/40 bg-teal-500/15 text-teal-300">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-wide text-white">
                  АО «ДОНЭНЕРГО»
                </div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-teal-400">
                  КИИ-СВЯЗЬ • КОНТУР 187-ФЗ
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ЦУС МОНИТОРИНГ АКТИВЕН</span>
            </div>
          </div>

          <div className="max-w-xl space-y-3 pt-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Оперативное управление защищёнными каналами связи ЗОКИИ
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Единое рабочее пространство службы информационной безопасности, дежурных операторов ЦУС, сетевых инженеров и руководства для контроля криптошлюзов, СКЗИ, инцидентов и SLA.
            </p>
          </div>

          {/* Live Topology Schematic */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 backdrop-blur-xs">
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span>Архитектура защищённого контура КЗС</span>
              <span className="text-teal-400">ГОСТ Р 34.12-2015 / IPsec</span>
            </div>
            <svg
              viewBox="0 0 680 118"
              className="w-full h-auto"
              role="img"
              aria-label="Схема защищённого канала связи между подстанциями и ЦУС"
            >
              <line x1="168" y1="59" x2="255" y2="59" stroke="#334155" strokeWidth="2.5" />
              <line x1="425" y1="59" x2="512" y2="59" stroke="#14b8a6" strokeWidth="2.5" strokeDasharray="6 4" />

              <rect x="8" y="20" width="160" height="78" rx="8" fill="#111827" stroke="#334155" />
              <text x="88" y="45" textAnchor="middle" fill="#2dd4bf" fontSize="10" fontWeight="700">
                ОБЪЕКТЫ ЗОКИИ
              </text>
              <text x="88" y="64" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                ПС 110/35 кВ • РЗА
              </text>
              <text x="88" y="82" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Телемеханика / АСДУ
              </text>

              <rect x="255" y="20" width="170" height="78" rx="8" fill="#042f2e" stroke="#14b8a6" />
              <text x="340" y="45" textAnchor="middle" fill="#5eead4" fontSize="10" fontWeight="700">
                СКЗИ / КРИПТОШЛЮЗ
              </text>
              <text x="340" y="64" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                ViPNet • Континент
              </text>
              <text x="340" y="82" textAnchor="middle" fill="#99f6e4" fontSize="9.5">
                Сертификаты • Токены
              </text>

              <rect x="512" y="20" width="160" height="78" rx="8" fill="#111827" stroke="#334155" />
              <text x="592" y="45" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="700">
                ЦУС ДОНЭНЕРГО
              </text>
              <text x="592" y="64" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                SCADA • Контроль SLA
              </text>
              <text x="592" y="82" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                Инциденты и отчёты
              </text>
            </svg>
          </div>
        </div>

        {/* Bottom Demo Accounts Rail */}
        <div className="mt-8 border-t border-slate-800/90 pt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal-400">
              Демо-доступ для проверки ролевой модели (1 клик)
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Пароль: <strong className="text-white">demo1234</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const meta = ROLE_META[acc.role];
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(acc.email)}
                  className={`group flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition disabled:opacity-60 ${meta.darkCardClass}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${meta.iconBgClass}`}
                  >
                    {ROLE_ICON[acc.role]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-white">{meta.label}</div>
                    <div className="truncate text-[10px] text-slate-300">{acc.name}</div>
                    <div className="truncate font-mono text-[9px] text-slate-400">{acc.email}</div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-300" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right Form Panel */}
      <section className="lg:col-span-5 flex flex-col justify-center bg-zinc-50 px-6 py-10 sm:px-10 lg:px-12">
        <div className="mx-auto w-full max-w-md space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
              <Radio className="h-3.5 w-3.5" />
              <span>Единая точка входа персонала</span>
            </div>
            <h2 className="mt-3 text-xl font-bold text-slate-900">
              {tab === 'login' ? 'Вход в систему КИИ-Связь' : 'Регистрация сотрудника'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {tab === 'login'
                ? 'Введите корпоративные учётные данные или выберите демонстрационную роль слева'
                : 'Создайте учётную запись инженера с привязкой к подразделению АО «Донэнерго»'}
            </p>
          </div>

          {/* Segmented Mode Toggle */}
          <div
            role="tablist"
            aria-label="Режим входа"
            className="grid grid-cols-2 rounded-lg border border-zinc-200 bg-zinc-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              onClick={() => setTab('login')}
              className={`rounded-md py-2 text-xs font-bold transition ${
                tab === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Авторизация
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              onClick={() => setTab('register')}
              className={`rounded-md py-2 text-xs font-bold transition ${
                tab === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Регистрация
            </button>
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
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
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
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
                    className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-9 pr-10 text-xs outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    aria-pressed={showLoginPass}
                    aria-label={showLoginPass ? 'Скрыть пароль' : 'Показать пароль'}
                    onClick={() => setShowLoginPass((v) => !v)}
                    className="absolute right-2.5 top-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
              >
                <span>{loading ? 'Выполняется вход...' : 'Войти в рабочее пространство'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs">
              <div className="rounded-lg border border-teal-200 bg-teal-50/80 p-3 text-[11px] text-teal-900">
                После регистрации назначается роль <strong>«Сетевой инженер»</strong>. Расширение прав выполняется администратором в разделе «Персонал и филиалы».
              </div>

              <div>
                <label htmlFor="reg-name" className="mb-1 block font-bold text-slate-700">
                  ФИО сотрудника <span className="text-rose-500">*</span>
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
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-phone" className="mb-1 block font-bold text-slate-700">
                    Телефон <span className="text-rose-500">*</span>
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
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div>
                  <label htmlFor="reg-email" className="mb-1 block font-bold text-slate-700">
                    Email <span className="text-rose-500">*</span>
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
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-dept" className="mb-1 block font-bold text-slate-700">
                    Филиал МЭС <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="reg-dept"
                    name="department"
                    value={regDepartment}
                    onChange={(e) => setRegDepartment(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-medium outline-none focus:border-teal-600"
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
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-pass" className="mb-1 block font-bold text-slate-700">
                  Пароль (от 6 символов) <span className="text-rose-500">*</span>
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
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 pr-10 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    aria-pressed={showRegPass}
                    aria-label={showRegPass ? 'Скрыть пароль' : 'Показать пароль'}
                    onClick={() => setShowRegPass((v) => !v)}
                    className="absolute right-2.5 top-2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showRegPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                <span>{loading ? 'Создание профиля...' : 'Зарегистрироваться и войти'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
