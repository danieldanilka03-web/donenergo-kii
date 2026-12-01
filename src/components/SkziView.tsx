'use client';

import React, { useMemo, useState } from 'react';
import { Download, KeyRound, Plus, RefreshCw, ShieldAlert } from 'lucide-react';
import { SKZI_KEY_STATUS_META } from '@/lib/constants';
import { daysUntil, exportCsv, formatShortDate } from '@/lib/client-utils';
import type { SkziAsset, UserPublic, ZokiiObject } from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface SkziViewProps {
  user: UserPublic;
  skzi: SkziAsset[];
  zokii: ZokiiObject[];
  onSaveSkzi: (next: SkziAsset[]) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

export function SkziView({ user, skzi, zokii, onSaveSkzi, onNotify }: SkziViewProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [invNo, setInvNo] = useState('');
  const [name, setName] = useState('');
  const [skziType, setSkziType] = useState<SkziAsset['skziType']>('Криптошлюз');
  const [serial, setSerial] = useState('');
  const [regNo, setRegNo] = useState('');
  const [carrierType, setCarrierType] = useState('Рутокен ЭЦП 3.0');
  const [carrierSerial, setCarrierSerial] = useState('');
  const [zokiiId, setZokiiId] = useState(zokii[0]?.id || '');
  const [validTo, setValidTo] = useState('2027-12-01');
  const [location, setLocation] = useState('');

  const canManageKeys = user.role === 'admin' || user.role === 'security';

  const filtered = useMemo(() => {
    return skzi.filter((s) => (filterStatus === 'all' ? true : s.keyStatus === filterStatus));
  }, [skzi, filterStatus]);

  const counts = useMemo(() => {
    return {
      total: skzi.length,
      valid: skzi.filter((s) => s.keyStatus === 'valid').length,
      expiring: skzi.filter((s) => s.keyStatus === 'expiring').length,
      expired: skzi.filter((s) => s.keyStatus === 'expired').length,
    };
  }, [skzi]);

  const handleRotateKey = async (asset: SkziAsset) => {
    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(today.getFullYear() + 1);
    const fromStr = today.toISOString().slice(0, 10);
    const toStr = nextYear.toISOString().slice(0, 10);

    const updated = skzi.map((item) =>
      item.id === asset.id
        ? {
            ...item,
            certValidFrom: fromStr,
            certValidTo: toStr,
            keyStatus: 'valid' as const,
            lastAuditDate: fromStr,
          }
        : item
    );
    await onSaveSkzi(updated);
    onNotify(`Ключевой контейнер ${asset.inventoryNo} перевыпущен до ${formatShortDate(toStr)}`, 'success');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const z = zokii.find((x) => x.id === zokiiId) || zokii[0];
    if (!z) return;
    const today = new Date().toISOString().slice(0, 10);
    const days = daysUntil(validTo);
    const keyStatus: SkziAsset['keyStatus'] =
      days < 0 ? 'expired' : days <= 30 ? 'expiring' : 'valid';

    const item: SkziAsset = {
      id: 'skzi-' + Date.now().toString(36),
      inventoryNo: invNo.trim() || `СКЗИ-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      skziType,
      serialNumber: serial.trim(),
      regNumber: regNo.trim() || 'ФСБ-РН-2026/001',
      carrierType: carrierType.trim(),
      carrierSerial: carrierSerial.trim() || 'RT3-' + Math.floor(100000 + Math.random() * 900000),
      zokiiId: z.id,
      zokiiName: z.name,
      channelId: '',
      assignedTo: user.name,
      certValidFrom: today,
      certValidTo: validTo,
      keyStatus,
      location: location.trim() || z.address,
      lastAuditDate: today,
    };
    await onSaveSkzi([item, ...skzi]);
    setModalOpen(false);
    setInvNo('');
    setName('');
    setSerial('');
    setRegNo('');
    setCarrierSerial('');
    setLocation('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Поэкземплярный журнал учёта СКЗИ и ключевых носителей
          </h2>
          <p className="text-xs text-slate-500">
            Контроль сроков действия сертификатов, формуляров ФСБ и плановой ротации ключей
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'donenergo-skzi-journal.csv',
                ['Инв. №', 'Наименование СКЗИ', 'Тип', 'Серийный №', 'Формуляр ФСБ', 'Носитель', 'Объект ЗОКИИ', 'Срок до', 'Статус'],
                filtered.map((s) => [
                  s.inventoryNo,
                  s.name,
                  s.skziType,
                  s.serialNumber,
                  s.regNumber,
                  `${s.carrierType} (${s.carrierSerial})`,
                  s.zokiiName,
                  s.certValidTo,
                  SKZI_KEY_STATUS_META[s.keyStatus].label,
                ])
              )
            }
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" />
            <span>Выгрузить журнал</span>
          </button>

          {canManageKeys ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Поставить СКЗИ на учёт</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Urgency Filter Buckets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setFilterStatus('all')}
          className={`rounded-xl border border-l-4 border-l-slate-700 p-3.5 text-left transition ${
            filterStatus === 'all' ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="font-mono text-[10px] font-bold uppercase text-slate-400">Всего экземпляров</div>
          <div className="mt-1 text-2xl font-black text-slate-900">{counts.total}</div>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('valid')}
          className={`rounded-xl border border-l-4 border-l-emerald-600 p-3.5 text-left transition ${
            filterStatus === 'valid' ? 'border-emerald-600 bg-emerald-50/40' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="font-mono text-[10px] font-bold uppercase text-emerald-700">Ключи действуют</div>
          <div className="mt-1 text-2xl font-black text-emerald-700">{counts.valid}</div>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('expiring')}
          className={`rounded-xl border border-l-4 border-l-amber-500 p-3.5 text-left transition ${
            filterStatus === 'expiring' ? 'border-amber-500 bg-amber-50/40' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="font-mono text-[10px] font-bold uppercase text-amber-700">Истекают (&le; 30 дн.)</div>
          <div className="mt-1 text-2xl font-black text-amber-700">{counts.expiring}</div>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('expired')}
          className={`rounded-xl border border-l-4 border-l-rose-600 p-3.5 text-left transition ${
            filterStatus === 'expired' ? 'border-rose-600 bg-rose-50/40' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="font-mono text-[10px] font-bold uppercase text-rose-700">Просрочены</div>
          <div className="mt-1 text-2xl font-black text-rose-700">{counts.expired}</div>
        </button>
      </div>

      {/* Table with Lifespan Progress Bar */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div tabIndex={0} role="region" aria-label="Журнал учёта СКЗИ и ключевых носителей" className="table-region max-h-[65vh]">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="p-3.5">Инв. № / СКЗИ</th>
                <th className="p-3.5">Формуляр / Носитель</th>
                <th className="p-3.5">Объект ЗОКИИ / Место</th>
                <th className="p-3.5">Ресурс сертификата</th>
                <th className="p-3.5">Статус</th>
                {canManageKeys ? <th className="p-3.5 text-right">Операции ИБ</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const days = daysUntil(item.certValidTo);
                const lifePct = Math.max(0, Math.min(100, Math.round((days / 365) * 100)));
                const meta = SKZI_KEY_STATUS_META[item.keyStatus];
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-blue-600" />
                        <span className="font-mono font-bold text-blue-700">{item.inventoryNo}</span>
                      </div>
                      <div className="mt-0.5 font-bold text-slate-900">{item.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {item.skziType} • S/N: {item.serialNumber}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono font-semibold text-slate-800">{item.regNumber}</div>
                      <div className="text-[11px] text-slate-600">{item.carrierType}</div>
                      <div className="font-mono text-[10px] text-slate-400">{item.carrierSerial}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">{item.zokiiName}</div>
                      <div className="text-[11px] text-slate-400">{item.location}</div>
                    </td>
                    <td className="p-3.5 min-w-[170px]">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-900">до {formatShortDate(item.certValidTo)}</span>
                        <span
                          className={`font-mono font-bold ${
                            days < 0 ? 'text-rose-600' : days <= 30 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {days < 0 ? `-${Math.abs(days)}д` : `${days}д`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${
                            days < 0
                              ? 'bg-rose-600'
                              : days <= 30
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                          }`}
                          style={{ width: `${days < 0 ? 100 : lifePct}%` }}
                        />
                      </div>
                      {days < 0 ? (
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
                          <ShieldAlert className="h-3 w-3" /> Требуется немедленная замена
                        </div>
                      ) : null}
                    </td>
                    <td className="p-3.5">
                      <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.className}`}>
                        {meta.label}
                      </span>
                    </td>
                    {canManageKeys ? (
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRotateKey(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-blue-700 hover:bg-teal-100"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Сменить ключ (+1 год)</span>
                        </button>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Постановка СКЗИ и ключевого носителя на учёт"
        subtitle="Регистрация средства криптографической защиты в журнале службы ИБ"
      >
        <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="s-inv" className="mb-1 block font-bold text-slate-700">
                Инвентарный номер *
              </label>
              <input
                id="s-inv"
                required
                value={invNo}
                onChange={(e) => setInvNo(e.target.value)}
                placeholder="СКЗИ-АЗОВ-0015"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="s-type" className="mb-1 block font-bold text-slate-700">
                Тип СКЗИ *
              </label>
              <select
                id="s-type"
                value={skziType}
                onChange={(e) => setSkziType(e.target.value as SkziAsset['skziType'])}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 outline-none"
              >
                <option value="Криптошлюз">Криптошлюз</option>
                <option value="ПО СКЗИ">ПО СКЗИ</option>
                <option value="Ключевой носитель">Ключевой носитель</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="s-name" className="mb-1 block font-bold text-slate-700">
              Наименование и версия СКЗИ *
            </label>
            <input
              id="s-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ViPNet Coordinator HW1000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="s-serial" className="mb-1 block font-bold text-slate-700">
                Серийный номер *
              </label>
              <input
                id="s-serial"
                required
                value={serial}
                onChange={(e) => setSerial(e.target.value)}
                placeholder="VPN-HW1000-55910"
                className="w-full rounded-lg border border-slate-300 font-mono px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="s-reg" className="mb-1 block font-bold text-slate-700">
                Номер формуляра ФСБ *
              </label>
              <input
                id="s-reg"
                required
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                placeholder="ФСБ-РН-2026/045"
                className="w-full rounded-lg border border-slate-300 font-mono px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="s-carrier" className="mb-1 block font-bold text-slate-700">
                Ключевой носитель *
              </label>
              <input
                id="s-carrier"
                required
                value={carrierType}
                onChange={(e) => setCarrierType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="s-cserial" className="mb-1 block font-bold text-slate-700">
                Номер носителя
              </label>
              <input
                id="s-cserial"
                value={carrierSerial}
                onChange={(e) => setCarrierSerial(e.target.value)}
                placeholder="RT3-774120"
                className="w-full rounded-lg border border-slate-300 font-mono px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="s-zokii" className="mb-1 block font-bold text-slate-700">
                Объект ЗОКИИ *
              </label>
              <select
                id="s-zokii"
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
              <label htmlFor="s-validto" className="mb-1 block font-bold text-slate-700">
                Ключ / сертификат действует до *
              </label>
              <input
                id="s-validto"
                type="date"
                required
                value={validTo}
                onChange={(e) => setValidTo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="s-loc" className="mb-1 block font-bold text-slate-700">
              Место установки / хранения
            </label>
            <input
              id="s-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="ОПУ подстанции, шкаф ШС-1"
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
              Поставить на учёт
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
