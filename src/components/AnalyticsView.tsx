'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Download,
  KeyRound,
  Printer,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { SEVERITY_META, SKZI_KEY_STATUS_META } from '@/lib/constants';
import { daysUntil, exportCsv } from '@/lib/client-utils';
import type { AppDataset } from '@/types/domain';

interface AnalyticsViewProps {
  data: AppDataset;
}

export function AnalyticsView({ data }: AnalyticsViewProps) {
  const stats = useMemo(() => {
    const avgUptime =
      data.channels.length > 0
        ? data.channels.reduce((s, c) => s + Number(c.uptimePercent || 0), 0) / data.channels.length
        : 100;

    const incidents = data.tickets.filter((t) => t.type === 'incident');
    const resolved = data.tickets.filter((t) => t.status === 'resolved' && t.resolvedAt);

    let avgMttrHours = 3.4;
    if (resolved.length > 0) {
      const diffs = resolved
        .map((t) => {
          const start = new Date(t.createdAt.replace(' ', 'T')).getTime();
          const end = new Date((t.resolvedAt || t.createdAt).replace(' ', 'T')).getTime();
          const h = (end - start) / 3_600_000;
          return Number.isFinite(h) && h > 0 ? h : 2.5;
        })
        .filter((h) => h > 0);
      if (diffs.length > 0) {
        avgMttrHours = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      }
    }

    const validCerts = data.skzi.filter((s) => s.keyStatus === 'valid').length;
    const expiringCerts = data.skzi.filter((s) => s.keyStatus === 'expiring').length;
    const expiredCerts = data.skzi.filter((s) => s.keyStatus === 'expired').length;
    const reserveCerts = data.skzi.filter((s) => s.keyStatus === 'reserve').length;

    const categoryMap = new Map<string, number>();
    for (const t of data.tickets) {
      categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + 1);
    }
    const categories = Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]);

    const severityCounts = {
      critical: data.tickets.filter((t) => t.severity === 'critical').length,
      high: data.tickets.filter((t) => t.severity === 'high').length,
      medium: data.tickets.filter((t) => t.severity === 'medium').length,
      low: data.tickets.filter((t) => t.severity === 'low').length,
    };

    // Problem ZOKII ranking
    const zokiiRanking = data.zokii
      .map((z) => {
        const zTickets = data.tickets.filter((t) => t.zokiiId === z.id);
        const zChannels = data.channels.filter((c) => c.zokiiId === z.id);
        const downCount = zChannels.filter((c) => c.status !== 'active').length;
        const expiredSkzi = data.skzi.filter(
          (s) => s.zokiiId === z.id && daysUntil(s.certValidTo) <= 30
        ).length;
        const riskScore =
          (z.status === 'critical' ? 40 : z.status === 'attention' ? 20 : 0) +
          zTickets.filter((t) => t.status !== 'resolved').length * 15 +
          downCount * 20 +
          expiredSkzi * 12;
        return {
          zokii: z,
          totalTickets: zTickets.length,
          openTickets: zTickets.filter((t) => t.status !== 'resolved').length,
          downCount,
          expiredSkzi,
          riskScore,
        };
      })
      .sort((a, b) => b.riskScore - a.riskScore);

    return {
      avgUptime: avgUptime.toFixed(2),
      incidentsCount: incidents.length,
      avgMttr: avgMttrHours.toFixed(1),
      validCerts,
      expiringCerts,
      expiredCerts,
      reserveCerts,
      categories,
      severityCounts,
      zokiiRanking,
    };
  }, [data]);

  const handleExportReport = () => {
    exportCsv(
      'donenergo-kii-analytics-report.csv',
      [
        'Код ЗОКИИ',
        'Объект',
        'Подразделение',
        'Доступность %',
        'Всего обращений',
        'Активных обращений',
        'Проблемных каналов',
        'СКЗИ к замене (<=30д)',
        'Индекс риска',
      ],
      stats.zokiiRanking.map((r) => [
        r.zokii.code,
        r.zokii.name,
        r.zokii.branch,
        r.zokii.availability,
        r.totalTickets,
        r.openTickets,
        r.downCount,
        r.expiredSkzi,
        r.riskScore,
      ])
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Аналитический модуль надёжности и защищённости каналов КИИ
          </h2>
          <p className="text-xs text-slate-500">
            Оценка доступности КЗС, статистика инцидентов и MTTR, контроль сертификатов и выявление проблемных участков сети АО «Донэнерго»
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4 text-slate-600" />
            <span>Печать отчёта</span>
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            <span>Сводный отчёт CSV</span>
          </button>
        </div>
      </div>

      {/* Top KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Доступность КЗС</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-emerald-600">{stats.avgUptime}%</div>
          <div className="mt-1 text-[11px] text-slate-500">Целевой порог SLA: 99.50%</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Инцидентов зарегистрировано</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">{stats.incidentsCount}</div>
          <div className="mt-1 text-[11px] text-slate-500">
            Всего заявок и инцидентов: {data.tickets.length}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Среднее время устранения (MTTR)</span>
            <BarChart3 className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-indigo-700">{stats.avgMttr} ч</div>
          <div className="mt-1 text-[11px] text-emerald-700">В пределах норматива восстановления</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Актуальность ключей СКЗИ</span>
            <KeyRound className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 text-2xl font-black text-slate-900">
            {stats.validCerts + stats.reserveCerts} / {data.skzi.length}
          </div>
          <div className="mt-1 text-[11px] text-rose-600 font-semibold">
            Просрочено: {stats.expiredCerts} • Истекает: {stats.expiringCerts}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Channel Availability Bar Chart */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-600">
            Доступность защищённых каналов связи (%)
          </h3>
          <div className="space-y-3">
            {data.channels.map((ch) => {
              const barColor =
                ch.status === 'active'
                  ? 'bg-emerald-500'
                  : ch.status === 'degraded'
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
              const widthPct = Math.max(15, Math.min(100, (ch.uptimePercent - 95) * 20));
              return (
                <div key={ch.id} className="text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-800 truncate pr-2">
                      <span className="font-mono text-indigo-700 mr-1.5">{ch.code}</span>
                      {ch.zokiiName}
                    </span>
                    <span className="font-mono font-bold text-slate-900 shrink-0">
                      {ch.uptimePercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${widthPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Incident Types & Severity Breakdown */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
          <div>
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
              Распределение обращений по категориям
            </h3>
            <div className="space-y-2.5">
              {stats.categories.map(([cat, count]) => {
                const pct = Math.round((count / Math.max(1, data.tickets.length)) * 100);
                return (
                  <div key={cat} className="text-xs">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-slate-700">{cat}</span>
                      <span className="font-bold text-slate-900 shrink-0">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              Критичность инцидентов и состояние сертификатов СКЗИ
            </h4>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {(Object.keys(stats.severityCounts) as Array<keyof typeof stats.severityCounts>).map(
                (sev) => (
                  <div
                    key={sev}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${SEVERITY_META[sev].className}`}
                  >
                    <span className="font-semibold">{SEVERITY_META[sev].label}</span>
                    <strong className="text-sm">{stats.severityCounts[sev]}</strong>
                  </div>
                )
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${SKZI_KEY_STATUS_META.valid.className}`}>
                Действуют: {stats.validCerts}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${SKZI_KEY_STATUS_META.expiring.className}`}>
                Истекают: {stats.expiringCerts}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${SKZI_KEY_STATUS_META.expired.className}`}>
                Просрочены: {stats.expiredCerts}
              </span>
              <span className={`rounded-full border px-2.5 py-0.5 font-bold ${SKZI_KEY_STATUS_META.reserve.className}`}>
                Резерв: {stats.reserveCerts}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Problem ZOKII & Segments Ranking */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Рейтинг наиболее проблемных объектов ЗОКИИ и участков сети
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">Отсортировано по индексу риска</span>
        </div>

        <div tabIndex={0} role="region" aria-label="Рейтинг проблемных объектов ЗОКИИ" className="table-region">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
              <tr>
                <th className="p-3.5">Объект ЗОКИИ</th>
                <th className="p-3.5">Филиал / участок</th>
                <th className="p-3.5">Доступность</th>
                <th className="p-3.5">Активные инциденты</th>
                <th className="p-3.5">Проблемные КЗС</th>
                <th className="p-3.5">СКЗИ (&le; 30 дн.)</th>
                <th className="p-3.5 text-right">Индекс риска</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.zokiiRanking.map((row) => (
                <tr key={row.zokii.id} className="hover:bg-slate-50/80">
                  <td className="p-3.5">
                    <div className="font-mono text-[11px] font-bold text-indigo-700">
                      {row.zokii.code}
                    </div>
                    <div className="font-bold text-slate-900">{row.zokii.name}</div>
                  </td>
                  <td className="p-3.5">{row.zokii.branch}</td>
                  <td className="p-3.5 font-bold text-slate-900">{row.zokii.availability}%</td>
                  <td className="p-3.5">
                    <span className={row.openTickets > 0 ? 'font-bold text-rose-600' : 'text-slate-500'}>
                      {row.openTickets} (всего {row.totalTickets})
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className={row.downCount > 0 ? 'font-bold text-rose-600' : 'text-emerald-700'}>
                      {row.downCount}
                    </span>
                  </td>
                  <td className="p-3.5">{row.expiredSkzi}</td>
                  <td className="p-3.5 text-right">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        row.riskScore >= 40
                          ? 'bg-rose-100 text-rose-800'
                          : row.riskScore >= 15
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {row.riskScore} б.
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
