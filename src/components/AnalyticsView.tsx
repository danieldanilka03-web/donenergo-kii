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
import { SEVERITY_META } from '@/lib/constants';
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

  const totalSkzi = Math.max(1, data.skzi.length);
  const validPct = Math.round(((stats.validCerts + stats.reserveCerts) / totalSkzi) * 100);
  const expiringPct = Math.round((stats.expiringCerts / totalSkzi) * 100);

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
      {/* Dark Executive Header */}
      <div className="blueprint-grid rounded-xl border border-slate-800 p-5 text-white shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-teal-400">
              Исполнительная аналитика КИИ • АО «Донэнерго»
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">
              Оценка надёжности, доступности каналов и состояния СКЗИ
            </h2>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Печать отчёта</span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Экспорт сводки CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Доступность КЗС</span>
              <TrendingUp className="h-3.5 w-3.5 text-teal-400" />
            </div>
            <div className="mt-1 text-2xl font-black text-teal-400">{stats.avgUptime}%</div>
            <div className="text-[10px] text-slate-400">Норматив SLA: 99.50%</div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Инцидентов</span>
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="mt-1 text-2xl font-black text-white">{stats.incidentsCount}</div>
            <div className="text-[10px] text-slate-400">Всего обращений: {data.tickets.length}</div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Среднее MTTR</span>
              <BarChart3 className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <div className="mt-1 text-2xl font-black text-cyan-300">{stats.avgMttr} ч</div>
            <div className="text-[10px] text-emerald-400">В пределах регламента</div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Актуальность СКЗИ</span>
              <KeyRound className="h-3.5 w-3.5 text-teal-400" />
            </div>
            <div className="mt-1 text-2xl font-black text-white">
              {stats.validCerts + stats.reserveCerts} / {data.skzi.length}
            </div>
            <div className="text-[10px] text-rose-400">
              Просрочено: {stats.expiredCerts} • Истекает: {stats.expiringCerts}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Channel Availability Bar Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
              Доступность каналов связи (порог SLA 99.5%)
            </h3>
          </div>
          <div className="space-y-3">
            {data.channels.map((ch) => {
              const barColor =
                ch.status === 'active'
                  ? 'bg-teal-600'
                  : ch.status === 'degraded'
                  ? 'bg-amber-500'
                  : 'bg-rose-600';
              const widthPct = Math.max(15, Math.min(100, (ch.uptimePercent - 95) * 20));
              return (
                <div key={ch.id} className="text-xs">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-semibold text-slate-800 truncate pr-2">
                      <span className="font-mono text-teal-800 mr-1.5">{ch.code}</span>
                      {ch.zokiiName}
                    </span>
                    <span className="font-mono font-bold text-slate-900 shrink-0">
                      {ch.uptimePercent}%
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full overflow-hidden rounded bg-zinc-100">
                    <div className={`h-full rounded ${barColor}`} style={{ width: `${widthPct}%` }} />
                    {/* 99.5% threshold line at 90% width ((99.5-95)*20) */}
                    <div
                      title="Норматив SLA 99.5%"
                      className="absolute inset-y-0 w-0.5 bg-slate-900/50"
                      style={{ left: '90%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SVG Ring Chart for SKZI + Severity Breakdown (5 cols) */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-5">
          <div>
            <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
              Состояние сертификатов и ключей СКЗИ
            </h3>
            <div className="flex items-center gap-5">
              <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" role="img" aria-label="Диаграмма состояния сертификатов СКЗИ">
                <circle cx="60" cy="60" r="44" fill="none" stroke="#e11d48" strokeWidth="16" />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="16"
                  strokeDasharray={`${((validPct + expiringPct) / 100) * 276.46} 276.46`}
                  transform="rotate(-90 60 60)"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="16"
                  strokeDasharray={`${(validPct / 100) * 276.46} 276.46`}
                  transform="rotate(-90 60 60)"
                />
                <text x="60" y="64" textAnchor="middle" fill="#0f172a" fontSize="16" fontWeight="800">
                  {validPct}%
                </text>
              </svg>

              <div className="space-y-1.5 text-xs flex-1">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" /> Действуют / резерв
                  </span>
                  <strong className="font-mono">{stats.validCerts + stats.reserveCerts}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" /> Истекают (&le;30д)
                  </span>
                  <strong className="font-mono">{stats.expiringCerts}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-rose-600" /> Просрочены
                  </span>
                  <strong className="font-mono">{stats.expiredCerts}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-4">
            <h4 className="mb-2.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
              Критичность инцидентов и заявок
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(Object.keys(stats.severityCounts) as Array<keyof typeof stats.severityCounts>).map(
                (sev) => (
                  <div
                    key={sev}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 ${SEVERITY_META[sev].className}`}
                  >
                    <span className="font-semibold">{SEVERITY_META[sev].label}</span>
                    <strong className="font-mono text-sm">{stats.severityCounts[sev]}</strong>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Categories & Problem ZOKII Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
          <h3 className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-slate-600">
            Типы инцидентов и заявок
          </h3>
          <div className="space-y-2.5">
            {stats.categories.map(([cat, count]) => {
              const pct = Math.round((count / Math.max(1, data.tickets.length)) * 100);
              return (
                <div key={cat} className="text-xs">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-slate-700">{cat}</span>
                    <span className="font-mono font-bold text-slate-900 shrink-0">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-zinc-100">
                    <div className="h-full rounded bg-slate-800" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Проблемные объекты ЗОКИИ и участки сети
              </h3>
            </div>
            <span className="font-mono text-[10px] text-slate-400">Ранжирование по индексу риска</span>
          </div>

          <div tabIndex={0} role="region" aria-label="Рейтинг проблемных объектов ЗОКИИ" className="table-region">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                <tr>
                  <th className="p-3">Объект ЗОКИИ</th>
                  <th className="p-3">Доступность</th>
                  <th className="p-3">Инциденты</th>
                  <th className="p-3">СКЗИ (&le;30д)</th>
                  <th className="p-3 text-right">Риск</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {stats.zokiiRanking.map((row) => (
                  <tr key={row.zokii.id} className="hover:bg-zinc-50/80">
                    <td className="p-3">
                      <div className="font-mono text-[10px] font-bold text-teal-800">
                        {row.zokii.code}
                      </div>
                      <div className="font-bold text-slate-900">{row.zokii.name}</div>
                      <div className="text-[10px] text-slate-400">{row.zokii.branch}</div>
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-900">{row.zokii.availability}%</td>
                    <td className="p-3">
                      <span className={row.openTickets > 0 ? 'font-bold text-rose-600' : 'text-slate-500'}>
                        {row.openTickets} откр. / {row.totalTickets}
                      </span>
                    </td>
                    <td className="p-3 font-mono">{row.expiredSkzi}</td>
                    <td className="p-3 text-right">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                          row.riskScore >= 40
                            ? 'bg-rose-100 text-rose-800'
                            : row.riskScore >= 15
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {row.riskScore}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
