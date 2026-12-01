'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCheck,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Server,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ROLE_META, ROLE_TABS } from '@/lib/constants';
import { daysUntil, getInitials } from '@/lib/client-utils';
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

const TAB_ICON: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4" />,
  registry: <Server className="h-4 w-4" />,
  tickets: <Activity className="h-4 w-4" />,
  skzi: <KeyRound className="h-4 w-4" />,
  maintenance: <CalendarClock className="h-4 w-4" />,
  analytics: <BarChart3 className="h-4 w-4" />,
  users: <Users className="h-4 w-4" />,
};

export function AppShell() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [data, setData] = useState<AppDataset & { dbMode?: string }>(EMPTY_DATASET);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedZokiiId, setSelectedZokiiId] = useState<string | null>(null);
  const [emulatorOpen, setEmulatorOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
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
    notify(`Выполнен вход: ${authUser.name}`, 'success');
  };

  const handleLogout = async () => {
    await fetch('/api/auth?action=logout', { method: 'POST', credentials: 'same-origin' }).catch(
      () => {}
    );
    setUser(null);
    setData(EMPTY_DATASET);
    setBellOpen(false);
    setMobileNavOpen(false);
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <div className="text-center space-y-2">
          <ShieldCheck className="mx-auto h-8 w-8 animate-pulse text-blue-600" />
          <div className="text-xs font-medium">Загрузка системы...</div>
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
  const currentTabLabel = roleTabs.find((t) => t.id === currentTab)?.label || 'Обзор';
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const selectedZokii = data.zokii.find((z) => z.id === selectedZokiiId) || null;
  const roleMeta = ROLE_META[user.role];

  const openTicketsCount = data.tickets.filter((t) => t.status !== 'resolved').length;
  const expiringSkziCount = data.skzi.filter((s) => daysUntil(s.certValidTo) <= 30).length;

  const badgeByTab: Record<string, number | undefined> = {
    tickets: openTicketsCount || undefined,
    skzi: expiringSkziCount || undefined,
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-slate-700">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab('dashboard');
            setMobileNavOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 leading-tight">
              ДонЭнерго КИИ
            </div>
            <div className="text-[11px] text-slate-400">Контроль каналов связи</div>
          </div>
        </button>
        <button
          type="button"
          aria-label="Закрыть меню"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Навигация по модулям" className="flex-1 space-y-1 overflow-y-auto px-3 py-4 custom-scroll">
        {roleTabs.map((t) => {
          const active = currentTab === t.id;
          const count = badgeByTab[t.id];
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setMobileNavOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className={active ? 'text-blue-600' : 'text-slate-400'}>
                  {TAB_ICON[t.id]}
                </span>
                <span className="truncate">{t.label}</span>
              </span>
              {count ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile & Logout */}
      <div className="space-y-3 border-t border-slate-100 p-3">
        <button
          type="button"
          onClick={() => {
            setEmulatorOpen(true);
            setMobileNavOpen(false);
          }}
          className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50/50"
        >
          <Radio className="h-4 w-4 text-blue-600 shrink-0" />
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-900">Мониторинг КЗС</div>
            <div className="text-[10px] text-slate-400">
              {data.channels.filter((c) => c.status === 'active').length} из {data.channels.length} активны
            </div>
          </div>
        </button>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-slate-900">{user.name}</div>
              <div className="truncate text-[10px] text-slate-500">{roleMeta.label}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Выйти</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Desktop Clean White Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200/80 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Открыть меню"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-sm font-bold text-slate-900">{currentTabLabel}</h1>
          </div>

          <div className="flex items-center gap-3">
            {data.dbMode ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {data.dbMode === 'neon' ? 'Neon Postgres' : 'Локальная БД'}
              </span>
            ) : null}

            {/* Notification Bell */}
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
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Уведомления ({data.notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={markNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Прочитать все
                    </button>
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto custom-scroll">
                    {data.notifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400">
                        Уведомлений нет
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
                                ? 'border-slate-100 bg-white opacity-70'
                                : n.level === 'critical'
                                ? 'border-rose-200 bg-rose-50/60'
                                : 'border-amber-200 bg-amber-50/60'
                            }`}
                          >
                            <div className="font-semibold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-600">{n.text}</div>
                            <div className="mt-1 text-[10px] text-slate-400">{n.at}</div>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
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
              skzi={data.skzi}
              tickets={data.tickets}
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
      </div>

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
    <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg bg-white ${
            t.type === 'success'
              ? 'border-emerald-200 text-emerald-800'
              : t.type === 'warning'
              ? 'border-amber-200 text-amber-800'
              : 'border-slate-200 text-slate-800'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
