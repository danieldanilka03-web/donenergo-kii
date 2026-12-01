'use client';

import React from 'react';
import {
  Activity,
  ArrowUpRight,
  KeyRound,
  Radio,
  Shield,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  MAINTENANCE_STATUS_META,
  PRIORITY_META,
  ROLE_META,
  SEVERITY_META,
  TICKET_STATUS_META,
} from '@/lib/constants';
import { daysUntil, formatShortDate } from '@/lib/client-utils';
import type { AppDataset, UserPublic } from '@/types/domain';

interface DashboardViewProps {
  user: UserPublic;
  data: AppDataset;
  onSwitchTab: (tabId: string) => void;
  onOpenEmulator: () => void;
  onOpenZokiiCard: (zokiiId: string) => void;
}

export function DashboardView({
  user,
  data,
  onSwitchTab,
  onOpenEmulator,
  onOpenZokiiCard,
}: DashboardViewProps) {
  const activeChannels = data.channels.filter((c) => c.status === 'active');
  const avgUptime =
    data.channels.length > 0
      ? (
          data.channels.reduce((acc, c) => acc + Number(c.uptimePercent || 0), 0) /
          data.channels.length
        ).toFixed(2)
      : '100.00';

  const openTickets = data.tickets.filter((t) => t.status !== 'resolved');
  const criticalCount = openTickets.filter((t) => t.severity === 'critical' || t.priority === 'P1').length;
  const expiringSkzi = data.skzi.filter((s) => daysUntil(s.certValidTo) <= 30);
  const upcomingMaint = data.maintenance.filter((m) => m.status !== 'completed');

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Dark Command Telemetry Header Strip */}
      <section className="blueprint-grid rounded-xl border border-slate-800 p-5 text-white shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-teal-400">
              <span>{ROLE_META[user.role].label}</span>
              <span>•</span>
              <span>{user.department}</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">
              Оперативная обстановка по защищённым каналам КИИ
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenEmulator}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/40 bg-teal-500/15 px-3 py-1.5 text-xs font-bold text-teal-200 transition hover:bg-teal-500/25"
            >
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              <span>Стенд мониторинга</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab('tickets')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-teal-500"
            >
              <span>Диспетчерская ({openTickets.length})</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Telemetry Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="font-mono text-[10px] uppercase text-slate-400">Доступность КЗС</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-teal-400">{avgUptime}%</span>
              <span className="font-mono text-[11px] text-slate-400">
                {activeChannels.length}/{data.channels.length} штатно
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="font-mono text-[10px] uppercase text-slate-400">Открытые обращения</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{openTickets.length}</span>
              <span className="font-mono text-[11px] text-rose-400">
                P1 крит.: {criticalCount}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="font-mono text-[10px] uppercase text-slate-400">Ключи СКЗИ &le; 30 дн.</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-400">{expiringSkzi.length}</span>
              <span className="font-mono text-[11px] text-slate-400">
                из {data.skzi.length} ед.
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="font-mono text-[10px] uppercase text-slate-400">План ТО / смен ключей</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-black text-cyan-300">{upcomingMaint.length}</span>
              <span className="font-mono text-[11px] text-slate-400">
                {data.zokii.length} ЗОКИИ
              </span>
            </div>
          </div>
        </div>

        {/* Live Channel Pulse Strip */}
        <div>
          <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Пульс каналов связи (нажмите для открытия паспорта ЗОКИИ)
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 dark-scroll">
            {data.channels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenZokiiCard(ch.zokiiId)}
                className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                  ch.status === 'active'
                    ? 'border-slate-700 bg-slate-900/90 hover:border-teal-500/60'
                    : ch.status === 'degraded'
                    ? 'border-amber-500/50 bg-amber-950/40 hover:border-amber-400'
                    : 'border-rose-500/60 bg-rose-950/50 hover:border-rose-400'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    ch.status === 'active'
                      ? 'bg-emerald-400'
                      : ch.status === 'degraded'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-rose-500 animate-ping'
                  }`}
                />
                <span className="font-mono font-bold text-white">{ch.code}</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {ch.status === 'down' ? 'DOWN' : `${ch.latencyMs}ms`}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bento 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: ZOKII Matrix + Incidents Queue */}
        <div className="lg:col-span-8 space-y-5">
          {/* ZOKII Grid Matrix */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Shield className="h-4 w-4 text-teal-700" />
                Матрица значимых объектов КИИ
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('registry')}
                className="text-xs font-bold text-teal-700 hover:text-teal-900"
              >
                Полный реестр →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {data.zokii.map((z) => {
                const borderCls =
                  z.status === 'normal'
                    ? 'border-l-emerald-600'
                    : z.status === 'attention'
                    ? 'border-l-amber-500'
                    : 'border-l-rose-600';
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => onOpenZokiiCard(z.id)}
                    className={`group rounded-lg border border-zinc-200 border-l-4 ${borderCls} bg-zinc-50/50 p-3 text-left transition hover:bg-white hover:shadow-sm`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] font-bold text-teal-800">
                        {z.code}
                      </span>
                      <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                        {z.category}
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs font-bold text-slate-900 group-hover:text-teal-800">
                      {z.name}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span className="truncate pr-2">{z.branch}</span>
                      <strong className="font-mono text-slate-900">{z.availability}%</strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Incidents List */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Activity className="h-4 w-4 text-amber-600" />
                Очередь активных заявок и инцидентов
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('tickets')}
                className="text-xs font-bold text-teal-700 hover:text-teal-900"
              >
                Все обращения →
              </button>
            </div>

            <div className="space-y-2.5">
              {openTickets.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className={`rounded-lg border border-zinc-200 border-l-4 ${SEVERITY_META[t.severity].borderClass} bg-white p-3 text-xs`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-teal-800">{t.id}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_META[t.priority].className}`}>
                        {t.priority}
                      </span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                        {TICKET_STATUS_META[t.status].label}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">SLA до {t.deadlineAt}</span>
                  </div>
                  <div className="mt-1 font-bold text-slate-900">{t.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {t.zokiiName} • Исполнитель: <strong className="text-slate-700">{t.assigneeName}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 cols: SKZI Radar + Terminal Log Feed + Maintenance */}
        <div className="lg:col-span-4 space-y-5">
          {/* SKZI Key Expiry Radar */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-teal-700" />
                Радар сроков СКЗИ
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('skzi')}
                className="text-xs font-bold text-teal-700"
              >
                Журнал →
              </button>
            </div>
            <div className="space-y-2.5">
              {expiringSkzi.length === 0 ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  Все ключи СКЗИ актуальны.
                </div>
              ) : (
                expiringSkzi.map((item) => {
                  const d = daysUntil(item.certValidTo);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-3 text-xs ${
                        d < 0
                          ? 'border-rose-200 bg-rose-50/70'
                          : 'border-amber-200 bg-amber-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="font-mono text-slate-900">{item.inventoryNo}</span>
                        <span className={d < 0 ? 'text-rose-700' : 'text-amber-800'}>
                          {d < 0 ? `Истёк ${Math.abs(d)} дн.` : `${d} дн.`}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold text-slate-800">{item.name}</div>
                      <div className="mt-0.5 text-[10px] text-slate-500">{item.zokiiName}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Maintenance Schedule Compact */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Wrench className="h-4 w-4 text-slate-700" />
                Регламент и смена ключей
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('maintenance')}
                className="text-xs font-bold text-teal-700"
              >
                График →
              </button>
            </div>
            <div className="space-y-2">
              {upcomingMaint.slice(0, 3).map((m) => (
                <div key={m.id} className="rounded-lg border border-zinc-200 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-teal-800">
                      {formatShortDate(m.scheduledDate)}
                    </span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${MAINTENANCE_STATUS_META[m.status].className}`}>
                      {MAINTENANCE_STATUS_META[m.status].label}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{m.title}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Dark Terminal Monitoring Stream */}
          <div className="rounded-xl border border-slate-800 bg-[#0c1218] p-4 text-zinc-200 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-teal-400">
                <Terminal className="h-3.5 w-3.5" />
                Поток телеметрии КЗС
              </h3>
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              {data.monitoring_logs.slice(-4).reverse().map((log) => (
                <div
                  key={log.id}
                  className="rounded-md border border-slate-800 bg-slate-950/70 p-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-teal-300">{log.channelCode}</span>
                    <span className={log.isAlarm ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                      {log.tunnelState}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-300">{log.details}</div>
                  <div className="mt-1 text-[9px] text-slate-500">{log.at}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
