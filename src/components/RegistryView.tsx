'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  ExternalLink,
  KeyRound,
  Network,
  Plus,
  Search,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import { BRANCHES, SKZI_KEY_STATUS_META, TICKET_STATUS_META } from '@/lib/constants';
import { daysUntil, exportCsv, formatShortDate } from '@/lib/client-utils';
import type {
  SecureChannel,
  SkziAsset,
  Ticket,
  UserPublic,
  ZokiiObject,
  ZokiiStatus,
} from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface RegistryViewProps {
  user: UserPublic;
  zokii: ZokiiObject[];
  channels: SecureChannel[];
  skzi: SkziAsset[];
  tickets: Ticket[];
  users: UserPublic[];
  onSaveZokii: (next: ZokiiObject[]) => Promise<void>;
  onSaveChannels: (next: SecureChannel[]) => Promise<void>;
  onOpenCard: (zokiiId: string) => void;
}

export function RegistryView({
  user,
  zokii,
  channels,
  skzi,
  tickets,
  users,
  onSaveZokii,
  onSaveChannels,
  onOpenCard,
}: RegistryViewProps) {
  const [subTab, setSubTab] = useState<'zokii' | 'channels'>('zokii');
  const [selectedZokiiId, setSelectedZokiiId] = useState<string>(zokii[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [zokiiModalOpen, setZokiiModalOpen] = useState(false);
  const [channelModalOpen, setChannelModalOpen] = useState(false);

  const [zCode, setZCode] = useState('');
  const [zName, setZName] = useState('');
  const [zCategory, setZCategory] = useState<ZokiiObject['category']>('1 категория');
  const [zBranch, setZBranch] = useState(BRANCHES[1]);
  const [zAddress, setZAddress] = useState('');
  const [zScheme, setZScheme] = useState('');
  const [zDesc, setZDesc] = useState('');
  const [zRespId, setZRespId] = useState(users[0]?.id || '');

  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cZokiiId, setCZokiiId] = useState(zokii[0]?.id || '');
  const [cType, setCType] = useState('ВОЛС L2VPN');
  const [cBandwidth, setCBandwidth] = useState('100 Мбит/с');
  const [cGateway, setCGateway] = useState('ViPNet Coordinator HW1000');
  const [cIp, setCIp] = useState('10.61.');
  const [cProto, setCProto] = useState('ГОСТ Р 34.12-2015 «Кузнечик» / IPsec');
  const [cCertSerial, setCCertSerial] = useState('');
  const [cCertExp, setCCertExp] = useState('2027-12-31');

  const canManageRegistry = user.role === 'admin';
  const canManageChannels = user.role === 'admin' || user.role === 'security';
  const canUpdateStatus = ['admin', 'security', 'engineer', 'operator'].includes(user.role);

  const filteredZokii = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zokii.filter((z) => {
      if (branchFilter !== 'all' && z.branch !== branchFilter) return false;
      if (statusFilter !== 'all' && z.status !== statusFilter) return false;
      if (!q) return true;
      return (
        z.code.toLowerCase().includes(q) ||
        z.name.toLowerCase().includes(q) ||
        z.address.toLowerCase().includes(q) ||
        z.branch.toLowerCase().includes(q)
      );
    });
  }, [zokii, searchQuery, branchFilter, statusFilter]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return channels.filter((c) => {
      if (branchFilter !== 'all' && c.branch !== branchFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.cryptoGateway.toLowerCase().includes(q) ||
        c.gatewayIp.toLowerCase().includes(q) ||
        c.zokiiName.toLowerCase().includes(q)
      );
    });
  }, [channels, searchQuery, branchFilter, statusFilter]);

  const activeZokii =
    filteredZokii.find((z) => z.id === selectedZokiiId) ||
    zokii.find((z) => z.id === selectedZokiiId) ||
    filteredZokii[0] ||
    zokii[0] ||
    null;

  const activeChannels = activeZokii
    ? channels.filter((c) => c.zokiiId === activeZokii.id)
    : [];
  const activeSkzi = activeZokii ? skzi.filter((s) => s.zokiiId === activeZokii.id) : [];
  const activeTickets = activeZokii
    ? tickets.filter((t) => t.zokiiId === activeZokii.id)
    : [];
  const primaryChannel = activeChannels[0];

  const handleAddZokii = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = users.find((u) => u.id === zRespId) || user;
    const item: ZokiiObject = {
      id: 'zokii-' + Date.now().toString(36),
      code: zCode.trim() || `ЗОКИИ-${Math.floor(100 + Math.random() * 900)}`,
      name: zName.trim(),
      category: zCategory,
      branch: zBranch,
      address: zAddress.trim(),
      responsibleId: resp.id,
      responsibleName: resp.name,
      status: 'normal',
      slaTarget: 99.95,
      availability: 100,
      connectionScheme: zScheme.trim() || 'Узел ЗОКИИ -> Криптошлюз -> ВОЛС -> ЦУС',
      description: zDesc.trim() || 'Значимый объект КИИ АО «Донэнерго»',
      createdDate: new Date().toISOString().slice(0, 10),
    };
    await onSaveZokii([item, ...zokii]);
    setSelectedZokiiId(item.id);
    setZokiiModalOpen(false);
    setZCode('');
    setZName('');
    setZAddress('');
    setZScheme('');
    setZDesc('');
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetZokii = zokii.find((z) => z.id === cZokiiId) || zokii[0];
    if (!targetZokii) return;
    const item: SecureChannel = {
      id: 'ch-' + Date.now().toString(36),
      code: cCode.trim() || `КЗС-${Math.floor(100 + Math.random() * 900)}`,
      name: cName.trim(),
      zokiiId: targetZokii.id,
      zokiiName: targetZokii.name,
      branch: targetZokii.branch,
      channelType: cType,
      bandwidth: cBandwidth,
      cryptoGateway: cGateway,
      gatewayIp: cIp.trim(),
      encryptionProtocol: cProto,
      certSerial: cCertSerial.trim() || `CERT-${Date.now().toString().slice(-6)}`,
      certExpiresAt: cCertExp,
      status: 'active',
      uptimePercent: 100,
      latencyMs: 9,
      lastCheckAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      connectionTopology: `${targetZokii.code} (${cIp.trim()}) ==[${cProto}]==> ЦУС Ростов`,
    };
    await onSaveChannels([item, ...channels]);
    setChannelModalOpen(false);
    setCCode('');
    setCName('');
    setCCertSerial('');
  };

  const handleExport = () => {
    if (subTab === 'zokii') {
      exportCsv(
        'donenergo-zokii-registry.csv',
        ['Код', 'Наименование', 'Категория КИИ', 'Подразделение', 'Адрес', 'Ответственный', 'Доступность %', 'Статус'],
        filteredZokii.map((z) => [
          z.code,
          z.name,
          z.category,
          z.branch,
          z.address,
          z.responsibleName,
          z.availability,
          z.status,
        ])
      );
    } else {
      exportCsv(
        'donenergo-channels-registry.csv',
        ['Код КЗС', 'Наименование', 'Объект ЗОКИИ', 'Криптошлюз', 'IP', 'Протокол', 'Сертификат до', 'Uptime %', 'Статус'],
        filteredChannels.map((c) => [
          c.code,
          c.name,
          c.zokiiName,
          c.cryptoGateway,
          c.gatewayIp,
          c.encryptionProtocol,
          c.certExpiresAt,
          c.uptimePercent,
          c.status,
        ])
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Реестры" className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'zokii'}
              onClick={() => {
                setSubTab('zokii');
                setStatusFilter('all');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                subTab === 'zokii' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-blue-600" />
              <span>Паспорта ЗОКИИ ({zokii.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'channels'}
              onClick={() => {
                setSubTab('channels');
                setStatusFilter('all');
              }}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                subTab === 'channels' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Server className="h-3.5 w-3.5 text-blue-600" />
              <span>Каналы и шлюзы ({channels.length})</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            <span>CSV</span>
          </button>

          {canManageRegistry ? (
            <button
              type="button"
              onClick={() => setZokiiModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Добавить ЗОКИИ</span>
            </button>
          ) : null}

          {canManageChannels ? (
            <button
              type="button"
              onClick={() => setChannelModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Добавить канал</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters Bar */}
      <search className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            aria-label="Поиск по коду, объекту, IP или шлюзу"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по коду, объекту, IP или криптошлюзу..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 outline-none focus:border-blue-600 focus:bg-white"
          />
        </div>

        <select
          aria-label="Фильтр по подразделению"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium outline-none"
        >
          <option value="all">Все филиалы МЭС</option>
          {BRANCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          aria-label="Фильтр по состоянию"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium outline-none"
        >
          <option value="all">Все состояния</option>
          {subTab === 'zokii' ? (
            <>
              <option value="normal">Штатно</option>
              <option value="attention">Внимание</option>
              <option value="critical">Критический сбой</option>
            </>
          ) : (
            <>
              <option value="active">Активен</option>
              <option value="degraded">Деградация</option>
              <option value="down">Авария / разрыв</option>
            </>
          )}
        </select>
      </search>

      {/* Master-Detail for ZOKII OR Table for Channels */}
      {subTab === 'zokii' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Master List (Left 5 cols) */}
          <div className="xl:col-span-5 space-y-2.5">
            {filteredZokii.map((z) => {
              const selected = activeZokii?.id === z.id;
              const borderLeft =
                z.status === 'normal'
                  ? 'border-l-emerald-600'
                  : z.status === 'attention'
                  ? 'border-l-amber-500'
                  : 'border-l-rose-600';
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZokiiId(z.id)}
                  className={`w-full rounded-xl border border-l-4 ${borderLeft} p-3.5 text-left transition ${
                    selected
                      ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-blue-700">{z.code}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {z.category}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-900">{z.name}</div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate pr-2">{z.branch}</span>
                    <span className="font-mono font-bold text-slate-800">{z.availability}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Embedded Live Electronic Passport Inspector (Right 7 cols) */}
          <div className="xl:col-span-7">
            {activeZokii ? (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs sticky top-20">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-600">
                        {activeZokii.code}
                      </span>
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                        {activeZokii.category}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-slate-900">
                      {activeZokii.name}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {activeZokii.branch} • {activeZokii.address}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {canUpdateStatus ? (
                      <select
                        aria-label={`Статус объекта ${activeZokii.code}`}
                        value={activeZokii.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as ZokiiStatus;
                          onSaveZokii(
                            zokii.map((item) =>
                              item.id === activeZokii.id ? { ...item, status: nextStatus } : item
                            )
                          );
                        }}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold outline-none"
                      >
                        <option value="normal">Штатно</option>
                        <option value="attention">Внимание</option>
                        <option value="critical">Критический сбой</option>
                      </select>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => onOpenCard(activeZokii.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Полная карточка</span>
                    </button>

                    {canManageRegistry ? (
                      <button
                        type="button"
                        aria-label={`Удалить ${activeZokii.code}`}
                        onClick={() =>
                          onSaveZokii(zokii.filter((item) => item.id !== activeZokii.id))
                        }
                        className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <p className="text-slate-700 leading-relaxed">{activeZokii.description}</p>

                {/* Embedded Dark SVG Topology */}
                <div className="rounded-xl border border-slate-800 bg-[#0c1218] p-4 text-white">
                  <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase text-teal-400">
                    <span className="flex items-center gap-1.5">
                      <Network className="h-3.5 w-3.5" />
                      Схема подключения и шифрования
                    </span>
                    <span>{primaryChannel?.encryptionProtocol || 'ГОСТ IPsec'}</span>
                  </div>
                  <svg viewBox="0 0 680 120" className="w-full h-auto" role="img" aria-label="Топология канала">
                    <line x1="150" y1="60" x2="255" y2="60" stroke="#475569" strokeWidth="2.5" />
                    <line
                      x1="415"
                      y1="60"
                      x2="515"
                      y2="60"
                      stroke={
                        primaryChannel?.status === 'down'
                          ? '#f43f5e'
                          : primaryChannel?.status === 'degraded'
                          ? '#f59e0b'
                          : '#14b8a6'
                      }
                      strokeWidth="3.5"
                      strokeDasharray={primaryChannel?.status === 'active' ? undefined : '6 5'}
                    />
                    <rect x="10" y="22" width="140" height="76" rx="8" fill="#1e293b" stroke="#475569" />
                    <text x="80" y="48" textAnchor="middle" fill="#2dd4bf" fontSize="10" fontWeight="700">
                      {activeZokii.code}
                    </text>
                    <text x="80" y="68" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
                      АСДУ / ТМ / РЗА
                    </text>
                    <text x="80" y="84" textAnchor="middle" fill="#94a3b8" fontSize="9">
                      Сегмент ЗОКИИ
                    </text>

                    <rect x="255" y="22" width="160" height="76" rx="8" fill="#042f2e" stroke="#14b8a6" />
                    <text x="335" y="46" textAnchor="middle" fill="#5eead4" fontSize="9.5" fontWeight="700">
                      КРИПТОШЛЮЗ
                    </text>
                    <text x="335" y="65" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="700">
                      {primaryChannel?.gatewayIp || '10.61.x.x'}
                    </text>
                    <text x="335" y="83" textAnchor="middle" fill="#99f6e4" fontSize="9">
                      {(primaryChannel?.cryptoGateway || 'СКЗИ ГОСТ').slice(0, 22)}
                    </text>

                    <rect x="515" y="22" width="155" height="76" rx="8" fill="#111827" stroke="#10b981" />
                    <text x="592" y="48" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700">
                      ЦУС ДОНЭНЕРГО
                    </text>
                    <text x="592" y="68" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontWeight="600">
                      Кластер АПКШ
                    </text>
                    <text x="592" y="84" textAnchor="middle" fill="#94a3b8" fontSize="9">
                      {primaryChannel?.status === 'down'
                        ? 'РАЗРЫВ СВЯЗИ'
                        : `${primaryChannel?.latencyMs ?? 8} мс • ${primaryChannel?.bandwidth || 'ВОЛС'}`}
                    </text>
                  </svg>
                  <div className="mt-2 font-mono text-[10px] text-slate-400">
                    {activeZokii.connectionScheme}
                  </div>
                </div>

                {/* Channels & SKZI summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <KeyRound className="h-3.5 w-3.5 text-blue-600" />
                      СКЗИ и ключи ({activeSkzi.length})
                    </div>
                    {activeSkzi.length === 0 ? (
                      <div className="text-slate-400">Нет привязанных СКЗИ</div>
                    ) : (
                      activeSkzi.map((s) => (
                        <div key={s.id} className="rounded border border-slate-100 bg-slate-50 p-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-blue-700">{s.inventoryNo}</span>
                            <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${SKZI_KEY_STATUS_META[s.keyStatus].className}`}>
                              {daysUntil(s.certValidTo)} дн.
                            </span>
                          </div>
                          <div className="mt-0.5 font-semibold text-slate-800">{s.name}</div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Activity className="h-3.5 w-3.5 text-amber-600" />
                      Инциденты и заявки ({activeTickets.length})
                    </div>
                    {activeTickets.length === 0 ? (
                      <div className="text-slate-400">Обращений по объекту нет</div>
                    ) : (
                      activeTickets.slice(0, 3).map((t) => (
                        <div key={t.id} className="rounded border border-slate-100 bg-slate-50 p-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-slate-800">{t.id}</span>
                            <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${TICKET_STATUS_META[t.status].badgeClass}`}>
                              {TICKET_STATUS_META[t.status].label}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-semibold text-slate-800">{t.title}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div tabIndex={0} role="region" aria-label="Таблица защищённых каналов связи" className="table-region max-h-[65vh]">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <tr>
                  <th className="p-3.5">Код / Канал КЗС</th>
                  <th className="p-3.5">Объект ЗОКИИ</th>
                  <th className="p-3.5">Криптошлюз и IP</th>
                  <th className="p-3.5">Шифрование / Сертификат</th>
                  <th className="p-3.5">Uptime / Задержка</th>
                  <th className="p-3.5">Статус</th>
                  <th className="p-3.5 text-right">Карточка</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredChannels.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      <div className="font-mono text-[11px] font-bold text-blue-700">{c.code}</div>
                      <div className="font-bold text-slate-900">{c.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {c.channelType} • {c.bandwidth}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">{c.zokiiName}</div>
                      <div className="text-[11px] text-slate-400">{c.branch}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-900">{c.cryptoGateway}</div>
                      <div className="font-mono text-[11px] text-slate-500">{c.gatewayIp}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-medium text-slate-800">{c.encryptionProtocol}</div>
                      <div className="text-[10px] text-slate-500">
                        До {formatShortDate(c.certExpiresAt)} ({c.certSerial})
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono font-bold text-slate-900">{c.uptimePercent}%</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {c.status === 'down' ? 'Нет связи' : `${c.latencyMs} мс`}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          c.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : c.status === 'degraded'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {c.status === 'active'
                          ? 'Активен'
                          : c.status === 'degraded'
                          ? 'Деградация'
                          : 'Разрыв'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenCard(c.zokiiId)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Схема
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add ZOKII Modal */}
      <ModalDialog
        open={zokiiModalOpen}
        onClose={() => setZokiiModalOpen(false)}
        title="Регистрация нового объекта ЗОКИИ"
        subtitle="Внесение значимого объекта КИИ в реестр АО «Донэнерго»"
      >
        <form onSubmit={handleAddZokii} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="z-code" className="mb-1 block font-bold text-slate-700">
                Код ЗОКИИ *
              </label>
              <input
                id="z-code"
                required
                value={zCode}
                onChange={(e) => setZCode(e.target.value)}
                placeholder="ЗОКИИ-АЗОВ-01"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="z-cat" className="mb-1 block font-bold text-slate-700">
                Категория значимости *
              </label>
              <select
                id="z-cat"
                value={zCategory}
                onChange={(e) => setZCategory(e.target.value as ZokiiObject['category'])}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                <option value="1 категория">1 категория</option>
                <option value="2 категория">2 категория</option>
                <option value="3 категория">3 категория</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="z-name" className="mb-1 block font-bold text-slate-700">
              Наименование объекта *
            </label>
            <input
              id="z-name"
              required
              value={zName}
              onChange={(e) => setZName(e.target.value)}
              placeholder="ПС 110/35/10 кВ «Приморская»"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="z-branch" className="mb-1 block font-bold text-slate-700">
                Подразделение / филиал *
              </label>
              <select
                id="z-branch"
                value={zBranch}
                onChange={(e) => setZBranch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="z-resp" className="mb-1 block font-bold text-slate-700">
                Ответственный сотрудник *
              </label>
              <select
                id="z-resp"
                value={zRespId}
                onChange={(e) => setZRespId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="z-addr" className="mb-1 block font-bold text-slate-700">
              Физический адрес размещения *
            </label>
            <input
              id="z-addr"
              required
              value={zAddress}
              onChange={(e) => setZAddress(e.target.value)}
              placeholder="г. Азов, ул. Промышленная, 12"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div>
            <label htmlFor="z-scheme" className="mb-1 block font-bold text-slate-700">
              Схема подключения
            </label>
            <input
              id="z-scheme"
              value={zScheme}
              onChange={(e) => setZScheme(e.target.value)}
              placeholder="Телемеханика ПС -> Криптошлюз -> ВОЛС -> ЦУС Ростов"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div>
            <label htmlFor="z-desc" className="mb-1 block font-bold text-slate-700">
              Описание объекта
            </label>
            <textarea
              id="z-desc"
              rows={2}
              value={zDesc}
              onChange={(e) => setZDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setZokiiModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700"
            >
              Сохранить объект ЗОКИИ
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Add Channel Modal */}
      <ModalDialog
        open={channelModalOpen}
        onClose={() => setChannelModalOpen(false)}
        title="Регистрация защищённого канала связи"
        subtitle="Привязка канала КЗС и криптошлюза к объекту ЗОКИИ"
      >
        <form onSubmit={handleAddChannel} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="c-code" className="mb-1 block font-bold text-slate-700">
                Код канала КЗС *
              </label>
              <input
                id="c-code"
                required
                value={cCode}
                onChange={(e) => setCCode(e.target.value)}
                placeholder="КЗС-АЗОВ-02"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-zokii" className="mb-1 block font-bold text-slate-700">
                Объект ЗОКИИ *
              </label>
              <select
                id="c-zokii"
                value={cZokiiId}
                onChange={(e) => setCZokiiId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                {zokii.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.code} — {z.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="c-name" className="mb-1 block font-bold text-slate-700">
              Наименование канала *
            </label>
            <input
              id="c-name"
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Канал ТМ ПС «Приморская» — ЦУС"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="c-gw" className="mb-1 block font-bold text-slate-700">
                Криптошлюз *
              </label>
              <input
                id="c-gw"
                required
                value={cGateway}
                onChange={(e) => setCGateway(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-ip" className="mb-1 block font-bold text-slate-700">
                IP-адрес шлюза *
              </label>
              <input
                id="c-ip"
                required
                value={cIp}
                onChange={(e) => setCIp(e.target.value)}
                className="w-full rounded-lg border border-slate-300 font-mono px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="c-type" className="mb-1 block font-bold text-slate-700">
                Среда / транспорт
              </label>
              <input
                id="c-type"
                value={cType}
                onChange={(e) => setCType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-bw" className="mb-1 block font-bold text-slate-700">
                Пропускная способность
              </label>
              <input
                id="c-bw"
                value={cBandwidth}
                onChange={(e) => setCBandwidth(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="c-exp" className="mb-1 block font-bold text-slate-700">
                Сертификат действует до *
              </label>
              <input
                id="c-exp"
                type="date"
                required
                value={cCertExp}
                onChange={(e) => setCCertExp(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-proto" className="mb-1 block font-bold text-slate-700">
              Параметры шифрования
            </label>
            <input
              id="c-proto"
              value={cProto}
              onChange={(e) => setCProto(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setChannelModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
            >
              Добавить канал КЗС
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
