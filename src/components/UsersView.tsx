'use client';

import React, { useState } from 'react';
import { Building2, Plus, Shield, Users } from 'lucide-react';
import { BRANCHES, ROLE_META } from '@/lib/constants';
import type { Department, UserPublic, UserRole } from '@/types/domain';
import { ModalDialog } from './ModalDialog';

interface UsersViewProps {
  currentUser: UserPublic;
  users: UserPublic[];
  departments: Department[];
  onPatchUser: (
    id: string,
    patch: { role?: UserRole; active?: boolean; department?: string }
  ) => Promise<void>;
  onSaveDepartments: (next: Department[]) => Promise<void>;
}

const ROLES: UserRole[] = ['admin', 'security', 'operator', 'engineer', 'director'];

export function UsersView({
  currentUser,
  users,
  departments,
  onPatchUser,
  onSaveDepartments,
}: UsersViewProps) {
  const [depModalOpen, setDepModalOpen] = useState(false);
  const [depCode, setDepCode] = useState('');
  const [depName, setDepName] = useState('');
  const [depCity, setDepCity] = useState('');
  const [depHead, setDepHead] = useState('');
  const [depPhone, setDepPhone] = useState('');

  const isAdmin = currentUser.role === 'admin';

  const handleAddDep = async (e: React.FormEvent) => {
    e.preventDefault();
    const item: Department = {
      id: 'dep_' + Date.now().toString(36),
      code: depCode.trim(),
      name: depName.trim(),
      city: depCity.trim(),
      headName: depHead.trim(),
      phone: depPhone.trim(),
    };
    await onSaveDepartments([...departments, item]);
    setDepModalOpen(false);
    setDepCode('');
    setDepName('');
    setDepCity('');
    setDepHead('');
    setDepPhone('');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Employees Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Сотрудники и ролевая модель доступа ИС КИИ
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Разграничение полномочий для администратора, специалиста ИБ, дежурного оператора, сетевого инженера и руководителя
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            Всего сотрудников: {users.length}
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="Таблица сотрудников системы" className="table-region">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="p-3.5">ФИО / Должность</th>
                <th className="p-3.5">Контакты</th>
                <th className="p-3.5">Подразделение</th>
                <th className="p-3.5">Роль в системе</th>
                <th className="p-3.5">Учётная запись</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.id === currentUser.id;
                const roleMeta = ROLE_META[u.role];
                return (
                  <tr key={u.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900">
                        {u.name} {isSelf ? <span className="text-indigo-600">(Вы)</span> : null}
                      </div>
                      <div className="text-[11px] text-slate-500">{u.position}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono text-[11px] text-slate-800">{u.email || 'Скрыто'}</div>
                      <div className="text-[11px] text-slate-400">{u.phone || '—'}</div>
                    </td>
                    <td className="p-3.5">
                      {isAdmin && !isSelf ? (
                        <select
                          aria-label={`Подразделение для ${u.name}`}
                          value={u.department}
                          onChange={(e) => onPatchUser(u.id, { department: e.target.value })}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium outline-none"
                        >
                          {BRANCHES.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-medium text-slate-800">{u.department}</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {isAdmin && !isSelf ? (
                        <select
                          aria-label={`Роль для ${u.name}`}
                          value={u.role}
                          onChange={(e) => onPatchUser(u.id, { role: e.target.value as UserRole })}
                          className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold outline-none ${roleMeta.badgeClass}`}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_META[r].label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${roleMeta.badgeClass}`}>
                          {roleMeta.label}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {isAdmin && !isSelf ? (
                        <button
                          type="button"
                          onClick={() => onPatchUser(u.id, { active: !u.active })}
                          className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                            u.active
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.active ? 'Активна' : 'Заблокирована'}
                        </button>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            u.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.active ? 'Активна' : 'Заблокирована'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Departments Grid */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Ответственные подразделения и филиалы АО «Донэнерго»
              </h3>
              <p className="text-xs text-slate-500">
                Справочник межрайонных электрических сетей (МЭС) и служб эксплуатации
              </p>
            </div>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => setDepModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить подразделение</span>
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {departments.map((d) => (
            <div key={d.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-indigo-700">{d.code}</span>
                <span className="text-[11px] text-slate-500">{d.city}</span>
              </div>
              <div className="mt-1 font-bold text-slate-900">{d.name}</div>
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-600">
                <Shield className="h-3.5 w-3.5 text-slate-400" />
                Руководитель: <strong>{d.headName}</strong>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Тел.: {d.phone}</div>
            </div>
          ))}
        </div>
      </div>

      <ModalDialog
        open={depModalOpen}
        onClose={() => setDepModalOpen(false)}
        title="Добавление подразделения АО «Донэнерго»"
      >
        <form onSubmit={handleAddDep} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="d-code" className="mb-1 block font-bold text-slate-700">
                Код *
              </label>
              <input
                id="d-code"
                required
                value={depCode}
                onChange={(e) => setDepCode(e.target.value)}
                placeholder="АМЭС"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="d-city" className="mb-1 block font-bold text-slate-700">
                Город *
              </label>
              <input
                id="d-city"
                required
                value={depCity}
                onChange={(e) => setDepCity(e.target.value)}
                placeholder="Азов"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="d-name" className="mb-1 block font-bold text-slate-700">
              Наименование подразделения *
            </label>
            <input
              id="d-name"
              required
              value={depName}
              onChange={(e) => setDepName(e.target.value)}
              placeholder="Азовские МЭС"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="d-head" className="mb-1 block font-bold text-slate-700">
                Руководитель *
              </label>
              <input
                id="d-head"
                required
                value={depHead}
                onChange={(e) => setDepHead(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label htmlFor="d-phone" className="mb-1 block font-bold text-slate-700">
                Телефон *
              </label>
              <input
                id="d-phone"
                required
                value={depPhone}
                onChange={(e) => setDepPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDepModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white"
            >
              Сохранить
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
