'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Database,
  LogOut,
  Network,
  Radio,
} from 'lucide-react';
import { ROLE_META, ROLE_TABS } from '@/lib/constants';
import { getInitials } from '@/lib/client-utils';
import type {
  AppDataset,
  Department,
  MaintenanceTask,
  SecureChannel,
  SkziAsset,
  Ticket,
  UserPublic,
  UserRole,
  ZokiiObject,
} from '@/types/domain';
import { AnalyticsView } from './AnalyticsView';
import { AuthScreen } from './AuthScreen';
import { DashboardView } from './DashboardView';
import { MaintenanceView } from './MaintenanceView';
import { MonitoringModal } from './MonitoringModal';
import { RegistryView } from './RegistryView';
import { SkziView } from './SkziView';
import { TicketsView } from './TicketsView';
import { UsersView } from './UsersView';
import { ZokiiCardModal } from './ZokiiCardModal';

type ToastItem = { id: number; message: string; type: 'success' | 'warning' | 'info' };

const EMPTY_DATASET: AppDataset = {
  users: [],
  departments: [],
  zokii: [],
  channels: [],
  skzi: [],
  tickets: [],
  maintenance: [],
  notifications: [],
  monitoring_logs: [],
};

export function AppShell() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [data, setData] = useState<AppDataset & { dbMode?: string }>(EMPTY_DATASET);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedZokiiId, setSelectedZokiiId] = useState<string | null>(null);
  const [emulatorOpen, setEmulatorOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback(
    (message: string, type: 'success' | 'warning' | 'info' = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const loadData = useCallback(async () => {
    const res = await fetch('/api/data', { credentials: 'same-origin' });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Не удалось загрузить данные');
    }
    const json = (await res.json()) as AppDataset & { dbMode?: string };
    setData(json);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/auth?action=me', { credentials: 'same-origin' });
        if (res.ok) {
          const json = (await res.json()) as { user: UserPublic };
          if (active && json.user) {
            setUser(json.user);
            await loadData();
          }
        }
      } catch {
        // Not logged in yet
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  // Periodic background sync every 45s (same pattern as stopcontrol)
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      if (!document.hidden) {
        loadData().catch(() => {});
      }
    }, 45_000);
    return () => clearInterval(timer);
  }, [user, loadData]);

  const handleAuthenticated = async (authUser: UserPublic) => {
    setUser(authUser);
    const tabs = ROLE_TABS[authUser.role];
    setActiveTab(tabs[0]?.id || 'dashboard');
    await loadData();
    notify(`Выполнен вход: ${authUser.name} (${ROLE_META[authUser.role].label})`, 'success');
  };

  const handleLogout = async () => {
    await fetch('/api/auth?action=logout', { method: 'POST', credentials: 'same-origin' }).catch(
      () => {}
    );
    setUser(null);
    setData(EMPTY_DATASET);
    setBellOpen(false);
    notify('Вы вышли из системы', 'info');
  };

  async function saveCollection<K extends keyof AppDataset>(key: K, nextValue: AppDataset[K]) {
    setData((prev) => ({ ...prev, [key]: nextValue }));
    try {
      const res = await fetch(`/api/data?key=${key}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextValue),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: AppDataset[K];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Ошибка сохранения');
      if (json.data) {
        setData((prev) => ({ ...prev, [key]: json.data }));
      }
      notify('Изменения сохранены', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка сервера', 'warning');
      await loadData().catch(() => {});
    }
  }

  const handlePatchUser = async (
    id: string,
    patch: { role?: UserRole; active?: boolean; department?: string }
  ) => {
    try {
      const res = await fetch('/api/data', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Ошибка обновления пользователя');
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
      }));
      notify('Учётная запись обновлена', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка', 'warning');
    }
  };

  const markNotificationsRead = async () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    await fetch('/api/data?action=read', {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => {});
  };

  if (booting) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-center space-y-2">
          <Network className="mx-auto h-10 w-10 animate-pulse text-indigo-400" />
          <div className="text-sm font-bold">Загрузка ИС АО «Донэнерго» КИИ-Связь...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} onNotify={notify} />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const roleTabs = ROLE_TABS[user.role];
  const currentTab = roleTabs.some((t) => t.id === activeTab) ? activeTab : roleTabs[0].id;
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const selectedZokii = data.zokii.find((z) => z.id === selectedZokiiId) || null;
  const roleMeta = ROLE_META[user.role];

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-700 to-blue-500 text-white shadow-md shadow-indigo-100">
              <Network className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  ДонЭнерго КИИ-Связь
                </span>
                <span className="hidden sm:inline-block rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-indigo-700">
                  ЗОКИИ • СКЗИ
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-500">
                Управление защищёнными каналами связи АО «Донэнерго»
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            {data.dbMode ? (
              <span
                title={
                  data.dbMode === 'neon'
                    ? 'Подключена БД Neon Postgres'
                    : 'Локальный режим без DATABASE_URL'
                }
                className="hidden lg:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600"
              >
                <Database className="h-3 w-3 text-emerald-600" />
                {data.dbMode === 'neon' ? 'Neon Postgres' : 'Dev Memory'}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => setEmulatorOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
            >
              <Radio className="h-3.5 w-3.5 text-indigo-600 animate-pulse" />
              <span className="hidden sm:inline">Мониторинг КЗС</span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Уведомления"
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Уведомления о событиях ({data.notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={markNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Прочитать все
                    </button>
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto custom-scroll">
                    {data.notifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400">
                        Уведомлений пока нет
                      </div>
                    ) : (
                      data.notifications
                        .slice()
                        .reverse()
                        .map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (n.linkTab) setActiveTab(n.linkTab);
                              setBellOpen(false);
                            }}
                            className={`w-full rounded-xl border p-2.5 text-left text-xs transition hover:bg-slate-50 ${
                              n.read
                                ? 'border-slate-100 bg-white opacity-75'
                                : n.level === 'critical'
                                ? 'border-rose-200 bg-rose-50/70'
                                : 'border-amber-200 bg-amber-50/70'
                            }`}
                          >
                            <div className="font-bold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-600">{n.text}</div>
                            <div className="mt-1 text-[10px] text-slate-400">{n.at}</div>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* User Badge */}
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 pl-2 pr-3 py-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-700 to-blue-500 text-xs font-bold text-white">
                {getInitials(user.name)}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-bold text-slate-900 leading-tight">{user.name}</div>
                <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                  {user.department}
                </div>
              </div>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${roleMeta.badgeClass}`}>
                {roleMeta.shortLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Выйти из учётной записи"
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Выйти</span>
            </button>
          </div>
        </div>

        {/* Role Navigation Bar */}
        <nav aria-label="Разделы системы" className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 py-1.5 custom-scroll">
            {roleTabs.map((t) => {
              const active = currentTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        {currentTab === 'dashboard' ? (
          <DashboardView
            user={user}
            data={data}
            onSwitchTab={setActiveTab}
            onOpenEmulator={() => setEmulatorOpen(true)}
            onOpenZokiiCard={(id) => setSelectedZokiiId(id)}
          />
        ) : null}

        {currentTab === 'registry' ? (
          <RegistryView
            user={user}
            zokii={data.zokii}
            channels={data.channels}
            users={data.users}
            onSaveZokii={(next: ZokiiObject[]) => saveCollection('zokii', next)}
            onSaveChannels={(next: SecureChannel[]) => saveCollection('channels', next)}
            onOpenCard={(id) => setSelectedZokiiId(id)}
          />
        ) : null}

        {currentTab === 'skzi' ? (
          <SkziView
            user={user}
            skzi={data.skzi}
            zokii={data.zokii}
            onSaveSkzi={(next: SkziAsset[]) => saveCollection('skzi', next)}
            onNotify={notify}
          />
        ) : null}

        {currentTab === 'tickets' ? (
          <TicketsView
            user={user}
            tickets={data.tickets}
            zokii={data.zokii}
            channels={data.channels}
            users={data.users}
            onSaveTickets={(next: Ticket[]) => saveCollection('tickets', next)}
          />
        ) : null}

        {currentTab === 'maintenance' ? (
          <MaintenanceView
            user={user}
            maintenance={data.maintenance}
            zokii={data.zokii}
            users={data.users}
            onSaveMaintenance={(next: MaintenanceTask[]) => saveCollection('maintenance', next)}
          />
        ) : null}

        {currentTab === 'analytics' ? <AnalyticsView data={data} /> : null}

        {currentTab === 'users' ? (
          <UsersView
            currentUser={user}
            users={data.users}
            departments={data.departments}
            onPatchUser={handlePatchUser}
            onSaveDepartments={(next: Department[]) => saveCollection('departments', next)}
          />
        ) : null}
      </main>

      <ZokiiCardModal
        zokii={selectedZokii}
        channels={data.channels}
        skzi={data.skzi}
        tickets={data.tickets}
        maintenance={data.maintenance}
        onClose={() => setSelectedZokiiId(null)}
      />

      <MonitoringModal
        open={emulatorOpen}
        onClose={() => setEmulatorOpen(false)}
        channels={data.channels}
        logs={data.monitoring_logs}
        onTriggerCompleted={loadData}
        onNotify={notify}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}

function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-md ${
            t.type === 'success'
              ? 'border-emerald-300 bg-emerald-950/90 text-emerald-100'
              : t.type === 'warning'
              ? 'border-amber-300 bg-amber-950/90 text-amber-100'
              : 'border-slate-700 bg-slate-900/90 text-slate-100'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
