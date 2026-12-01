'use client';

import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Radio,
  Server,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  MAINTENANCE_STATUS_META,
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
  const activeChannels = data.channels.filter((c) => c.status === 'active').length;
  const problemChannels = data.channels.filter((c) => c.status !== 'active');
  const avgUptime =
    data.channels.length > 0
      ? (
          data.channels.reduce((acc, c) => acc + Number(c.uptimePercent || 0), 0) /
          data.channels.length
        ).toFixed(2)
      : '100.00';

  const openTickets = data.tickets.filter((t) => t.status !== 'resolved');
  const criticalTickets = openTickets.filter((t) => t.severity === 'critical' || t.priority === 'P1');
  const expiringSkzi = data.skzi.filter((s) => daysUntil(s.certValidTo) <= 30);
  const upcomingMaint = data.maintenance.filter((m) => m.status !== 'completed');

  const roleMeta = ROLE_META[user.role];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Role Welcome Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}>
              {roleMeta.label}
            </span>
            <span className="text-xs text-slate-500">{user.department}</span>
          </div>
          <h2 className="mt-1.5 text-lg font-bold text-slate-900">
            Оперативная сводка защищённой связи КИИ — {user.name}
          </h2>
          <p className="text-xs text-slate-500">{roleMeta.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenEmulator}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Radio className="h-4 w-4 animate-pulse text-indigo-600" />
            <span>Сигналы мониторинга КЗС</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchTab('tickets')}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <span>Перейти к заявкам</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Каналы КЗС в норме</span>
            <Server className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">
            {activeChannels} <span className="text-sm font-semibold text-slate-400">/ {data.channels.length}</span>
          </div>
          <div className="mt-1 text-[11px] font-medium text-emerald-700">
            Средняя доступность: {avgUptime}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Активные инциденты / заявки</span>
            <Activity className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">{openTickets.length}</div>
          <div className="mt-1 text-[11px] font-semibold text-rose-600">
            Критических (P1): {criticalTickets.length}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Ключи и сертификаты СКЗИ</span>
            <KeyRound className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">{expiringSkzi.length}</div>
          <div className="mt-1 text-[11px] font-medium text-amber-700">
            Требуют замены / продления (&le; 30 дн.)
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Регламентное ТО и смена ключей</span>
            <Wrench className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">{upcomingMaint.length}</div>
          <div className="mt-1 text-[11px] font-medium text-slate-500">
            Объектов ЗОКИИ на контроле: {data.zokii.length}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 cols: Problem channels & Active tickets */}
        <div className="lg:col-span-2 space-y-5">
          {/* Problem Channels */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                Состояние защищённых каналов связи с отклонениями
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('registry')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                Весь реестр →
              </button>
            </div>

            {problemChannels.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                Все защищённые каналы связи и криптошлюзы АО «Донэнерго» работают в штатном режиме.
              </div>
            ) : (
              <div className="space-y-2.5">
                {problemChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      ch.status === 'down'
                        ? 'border-rose-200 bg-rose-50/70'
                        : 'border-amber-200 bg-amber-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <span className="font-mono text-indigo-700">{ch.code}</span>
                        <span className="truncate">{ch.name}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-600">
                        {ch.zokiiName} • {ch.cryptoGateway} ({ch.gatewayIp})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ch.status === 'down'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {ch.status === 'down' ? 'Авария / разрыв' : `Деградация (${ch.latencyMs} мс)`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenZokiiCard(ch.zokiiId)}
                        className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Карточка
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Active Tickets */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Очередь активных заявок и инцидентов
              </h3>
              <button
                type="button"
                onClick={() => onSwitchTab('tickets')}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
              >
                Открыть диспетчерскую →
              </button>
            </div>

            <div className="space-y-2.5">
              {openTickets.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono font-bold text-indigo-700">{t.id}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${PRIORITY_META[t.priority].className}`}>
                        {t.priority}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                        {TICKET_STATUS_META[t.status].label}
                      </span>
                      <span className="text-slate-400">• SLA до {t.deadlineAt}</span>
                    </div>
                    <div className="mt-1 truncate text-xs font-bold text-slate-900">{t.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {t.zokiiName} • Исполнитель: <strong>{t.assigneeName}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Expiring SKZI + Upcoming Maintenance + Monitoring Logs */}
        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Контроль сроков СКЗИ</h3>
              <button
                type="button"
                onClick={() => onSwitchTab('skzi')}
                className="text-xs font-bold text-indigo-600"
              >
                Все СКЗИ →
              </button>
            </div>
            <div className="space-y-2">
              {expiringSkzi.length === 0 ? (
                <p className="text-xs text-slate-400">Просроченных и истекающих ключей нет.</p>
              ) : (
                expiringSkzi.map((item) => {
                  const d = daysUntil(item.certValidTo);
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-3 text-xs ${
                        d < 0
                          ? 'border-rose-200 bg-rose-50/70'
                          : 'border-amber-200 bg-amber-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="font-mono text-slate-800">{item.inventoryNo}</span>
                        <span className={d < 0 ? 'text-rose-700' : 'text-amber-800'}>
                          {d < 0 ? `Просрочен ${Math.abs(d)} дн.` : `Осталось ${d} дн.`}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold text-slate-900">{item.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-600">{item.zokiiName}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ближайшие работы ТО</h3>
              <button
                type="button"
                onClick={() => onSwitchTab('maintenance')}
                className="text-xs font-bold text-indigo-600"
              >
                План →
              </button>
            </div>
            <div className="space-y-2">
              {upcomingMaint.slice(0, 3).map((m) => (
                <div key={m.id} className="rounded-2xl border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-700">
                      {formatShortDate(m.scheduledDate)}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${MAINTENANCE_STATUS_META[m.status].className}`}>
                      {MAINTENANCE_STATUS_META[m.status].label}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-900">{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">Отв.: {m.responsibleName}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-bold text-slate-900">Последние события мониторинга</h3>
            <div className="space-y-2">
              {data.monitoring_logs.slice(-4).reverse().map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-[11px]">
                  <div className="flex items-center justify-between font-bold">
                    <span className="font-mono text-indigo-700">{log.channelCode}</span>
                    <span className={log.isAlarm ? 'text-rose-600' : 'text-emerald-600'}>
                      {log.tunnelState}
                    </span>
                  </div>
                  <div className="mt-0.5 text-slate-700">{log.details}</div>
                  <div className="mt-0.5 text-[10px] text-slate-400">{log.at}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
