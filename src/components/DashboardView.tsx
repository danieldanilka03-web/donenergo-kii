'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  KeyRound,
  Radio,
  Server,
  Wrench,
} from 'lucide-react';
import {
  PRIORITY_META,
  ROLE_META,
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
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Добро пожаловать, {user.name.split(' ')[0]}
          </h2>
          <p className="text-xs text-slate-500">
            {ROLE_META[user.role].label} • {user.department}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenEmulator}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            <Radio className="h-3.5 w-3.5 text-blue-600" />
            <span>Мониторинг КЗС</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('tickets')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700"
          >
            <span>Заявки ({openTickets.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Airy KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Доступность каналов</span>
            <Server className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{avgUptime}%</div>
          <div className="mt-1 text-[11px] text-slate-400">
            {activeChannels.length} из {data.channels.length} в норме
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Активные инциденты</span>
            <Activity className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{openTickets.length}</div>
          <div className="mt-1 text-[11px] text-rose-600 font-medium">
            Критических (P1): {criticalCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Ключи СКЗИ (&le; 30 дн.)</span>
            <KeyRound className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{expiringSkzi.length}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            Всего на учёте: {data.skzi.length}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Плановые работы ТО</span>
            <Wrench className="h-4 w-4 text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{upcomingMaint.length}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            Объектов ЗОКИИ: {data.zokii.length}
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Channels Overview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Каналы связи и криптошлюзы</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('registry')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Все объекты →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data.channels.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenZokiiCard(ch.zokiiId)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-slate-50/80 px-2 -mx-2 rounded-lg"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      ch.status === 'active'
                        ? 'bg-emerald-500'
                        : ch.status === 'degraded'
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {ch.code} — {ch.zokiiName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {ch.cryptoGateway} • {ch.gatewayIp}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-medium text-slate-500 shrink-0">
                  {ch.status === 'down' ? 'Разрыв' : `${ch.latencyMs} мс`}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Active Tickets */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Активные заявки и инциденты</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('tickets')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Диспетчерская →
            </button>
          </div>

          <div className="space-y-2.5">
            {openTickets.slice(0, 4).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-semibold text-slate-700">{t.id}</span>
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${PRIORITY_META[t.priority].className}`}>
                      {t.priority}
                    </span>
                  </div>
                  <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                    {TICKET_STATUS_META[t.status].label}
                  </span>
                </div>
                <div className="mt-1.5 font-semibold text-slate-900">{t.title}</div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Исполнитель: {t.assigneeName} • SLA до {t.deadlineAt}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: SKZI Attention Strip (clean) */}
      {expiringSkzi.length > 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Сертификаты и ключи СКЗИ, требующие внимания
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('skzi')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Журнал СКЗИ →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {expiringSkzi.map((item) => {
              const d = daysUntil(item.certValidTo);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-slate-800">{item.inventoryNo}</span>
                    <span className={`text-[11px] font-semibold ${d < 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                      {d < 0 ? `Просрочен (${Math.abs(d)} дн.)` : `${d} дн.`}
                    </span>
                  </div>
                  <div className="mt-1 font-medium text-slate-900">{item.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    до {formatShortDate(item.certValidTo)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
