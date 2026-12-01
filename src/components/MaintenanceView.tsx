'use client';

import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { MAINTENANCE_STATUS_META, WORK_TYPE_LABELS } from '@/lib/constants';
import { formatShortDate, nowStr } from '@/lib/client-utils';
import type {
  MaintenanceStatus,
  MaintenanceTask,
  MaintenanceWorkType,
  UserPublic,
  ZokiiObject,
} from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface MaintenanceViewProps {
  user: UserPublic;
  maintenance: MaintenanceTask[];
  zokii: ZokiiObject[];
  users: UserPublic[];
  onSaveMaintenance: (next: MaintenanceTask[]) => Promise<void>;
}

export function MaintenanceView({
  user,
  maintenance,
  zokii,
  users,
  onSaveMaintenance,
}: MaintenanceViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [workType, setWorkType] = useState<MaintenanceWorkType>('key_rotation');
  const [zokiiId, setZokiiId] = useState(zokii[0]?.id || '');
  const [respId, setRespId] = useState(users[0]?.id || '');
  const [scheduledDate, setScheduledDate] = useState('2026-12-22');
  const [notes, setNotes] = useState('');

  const canPlan = ['admin', 'security', 'operator'].includes(user.role);
  const canDelete = ['admin', 'security'].includes(user.role);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const z = zokii.find((x) => x.id === zokiiId) || zokii[0];
    const r = users.find((u) => u.id === respId) || user;
    if (!z) return;

    const item: MaintenanceTask = {
      id: 'mnt-' + Date.now().toString(36),
      title: title.trim(),
      workType,
      zokiiId: z.id,
      zokiiName: z.name,
      channelId: '',
      responsibleId: r.id,
      responsibleName: r.name,
      scheduledDate,
      status: 'planned',
      notes: notes.trim(),
    };
    await onSaveMaintenance([item, ...maintenance]);
    setModalOpen(false);
    setTitle('');
    setNotes('');
  };

  const updateStatus = async (id: string, status: MaintenanceStatus) => {
    const next = maintenance.map((m) =>
      m.id === id
        ? { ...m, status, ...(status === 'completed' ? { completedAt: nowStr() } : {}) }
        : m
    );
    await onSaveMaintenance(next);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            План-график регламентного ТО и смены криптографических ключей
          </h2>
          <p className="text-xs text-slate-500">
            Планирование периодического обслуживания каналов связи, обновления ПО криптошлюзов и ротации ключей СКЗИ
          </p>
        </div>

        {canPlan ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Запланировать работу</span>
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {maintenance.map((m) => {
          const meta = MAINTENANCE_STATUS_META[m.status];
          const borderLeft =
            m.status === 'overdue'
              ? 'border-l-rose-600'
              : m.status === 'in_progress'
              ? 'border-l-amber-500'
              : m.status === 'completed'
              ? 'border-l-emerald-600'
              : 'border-l-teal-600';
          return (
            <div
              key={m.id}
              className={`flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 ${borderLeft} bg-white p-4 shadow-xs text-xs space-y-3`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-blue-700">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {formatShortDate(m.scheduledDate)}
                  </span>
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {WORK_TYPE_LABELS[m.workType]}
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug">{m.title}</h3>
                <div className="text-[11px] font-medium text-slate-600">{m.zokiiName}</div>
                {m.notes ? <p className="text-[11px] text-slate-500">{m.notes}</p> : null}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="text-[11px] text-slate-500">
                  Отв.: <strong className="text-slate-800">{m.responsibleName}</strong>
                </div>

                <div className="flex items-center gap-1.5">
                  {m.status !== 'completed' && user.role !== 'director' ? (
                    <button
                      type="button"
                      onClick={() => updateStatus(m.id, 'completed')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Выполнено
                    </button>
                  ) : null}
                  {canDelete ? (
                    <button
                      type="button"
                      aria-label={`Удалить задачу ${m.title}`}
                      onClick={() =>
                        onSaveMaintenance(maintenance.filter((item) => item.id !== m.id))
                      }
                      className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Планирование регламентного обслуживания / смены ключей"
        subtitle="Добавление задачи в график регламентных работ АО «Донэнерго»"
      >
        <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="m-type" className="mb-1 block font-bold text-slate-700">
              Вид регламентной работы *
            </label>
            <select
              id="m-type"
              value={workType}
              onChange={(e) => setWorkType(e.target.value as MaintenanceWorkType)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
            >
              {Object.entries(WORK_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="m-title" className="mb-1 block font-bold text-slate-700">
              Наименование работы *
            </label>
            <input
              id="m-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Плановая смена ключей ViPNet на ПС..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="m-zokii" className="mb-1 block font-bold text-slate-700">
                Объект ЗОКИИ *
              </label>
              <select
                id="m-zokii"
                value={zokiiId}
                onChange={(e) => setZokiiId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                {zokii.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.code} — {z.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="m-date" className="mb-1 block font-bold text-slate-700">
                Плановая дата *
              </label>
              <input
                id="m-date"
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-resp" className="mb-1 block font-bold text-slate-700">
              Ответственный исполнитель *
            </label>
            <select
              id="m-resp"
              value={respId}
              onChange={(e) => setRespId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="m-notes" className="mb-1 block font-bold text-slate-700">
              Регламентные примечания
            </label>
            <textarea
              id="m-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
            >
              Добавить в график
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
