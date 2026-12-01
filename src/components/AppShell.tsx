'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarClock,
  CheckCheck,
  Database,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Server,
  Users,
  X,
  Zap,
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
    notify(`Выполнен вход: ${authUser.name} (${ROLE_META[authUser.role].label})`, 'success');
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
      <div className="blueprint-grid flex min-h-screen items-center justify-center text-white">
        <div className="text-center space-y-2.5">
          <Zap className="mx-auto h-9 w-9 animate-pulse text-teal-400" />
          <div className="font-mono text-xs uppercase tracking-widest text-teal-300">
            Инициализация контура ДонЭнерго КИИ-Связь...
          </div>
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
  const currentTabLabel = roleTabs.find((t) => t.id === currentTab)?.label || 'Сводка';
  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const selectedZokii = data.zokii.find((z) => z.id === selectedZokiiId) || null;
  const roleMeta = ROLE_META[user.role];

  const openTicketsCount = data.tickets.filter((t) => t.status !== 'resolved').length;
  const expiringSkziCount = data.skzi.filter((s) => daysUntil(s.certValidTo) <= 30).length;
  const pendingMaintCount = data.maintenance.filter((m) => m.status !== 'completed').length;

  const badgeByTab: Record<string, number | undefined> = {
    tickets: openTicketsCount || undefined,
    skzi: expiringSkziCount || undefined,
    maintenance: pendingMaintCount || undefined,
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0c1218] text-zinc-100">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-4">
        <button
          type="button"
          onClick={() => {
            setActiveTab('dashboard');
            setMobileNavOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-teal-400/40 bg-teal-500/15 text-teal-300">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white leading-none">
              ДонЭнерго КИИ
            </div>
            <div className="mt-1 font-mono text-[9px] uppercase tracking-widest text-teal-400">
              ЗАЩИЩЁННАЯ СВЯЗЬ
            </div>
          </div>
        </button>
        <button
          type="button"
          aria-label="Закрыть меню"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Навигация по модулям" className="flex-1 space-y-1 overflow-y-auto px-3 py-4 dark-scroll">
        <div className="px-2 pb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Модули системы
        </div>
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
              className={`flex w-full items-center justify-between gap-2 rounded-lg border-l-2 px-3 py-2.5 text-left text-xs font-semibold transition ${
                active
                  ? 'border-teal-400 bg-teal-500/15 text-teal-200'
                  : 'border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className={active ? 'text-teal-300' : 'text-slate-400'}>
                  {TAB_ICON[t.id]}
                </span>
                <span className="truncate">{t.label}</span>
              </span>
              {count ? (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    t.id === 'skzi' || t.id === 'tickets'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Bottom Dock: Telemetry Stand & User Card */}
      <div className="space-y-3 border-t border-slate-800/90 p-3">
        <button
          type="button"
          onClick={() => {
            setEmulatorOpen(true);
            setMobileNavOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-2.5 text-left transition hover:bg-teal-500/20"
        >
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-teal-400 animate-pulse" />
            <div>
              <div className="text-xs font-bold text-teal-200">Стенд мониторинга КЗС</div>
              <div className="font-mono text-[10px] text-teal-400/80">
                {data.channels.filter((c) => c.status === 'active').length}/{data.channels.length} каналов OK
              </div>
            </div>
          </div>
        </button>

        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-600 text-xs font-bold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-white">{user.name}</div>
              <div className="truncate text-[10px] text-slate-400">{user.department}</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
            <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${roleMeta.badgeClass}`}>
              {roleMeta.shortLabel}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Выход</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-zinc-100 text-slate-800">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Right Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Slim Top Utility Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Открыть меню"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-2 text-slate-700 hover:bg-zinc-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline font-mono text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  АО «Донэнерго»
                </span>
                <span className="hidden sm:inline text-zinc-300">/</span>
                <h1 className="truncate text-sm font-bold text-slate-900">{currentTabLabel}</h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {data.dbMode ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-600">
                <Database className="h-3 w-3 text-teal-600" />
                {data.dbMode === 'neon' ? 'Neon Postgres' : 'Dev Memory'}
              </span>
            ) : null}

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Уведомления"
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded-lg border border-zinc-200 bg-zinc-50 p-2 text-slate-700 hover:bg-zinc-100"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute right-0 top-full z-40 mt-2 w-80 sm:w-96 rounded-xl border border-zinc-200 bg-white p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between border-b border-zinc-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">
                      Журнал уведомлений ({data.notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={markNotificationsRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900"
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
                            className={`w-full rounded-lg border p-2.5 text-left text-xs transition hover:bg-zinc-50 ${
                              n.read
                                ? 'border-zinc-100 bg-white opacity-75'
                                : n.level === 'critical'
                                ? 'border-rose-200 bg-rose-50/70'
                                : 'border-amber-200 bg-amber-50/70'
                            }`}
                          >
                            <div className="font-bold text-slate-900">{n.title}</div>
                            <div className="mt-0.5 text-[11px] text-slate-600">{n.text}</div>
                            <div className="mt-1 font-mono text-[10px] text-slate-400">{n.at}</div>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6">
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
          className={`rounded-lg border px-4 py-3 text-xs font-bold shadow-xl backdrop-blur-md ${
            t.type === 'success'
              ? 'border-teal-400/50 bg-[#0c1218]/95 text-teal-200'
              : t.type === 'warning'
              ? 'border-amber-400/50 bg-[#0c1218]/95 text-amber-200'
              : 'border-slate-700 bg-[#0c1218]/95 text-zinc-100'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
