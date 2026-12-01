'use client';

import React, { useState } from 'react';
import { Activity, AlertOctagon, CheckCircle2, Radio } from 'lucide-react';
import type { MonitoringLog, SecureChannel } from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface MonitoringModalProps {
  open: boolean;
  onClose: () => void;
  channels: SecureChannel[];
  logs: MonitoringLog[];
  onTriggerCompleted: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

export function MonitoringModal({
  open,
  onClose,
  channels,
  logs,
  onTriggerCompleted,
  onNotify,
}: MonitoringModalProps) {
  const [channelId, setChannelId] = useState(channels[0]?.id || '');
  const [eventType, setEventType] = useState('tunnel_down');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  const selectedId = channelId || channels[0]?.id || '';

  const sendSignal = async (overrideEvent?: string) => {
    if (!selectedId) return;
    setSending(true);
    try {
      const res = await fetch('/api/monitoring', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: selectedId,
          event: overrideEvent || eventType,
          details: details.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        isAlarm?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'Ошибка отправки сигнала');
      await onTriggerCompleted();
      onNotify(json.message || 'Сигнал мониторинга обработан', json.isAlarm ? 'warning' : 'success');
      setDetails('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Ошибка', 'warning');
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Стенд системы мониторинга защищённых каналов (КЗС)"
      subtitle="Эмуляция автоматических сигналов от криптошлюзов ViPNet / Континент / NGate в ЦУС АО «Донэнерго»"
      maxWidthClass="w-full max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-indigo-950">
          При поступлении аварийного события система автоматически обновляет состояние канала и объекта ЗОКИИ, регистрирует инцидент и рассылает уведомления дежурному оператору, службе ИБ и администратору.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="mon-channel" className="mb-1 block font-bold text-slate-700">
              Целевой канал КЗС
            </label>
            <select
              id="mon-channel"
              value={selectedId}
              onChange={(e) => setChannelId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium outline-none"
            >
              {channels.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.cryptoGateway} ({c.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mon-event" className="mb-1 block font-bold text-slate-700">
              Событие телеметрии КЗС
            </label>
            <select
              id="mon-event"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-medium outline-none"
            >
              <option value="tunnel_down">Разрыв криптотуннеля (Потеря IKE SA)</option>
              <option value="cert_expired">Истечение / блокировка сертификата СКЗИ</option>
              <option value="high_latency">Деградация тракта (высокий jitter &gt; 60 мс)</option>
              <option value="intrusion_alert">Аномалия трафика / срабатывание СОВ</option>
              <option value="heartbeat">Штатный опрос (Восстановление связи OK)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="mon-details" className="mb-1 block font-bold text-slate-700">
            Комментарий датчика / шлюза (необязательно)
          </label>
          <input
            id="mon-details"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Например: Потеря несущей на основном вводе ВОЛС..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() => sendSignal()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
          >
            <AlertOctagon className="h-4 w-4" />
            <span>Отправить выбранный сигнал</span>
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() => sendSignal('heartbeat')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Восстановить канал (Heartbeat OK)</span>
          </button>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <div className="mb-2 flex items-center gap-1.5 font-bold text-slate-700">
            <Radio className="h-3.5 w-3.5 text-indigo-600" />
            Журнал последних телеметрических событий ({logs.length})
          </div>
          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1 custom-scroll">
            {logs.slice().reverse().slice(0, 12).map((l) => (
              <div
                key={l.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                  l.isAlarm ? 'border-rose-200 bg-rose-50/60' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Activity className={`h-3 w-3 ${l.isAlarm ? 'text-rose-600' : 'text-emerald-600'}`} />
                    <span className="font-mono font-bold text-indigo-700">{l.channelCode}</span>
                    <span className="font-bold">{l.tunnelState}</span>
                    {l.ticketId ? (
                      <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800">
                        {l.ticketId}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 text-slate-600">{l.details}</div>
                </div>
                <span className="font-mono text-[10px] text-slate-400">{l.at}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
