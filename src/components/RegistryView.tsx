'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Plus,
  Search,
  Server,
  Shield,
  Trash2,
} from 'lucide-react';
import { BRANCHES } from '@/lib/constants';
import { exportCsv, formatShortDate } from '@/lib/client-utils';
import type {
  SecureChannel,
  UserPublic,
  ZokiiObject,
  ZokiiStatus,
} from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface RegistryViewProps {
  user: UserPublic;
  zokii: ZokiiObject[];
  channels: SecureChannel[];
  users: UserPublic[];
  onSaveZokii: (next: ZokiiObject[]) => Promise<void>;
  onSaveChannels: (next: SecureChannel[]) => Promise<void>;
  onOpenCard: (zokiiId: string) => void;
}

export function RegistryView({
  user,
  zokii,
  channels,
  users,
  onSaveZokii,
  onSaveChannels,
  onOpenCard,
}: RegistryViewProps) {
  const [subTab, setSubTab] = useState<'zokii' | 'channels'>('zokii');
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [zokiiModalOpen, setZokiiModalOpen] = useState(false);
  const [channelModalOpen, setChannelModalOpen] = useState(false);

  // New ZOKII form
  const [zCode, setZCode] = useState('');
  const [zName, setZName] = useState('');
  const [zCategory, setZCategory] = useState<ZokiiObject['category']>('1 категория');
  const [zBranch, setZBranch] = useState(BRANCHES[1]);
  const [zAddress, setZAddress] = useState('');
  const [zScheme, setZScheme] = useState('');
  const [zDesc, setZDesc] = useState('');
  const [zRespId, setZRespId] = useState(users[0]?.id || '');

  // New Channel form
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
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Реестр ЗОКИИ, защищённых каналов связи и криптошлюзов
          </h2>
          <p className="text-xs text-slate-500">
            Электронные карточки объектов, схемы подключения, параметры шифрования и контроль состояния
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            <span>Экспорт CSV</span>
          </button>

          {canManageRegistry ? (
            <button
              type="button"
              onClick={() => setZokiiModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить ЗОКИИ</span>
            </button>
          ) : null}

          {canManageChannels ? (
            <button
              type="button"
              onClick={() => setChannelModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить канал КЗС</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Subtabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div role="tablist" aria-label="Реестры" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'zokii'}
            onClick={() => {
              setSubTab('zokii');
              setStatusFilter('all');
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'zokii'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Объекты ЗОКИИ ({zokii.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'channels'}
            onClick={() => {
              setSubTab('channels');
              setStatusFilter('all');
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              subTab === 'channels'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Server className="h-3.5 w-3.5" />
            <span>Каналы связи и криптошлюзы ({channels.length})</span>
          </button>
        </div>

        <search className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              aria-label="Поиск по коду, объекту, IP или шлюзу"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по коду, объекту, шлюзу..."
              className="w-60 rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            aria-label="Фильтр по подразделению"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium outline-none"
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
            className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium outline-none"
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
      </div>

      {/* Tables */}
      {subTab === 'zokii' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div tabIndex={0} role="region" aria-label="Таблица объектов ЗОКИИ" className="table-region max-h-[65vh]">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <tr>
                  <th className="p-3.5">Код / Объект ЗОКИИ</th>
                  <th className="p-3.5">Категория</th>
                  <th className="p-3.5">Филиал / Адрес</th>
                  <th className="p-3.5">Ответственный</th>
                  <th className="p-3.5">Доступность</th>
                  <th className="p-3.5">Состояние</th>
                  <th className="p-3.5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredZokii.map((z) => (
                  <tr key={z.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      <div className="font-mono text-[11px] font-bold text-indigo-700">{z.code}</div>
                      <div className="font-bold text-slate-900">{z.name}</div>
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                        {z.category}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">{z.branch}</div>
                      <div className="text-[11px] text-slate-400">{z.address}</div>
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">{z.responsibleName}</td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">{z.availability}%</div>
                      <div className="text-[10px] text-slate-400">SLA {z.slaTarget}%</div>
                    </td>
                    <td className="p-3.5">
                      {canUpdateStatus ? (
                        <select
                          aria-label={`Статус объекта ${z.code}`}
                          value={z.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as ZokiiStatus;
                            onSaveZokii(
                              zokii.map((item) =>
                                item.id === z.id ? { ...item, status: nextStatus } : item
                              )
                            );
                          }}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-bold outline-none ${
                            z.status === 'normal'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : z.status === 'attention'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-rose-200 bg-rose-50 text-rose-800'
                          }`}
                        >
                          <option value="normal">Штатно</option>
                          <option value="attention">Внимание</option>
                          <option value="critical">Критический сбой</option>
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            z.status === 'normal'
                              ? 'bg-emerald-100 text-emerald-800'
                              : z.status === 'attention'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {z.status === 'normal'
                            ? 'Штатно'
                            : z.status === 'attention'
                            ? 'Внимание'
                            : 'Критический сбой'}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenCard(z.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Карточка</span>
                        </button>
                        {canManageRegistry ? (
                          <button
                            type="button"
                            aria-label={`Удалить ${z.code}`}
                            onClick={() =>
                              onSaveZokii(zokii.filter((item) => item.id !== z.id))
                            }
                            className="rounded-xl border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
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
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
                      <div className="font-mono text-[11px] font-bold text-indigo-700">{c.code}</div>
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
                      <div className="font-bold text-slate-900">{c.uptimePercent}%</div>
                      <div className="text-[10px] text-slate-500">
                        {c.status === 'down' ? 'Нет связи' : `${c.latencyMs} мс`}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          c.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'degraded'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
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
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Схема</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add ZOKII */}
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setZokiiModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-700"
            >
              Сохранить объект ЗОКИИ
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Add Channel */}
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 font-mono px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setChannelModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800"
            >
              Добавить канал КЗС
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
