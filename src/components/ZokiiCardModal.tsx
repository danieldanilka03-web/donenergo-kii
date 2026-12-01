'use client';

import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  History,
  KeyRound,
  Network,
  Shield,
  Wrench,
} from 'lucide-react';
import {
  MAINTENANCE_STATUS_META,
  SKZI_KEY_STATUS_META,
  TICKET_STATUS_META,
  WORK_TYPE_LABELS,
} from '@/lib/constants';
import { daysUntil, formatShortDate } from '@/lib/client-utils';
import type {
  MaintenanceTask,
  SecureChannel,
  SkziAsset,
  Ticket,
  ZokiiObject,
} from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface ZokiiCardModalProps {
  zokii: ZokiiObject | null;
  channels: SecureChannel[];
  skzi: SkziAsset[];
  tickets: Ticket[];
  maintenance: MaintenanceTask[];
  onClose: () => void;
}

export function ZokiiCardModal({
  zokii,
  channels,
  skzi,
  tickets,
  maintenance,
  onClose,
}: ZokiiCardModalProps) {
  const [tab, setTab] = useState<'passport' | 'scheme' | 'keys' | 'history'>('passport');

  if (!zokii) return null;

  const objChannels = channels.filter((c) => c.zokiiId === zokii.id);
  const objSkzi = skzi.filter((s) => s.zokiiId === zokii.id);
  const objTickets = tickets.filter((t) => t.zokiiId === zokii.id);
  const objMaint = maintenance.filter((m) => m.zokiiId === zokii.id);
  const primaryChannel = objChannels[0];

  const statusLabel =
    zokii.status === 'normal'
      ? 'Штатно'
      : zokii.status === 'attention'
      ? 'Требует внимания'
      : 'Критический сбой';
  const statusBadge =
    zokii.status === 'normal'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : zokii.status === 'attention'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-rose-50 text-rose-800 border-rose-200';

  return (
    <ModalDialog
      open={Boolean(zokii)}
      onClose={onClose}
      title={`Электронная карточка ${zokii.code}`}
      subtitle={`${zokii.name} • ${zokii.branch}`}
      maxWidthClass="w-full max-w-4xl"
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded border px-2 py-0.5 font-bold ${statusBadge}`}>
              {statusLabel}
            </span>
            <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-bold text-blue-700">
              {zokii.category}
            </span>
            <span className="text-slate-500">
              Доступность: <strong className="font-mono text-slate-900">{zokii.availability}%</strong> (SLA {zokii.slaTarget}%)
            </span>
          </div>
          <div className="text-slate-500">
            Ответственный: <strong className="text-slate-800">{zokii.responsibleName}</strong>
          </div>
        </div>

        <div role="tablist" aria-label="Разделы электронной карточки" className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
          {[
            { id: 'passport', label: 'Паспорт и шифрование', icon: Shield },
            { id: 'scheme', label: 'Схема подключения', icon: Network },
            { id: 'keys', label: `Ключи и СКЗИ (${objSkzi.length})`, icon: KeyRound },
            { id: 'history', label: `Работы и инциденты (${objTickets.length + objMaint.length})`, icon: History },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === 'passport' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 p-4">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-slate-400">Адрес размещения</div>
                <div className="mt-0.5 font-semibold text-slate-800">{zokii.address}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase text-slate-400">Дата ввода в реестр КИИ</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-800">{formatShortDate(zokii.createdDate)}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="font-mono text-[10px] font-bold uppercase text-slate-400">Назначение объекта</div>
                <div className="mt-0.5 text-slate-700 leading-relaxed">{zokii.description}</div>
              </div>
            </div>

            <div>
              <h2 className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-slate-500">
                Защищённые каналы связи и параметры шифрования ({objChannels.length})
              </h2>
              {objChannels.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-slate-400">
                  За объектом пока не закреплено ни одного канала КЗС
                </div>
              ) : (
                <div className="space-y-2.5">
                  {objChannels.map((ch) => (
                    <div key={ch.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-slate-900">
                          <span className="font-mono text-blue-700 mr-1.5">{ch.code}</span>
                          {ch.name}
                        </div>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            ch.status === 'active'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : ch.status === 'degraded'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {ch.status === 'active'
                            ? 'Активен'
                            : ch.status === 'degraded'
                            ? 'Деградация'
                            : 'Авария / разрыв'}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600">
                        <div>
                          <span className="text-slate-400 block">Криптошлюз</span>
                          <strong className="text-slate-800">{ch.cryptoGateway}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Шифрование</span>
                          <strong className="text-slate-800">{ch.encryptionProtocol}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">IP / Полоса</span>
                          <strong className="font-mono text-slate-800">
                            {ch.gatewayIp} • {ch.bandwidth}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Сертификат до</span>
                          <strong className="font-mono text-slate-800">{formatShortDate(ch.certExpiresAt)}</strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'scheme' ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-[#0c1218] p-5 text-white">
              <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-slate-300">
                <span className="font-bold uppercase tracking-wider text-teal-400">
                  Логическая схема защищённого канала связи
                </span>
                <span>{primaryChannel?.encryptionProtocol || 'ГОСТ IPsec'}</span>
              </div>

              <svg
                viewBox="0 0 760 180"
                className="w-full h-auto"
                role="img"
                aria-label="Схема подключения объекта ЗОКИИ к ЦУС через криптошлюзы"
              >
                <line x1="150" y1="88" x2="255" y2="88" stroke="#64748b" strokeWidth="3" />
                <line
                  x1="395"
                  y1="88"
                  x2="515"
                  y2="88"
                  stroke={
                    primaryChannel?.status === 'down'
                      ? '#f43f5e'
                      : primaryChannel?.status === 'degraded'
                      ? '#f59e0b'
                      : '#14b8a6'
                  }
                  strokeWidth="4"
                  strokeDasharray={primaryChannel?.status === 'active' ? undefined : '8 6'}
                />

                <rect x="16" y="42" width="140" height="92" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                <text x="86" y="68" textAnchor="middle" fill="#2dd4bf" fontSize="11" fontWeight="700">
                  {zokii.code}
                </text>
                <text x="86" y="88" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                  АСУ ТП / ТМ / РЗА
                </text>
                <text x="86" y="108" textAnchor="middle" fill="#94a3b8" fontSize="10">
                  Сегмент ЗОКИИ
                </text>

                <rect x="255" y="42" width="145" height="92" rx="10" fill="#042f2e" stroke="#14b8a6" strokeWidth="1.5" />
                <text x="327" y="68" textAnchor="middle" fill="#5eead4" fontSize="10" fontWeight="700">
                  КРИПТОШЛЮЗ СКЗИ
                </text>
                <text x="327" y="88" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                  {primaryChannel?.gatewayIp || '10.61.x.x'}
                </text>
                <text x="327" y="108" textAnchor="middle" fill="#99f6e4" fontSize="9.5">
                  {(primaryChannel?.cryptoGateway || 'Криптошлюз ГОСТ').slice(0, 22)}
                </text>

                <rect x="415" y="58" width="82" height="24" rx="8" fill="#0f172a" stroke="#334155" />
                <text
                  x="456"
                  y="74"
                  textAnchor="middle"
                  fill={
                    primaryChannel?.status === 'down'
                      ? '#fda4af'
                      : primaryChannel?.status === 'degraded'
                      ? '#fcd34d'
                      : '#5eead4'
                  }
                  fontSize="10"
                  fontWeight="700"
                >
                  {primaryChannel?.status === 'down'
                    ? 'РАЗРЫВ'
                    : primaryChannel?.status === 'degraded'
                    ? `${primaryChannel.latencyMs} мс`
                    : `${primaryChannel?.latencyMs ?? 8} мс OK`}
                </text>

                <rect x="515" y="42" width="225" height="92" rx="10" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
                <text x="627" y="68" textAnchor="middle" fill="#6ee7b7" fontSize="10.5" fontWeight="700">
                  ЦУС АО «ДОНЭНЕРГО»
                </text>
                <text x="627" y="88" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="600">
                  Головной кластер АПКШ / SCADA
                </text>
                <text x="627" y="108" textAnchor="middle" fill="#94a3b8" fontSize="10">
                  {primaryChannel?.channelType || 'ВОЛС L2VPN'}
                </text>
              </svg>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="font-mono text-[10px] font-bold uppercase text-slate-400 mb-1">
                Спецификация трассы подключения
              </div>
              <div className="font-mono text-xs text-slate-800">{zokii.connectionScheme}</div>
              {primaryChannel ? (
                <div className="mt-2 font-mono text-[11px] text-blue-700">
                  Топология КЗС: {primaryChannel.connectionTopology}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {tab === 'keys' ? (
          <div className="space-y-2.5">
            {objSkzi.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-slate-400">
                СКЗИ и ключевые носители для этого объекта не зарегистрированы
              </div>
            ) : (
              objSkzi.map((item) => {
                const days = daysUntil(item.certValidTo);
                const meta = SKZI_KEY_STATUS_META[item.keyStatus];
                return (
                  <div key={item.id} className="rounded-lg border border-slate-200 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-blue-700 mr-2">{item.inventoryNo}</span>
                        <strong className="text-slate-900">{item.name}</strong>
                      </div>
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                        {meta.label} ({days < 0 ? `просрочен ${Math.abs(days)} дн.` : `${days} дн.`})
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
                      <div>
                        Носитель: <strong className="text-slate-800">{item.carrierType}</strong> ({item.carrierSerial})
                      </div>
                      <div>
                        Формуляр ФСБ: <strong className="font-mono text-slate-800">{item.regNumber}</strong>
                      </div>
                      <div>
                        Действует до: <strong className="font-mono text-slate-800">{formatShortDate(item.certValidTo)}</strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : null}

        {tab === 'history' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Activity className="h-3.5 w-3.5 text-rose-500" />
                Инциденты и заявки ({objTickets.length})
              </div>
              {objTickets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-3 text-slate-400">
                  Обращений нет
                </div>
              ) : (
                objTickets.map((t) => (
                  <div key={t.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-blue-700">{t.id}</span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                        {TICKET_STATUS_META[t.status].label}
                      </span>
                    </div>
                    <div className="mt-1 font-semibold text-slate-900">{t.title}</div>
                    <div className="mt-1 text-[10px] text-slate-500">
                      Создано: {t.createdAt} • Исполнитель: {t.assigneeName}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Wrench className="h-3.5 w-3.5 text-blue-600" />
                Регламент и смена ключей ({objMaint.length})
              </div>
              {objMaint.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-3 text-slate-400">
                  Плановых работ нет
                </div>
              ) : (
                objMaint.map((m) => (
                  <div key={m.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-500">
                        {WORK_TYPE_LABELS[m.workType]}
                      </span>
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${MAINTENANCE_STATUS_META[m.status].className}`}>
                        {MAINTENANCE_STATUS_META[m.status].label}
                      </span>
                    </div>
                    <div className="mt-1 font-semibold text-slate-900">{m.title}</div>
                    <div className="mt-1 text-[10px] text-slate-500">
                      План: {formatShortDate(m.scheduledDate)} • Ответственный: {m.responsibleName}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-end border-t border-slate-100 pt-3">
          <div className="mr-auto flex items-center gap-1.5 text-[11px] text-slate-400">
            <Cpu className="h-3.5 w-3.5" />
            Карточка синхронизируется с Neon Postgres
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Закрыть карточку
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
