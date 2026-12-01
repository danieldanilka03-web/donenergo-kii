'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Kanban,
  List,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  PRIORITY_META,
  SEVERITY_META,
  TICKET_CATEGORIES,
  TICKET_STATUS_META,
} from '@/lib/constants';
import { nowStr } from '@/lib/client-utils';
import type {
  SecureChannel,
  Ticket,
  TicketPriority,
  TicketSeverity,
  TicketStatus,
  TicketType,
  UserPublic,
  ZokiiObject,
} from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface TicketsViewProps {
  user: UserPublic;
  tickets: Ticket[];
  zokii: ZokiiObject[];
  channels: SecureChannel[];
  users: UserPublic[];
  onSaveTickets: (next: Ticket[]) => Promise<void>;
}

const KANBAN_COLS: TicketStatus[] = ['new', 'assigned', 'in_progress', 'review', 'resolved'];

export function TicketsView({
  user,
  tickets,
  zokii,
  channels,
  users,
  onSaveTickets,
}: TicketsViewProps) {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [typeFilter, setTypeFilter] = useState<'all' | TicketType>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TicketPriority>('all');
  const [onlyMine, setOnlyMine] = useState(user.role === 'engineer');
  const [searchQuery, setSearchQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailTicket, setDetailTicket] = useState<Ticket | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  const [tType, setTType] = useState<TicketType>('incident');
  const [tTitle, setTTitle] = useState('');
  const [tZokiiId, setTZokiiId] = useState(zokii[0]?.id || '');
  const [tChannelId, setTChannelId] = useState('');
  const [tCategory, setTCategory] = useState(TICKET_CATEGORIES[0]);
  const [tSeverity, setTSeverity] = useState<TicketSeverity>('high');
  const [tDesc, setTDesc] = useState('');

  const canCreate = user.role !== 'director';
  const canDispatch = ['admin', 'operator', 'security'].includes(user.role);
  const executors = users.filter((u) => ['engineer', 'security', 'admin'].includes(u.role) && u.active);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (onlyMine && t.assigneeId !== user.id && t.authorId !== user.id) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.zokiiName.toLowerCase().includes(q) ||
        t.channelName.toLowerCase().includes(q) ||
        t.assigneeName.toLowerCase().includes(q)
      );
    });
  }, [tickets, typeFilter, priorityFilter, onlyMine, searchQuery, user.id]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetZ = zokii.find((z) => z.id === tZokiiId) || zokii[0];
    if (!targetZ) return;
    const targetCh =
      channels.find((c) => c.id === tChannelId) ||
      channels.find((c) => c.zokiiId === targetZ.id);

    const priorityMap: Record<TicketSeverity, TicketPriority> = {
      critical: 'P1',
      high: 'P2',
      medium: 'P3',
      low: 'P4',
    };
    const slaMap: Record<TicketSeverity, number> = {
      critical: 2,
      high: 6,
      medium: 24,
      low: 72,
    };
    const priority = priorityMap[tSeverity];
    const slaHours = slaMap[tSeverity];
    const deadlineAt = new Date(Date.now() + slaHours * 3600_000)
      .toISOString()
      .slice(0, 16)
      .replace('T', ' ');

    const newTicket: Ticket = {
      id: (tType === 'incident' ? 'INC-' : 'REQ-') + '2026-' + Math.floor(200 + Math.random() * 799),
      type: tType,
      title: tTitle.trim(),
      zokiiId: targetZ.id,
      zokiiName: targetZ.name,
      channelId: targetCh?.id || '',
      channelName: targetCh?.code || 'Без привязки к КЗС',
      branch: targetZ.branch,
      category: tCategory,
      severity: tSeverity,
      priority,
      status: 'new',
      source: 'specialist',
      authorId: user.id,
      authorName: user.name,
      assigneeId: '',
      assigneeName: 'Не назначен',
      slaHours,
      deadlineAt,
      createdAt: nowStr(),
      description: tDesc.trim(),
      history: [{ at: nowStr(), by: user.name, to: 'new', note: 'Зарегистрировано в ИС' }],
    };

    await onSaveTickets([newTicket, ...tickets]);
    setCreateOpen(false);
    setTTitle('');
    setTDesc('');
  };

  const updateTicket = async (id: string, patch: Partial<Ticket>) => {
    const next = tickets.map((t) => (t.id === id ? { ...t, ...patch } : t));
    await onSaveTickets(next);
    if (detailTicket && detailTicket.id === id) {
      setDetailTicket({ ...detailTicket, ...patch });
    }
  };

  const assignExecutor = async (ticket: Ticket, assigneeId: string) => {
    const exec = users.find((u) => u.id === assigneeId);
    const nextStatus: TicketStatus =
      ticket.status === 'new' && exec ? 'assigned' : ticket.status;
    await updateTicket(ticket.id, {
      assigneeId,
      assigneeName: exec ? exec.name : 'Не назначен',
      status: nextStatus,
    });
  };

  const changePriority = async (ticket: Ticket, priority: TicketPriority) => {
    const slaHours = priority === 'P1' ? 2 : priority === 'P2' ? 6 : priority === 'P3' ? 24 : 72;
    await updateTicket(ticket.id, { priority, slaHours });
  };

  const changeStatus = async (ticket: Ticket, status: TicketStatus, resolutionNotes?: string) => {
    await updateTicket(ticket.id, {
      status,
      ...(resolutionNotes ? { resolutionNotes } : {}),
    });
  };

  const availableChannelsForZokii = channels.filter((c) => c.zokiiId === tZokiiId);

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Header + Priority Quick Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Диспетчерская заявок на обслуживание и инцидентов КЗС
          </h2>
          <p className="text-xs text-slate-500">
            Определение приоритета дежурным оператором, назначение исполнителей и контроль SLA восстановления
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition ${
                viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Этапы
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-bold transition ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Реестр
            </button>
          </div>

          {canCreate ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Новое обращение</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters & Priority Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              aria-label="Поиск по номеру, объекту или исполнителю"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по ID, ЗОКИИ, каналу..."
              className="w-56 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <select
            aria-label="Тип обращения"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | TicketType)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium outline-none"
          >
            <option value="all">Все типы ({tickets.length})</option>
            <option value="incident">Инциденты и сбои</option>
            <option value="request">Заявки на настройку/ТО</option>
          </select>

          <div className="flex items-center gap-1">
            {(['all', 'P1', 'P2', 'P3', 'P4'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                  priorityFilter === p
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p === 'all' ? 'Все SLA' : p}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
              className="accent-blue-600"
            />
            <span>Мои задачи</span>
          </label>
        </div>

        <div className="font-mono text-[11px] font-bold text-slate-500">
          Показано: <strong className="text-slate-900">{filteredTickets.length}</strong>
        </div>
      </div>

      {/* Kanban or Table */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {KANBAN_COLS.map((colStatus) => {
            const meta = TICKET_STATUS_META[colStatus];
            const items = filteredTickets.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                className={`flex min-h-[420px] flex-col rounded-xl border p-2.5 ${meta.colBg}`}
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-slate-300/70 pb-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-800">
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    {meta.label}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                    {items.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto pr-0.5 custom-scroll">
                  {items.map((t) => {
                    const sev = SEVERITY_META[t.severity];
                    const pri = PRIORITY_META[t.priority];
                    const canEngineerAct =
                      user.role === 'engineer' &&
                      (t.assigneeId === user.id || !t.assigneeId);

                    return (
                      <article
                        key={t.id}
                        className={`rounded-lg border border-slate-200 border-l-4 ${sev.borderClass} bg-white p-3 shadow-xs transition hover:shadow-sm text-xs space-y-2`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-bold text-blue-700">
                            {t.id}
                          </span>
                          <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${pri.className}`}>
                            {t.priority}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDetailTicket(t);
                            setResolutionText(t.resolutionNotes || '');
                          }}
                          className="text-left font-bold text-slate-900 hover:text-blue-700 leading-snug block w-full"
                        >
                          {t.title}
                        </button>

                        <div className="flex flex-wrap gap-1">
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${sev.className}`}>
                            {sev.label}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                            {t.channelName}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500">
                          <div className="truncate">{t.zokiiName}</div>
                          <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px]">
                            <Clock className="h-3 w-3 text-slate-400" />
                            <span>SLA {t.slaHours}ч ({t.deadlineAt})</span>
                          </div>
                        </div>

                        {canDispatch && t.status !== 'resolved' ? (
                          <div className="space-y-1.5 border-t border-slate-100 pt-2">
                            <select
                              aria-label={`Назначить исполнителя для ${t.id}`}
                              value={t.assigneeId}
                              onChange={(e) => assignExecutor(t, e.target.value)}
                              className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium outline-none"
                            >
                              <option value="">Назначить исполнителя...</option>
                              {executors.map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                  {ex.name}
                                </option>
                              ))}
                            </select>

                            <div className="flex gap-1">
                              <select
                                aria-label={`Приоритет для ${t.id}`}
                                value={t.priority}
                                onChange={(e) =>
                                  changePriority(t, e.target.value as TicketPriority)
                                }
                                className="flex-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-bold outline-none"
                              >
                                <option value="P1">P1 (2ч)</option>
                                <option value="P2">P2 (6ч)</option>
                                <option value="P3">P3 (24ч)</option>
                                <option value="P4">P4 (72ч)</option>
                              </select>
                              <select
                                aria-label={`Перевести статус ${t.id}`}
                                value={t.status}
                                onChange={(e) =>
                                  changeStatus(t, e.target.value as TicketStatus)
                                }
                                className="flex-1 rounded border border-blue-200 bg-blue-50 px-1.5 py-1 text-[10px] font-bold text-blue-900 outline-none"
                              >
                                {KANBAN_COLS.map((st) => (
                                  <option key={st} value={st}>
                                    {TICKET_STATUS_META[st].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ) : (
                          <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-600 flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1 truncate">
                              <UserCheck className="h-3 w-3 text-blue-600 shrink-0" />
                              {t.assigneeName}
                            </span>
                            {canEngineerAct && t.status !== 'resolved' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const next: TicketStatus =
                                    t.status === 'assigned' || t.status === 'new'
                                      ? 'in_progress'
                                      : 'review';
                                  changeStatus(t, next);
                                }}
                                className="rounded bg-blue-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-700 shrink-0"
                              >
                                {t.status === 'in_progress' ? 'На проверку' : 'В работу'}
                              </button>
                            ) : null}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Таблица заявок и инцидентов" className="table-region max-h-[65vh]">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <tr>
                  <th className="p-3.5">ID / Тип</th>
                  <th className="p-3.5">Описание и объект</th>
                  <th className="p-3.5">Приоритет / SLA</th>
                  <th className="p-3.5">Исполнитель</th>
                  <th className="p-3.5">Статус</th>
                  <th className="p-3.5 text-right">Карточка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      <div className="font-mono font-bold text-blue-700">{t.id}</div>
                      <div className="text-[10px] text-slate-400">
                        {t.type === 'incident' ? 'Инцидент' : 'Заявка'} • {t.source === 'monitoring' ? 'Мониторинг' : 'Специалист'}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{t.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {t.zokiiName} ({t.channelName})
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${PRIORITY_META[t.priority].className}`}>
                        {t.priority}
                      </span>
                      <div className="mt-1 font-mono text-[10px] text-slate-500">до {t.deadlineAt}</div>
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">{t.assigneeName}</td>
                    <td className="p-3.5">
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                        {TICKET_STATUS_META[t.status].label}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailTicket(t);
                            setResolutionText(t.resolutionNotes || '');
                          }}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Открыть
                        </button>
                        {user.role === 'admin' ? (
                          <button
                            type="button"
                            aria-label={`Удалить ${t.id}`}
                            onClick={() => onSaveTickets(tickets.filter((x) => x.id !== t.id))}
                            className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Ticket */}
      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Регистрация заявки или инцидента КЗС"
        subtitle="Обращение поступит дежурному оператору для определения приоритета и назначения исполнителя"
      >
        <form onSubmit={handleCreateTicket} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="t-type" className="mb-1 block font-bold text-slate-700">
                Тип обращения *
              </label>
              <select
                id="t-type"
                value={tType}
                onChange={(e) => setTType(e.target.value as TicketType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                <option value="incident">Инцидент / сбой связи или СКЗИ</option>
                <option value="request">Заявка на настройку / обслуживание</option>
              </select>
            </div>

            <div>
              <label htmlFor="t-sev" className="mb-1 block font-bold text-slate-700">
                Критичность *
              </label>
              <select
                id="t-sev"
                value={tSeverity}
                onChange={(e) => setTSeverity(e.target.value as TicketSeverity)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                <option value="critical">Критическая (SLA 2 ч)</option>
                <option value="high">Высокая (SLA 6 ч)</option>
                <option value="medium">Средняя (SLA 24 ч)</option>
                <option value="low">Низкая (SLA 72 ч)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="t-zokii" className="mb-1 block font-bold text-slate-700">
                Объект ЗОКИИ *
              </label>
              <select
                id="t-zokii"
                value={tZokiiId}
                onChange={(e) => {
                  setTZokiiId(e.target.value);
                  setTChannelId('');
                }}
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
              <label htmlFor="t-ch" className="mb-1 block font-bold text-slate-700">
                Защищённый канал связи
              </label>
              <select
                id="t-ch"
                value={tChannelId}
                onChange={(e) => setTChannelId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                <option value="">Основной канал объекта</option>
                {availableChannelsForZokii.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({c.cryptoGateway})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="t-cat" className="mb-1 block font-bold text-slate-700">
              Категория проблемы / работ *
            </label>
            <select
              id="t-cat"
              value={tCategory}
              onChange={(e) => setTCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
            >
              {TICKET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="t-title" className="mb-1 block font-bold text-slate-700">
              Краткий заголовок *
            </label>
            <input
              id="t-title"
              required
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="Например: Потеря пакетов на шлюзе ViPNet Coordinator"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="t-desc" className="mb-1 block font-bold text-slate-700">
              Подробное описание неисправности или задачи *
            </label>
            <textarea
              id="t-desc"
              required
              rows={3}
              value={tDesc}
              onChange={(e) => setTDesc(e.target.value)}
              placeholder="Укажите наблюдаемые симптомы, параметры шлюза, коды ошибок..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
            >
              Зарегистрировать обращение
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Ticket Detail */}
      <ModalDialog
        open={Boolean(detailTicket)}
        onClose={() => setDetailTicket(null)}
        title={detailTicket ? `${detailTicket.id}: ${detailTicket.title}` : ''}
        subtitle={detailTicket ? `${detailTicket.zokiiName} • ${detailTicket.channelName}` : ''}
        maxWidthClass="w-full max-w-3xl"
      >
        {detailTicket ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className={`rounded border px-2 py-0.5 font-bold ${TICKET_STATUS_META[detailTicket.status].badgeClass}`}>
                {TICKET_STATUS_META[detailTicket.status].label}
              </span>
              <span className={`rounded px-2 py-0.5 font-mono font-bold ${PRIORITY_META[detailTicket.priority].className}`}>
                {PRIORITY_META[detailTicket.priority].label}
              </span>
              <span className={`rounded border px-2 py-0.5 font-bold ${SEVERITY_META[detailTicket.severity].className}`}>
                {SEVERITY_META[detailTicket.severity].label}
              </span>
              <span className="ml-auto font-mono text-slate-500">
                Создано: <strong>{detailTicket.createdAt}</strong>
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase text-slate-400">Описание проблемы</div>
              <p className="text-slate-800 leading-relaxed">{detailTicket.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-slate-100 pt-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Инициатор</span>
                  <strong>{detailTicket.authorName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Ответственный</span>
                  <strong>{detailTicket.assigneeName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Контрольный срок SLA</span>
                  <strong className="font-mono">{detailTicket.deadlineAt}</strong>
                </div>
              </div>
            </div>

            {user.role !== 'director' && detailTicket.status !== 'resolved' ? (
              <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-3">
                <label htmlFor="res-notes" className="block font-bold text-slate-800">
                  Отчёт о восстановлении связи / выполненные работы
                </label>
                <textarea
                  id="res-notes"
                  rows={2}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Опишите выполненные действия, замену ключей, проверку доступности канала..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
                />
                <div className="flex flex-wrap justify-end gap-2">
                  {detailTicket.status !== 'in_progress' ? (
                    <button
                      type="button"
                      onClick={() => changeStatus(detailTicket, 'in_progress', resolutionText)}
                      className="rounded-lg bg-amber-600 px-3.5 py-2 font-bold text-white hover:bg-amber-700"
                    >
                      Взять в работу
                    </button>
                  ) : null}
                  {detailTicket.status !== 'review' ? (
                    <button
                      type="button"
                      onClick={() => changeStatus(detailTicket, 'review', resolutionText)}
                      className="rounded-lg bg-violet-600 px-3.5 py-2 font-bold text-white hover:bg-violet-700"
                    >
                      Отправить на проверку
                    </button>
                  ) : null}
                  {canDispatch || detailTicket.assigneeId === user.id ? (
                    <button
                      type="button"
                      onClick={() =>
                        changeStatus(
                          detailTicket,
                          'resolved',
                          resolutionText || 'Связь восстановлена, параметры КЗС в норме'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Закрыть (связь восстановлена)</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : detailTicket.resolutionNotes ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="font-mono text-[10px] font-bold uppercase text-emerald-700 mb-1">
                  Результат восстановления
                </div>
                <div className="text-emerald-950 font-medium">{detailTicket.resolutionNotes}</div>
              </div>
            ) : null}

            <div>
              <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                История прохождения этапов
              </div>
              <div className="space-y-1.5">
                {detailTicket.history.map((h, idx) => (
                  <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px]">
                    <div>
                      <strong className="text-slate-900">{h.by}</strong>
                      <span className="mx-1.5 text-slate-400">→</span>
                      <span className="font-semibold text-blue-700">
                        {TICKET_STATUS_META[h.to]?.label || h.to}
                      </span>
                      {h.note ? <span className="ml-2 text-slate-600">({h.note})</span> : null}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">{h.at}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </div>
  );
}
