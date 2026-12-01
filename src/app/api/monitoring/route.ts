import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  dbGetAllCollections,
  dbListUsers,
  dbSetCollection,
} from '@/lib/db';
import { nowTimestamp } from '@/lib/rules';
import type {
  AppNotification,
  MonitoringLog,
  SecureChannel,
  Ticket,
  ZokiiObject,
} from '@/types/domain';

const EVENT_PRESETS: Record<
  string,
  {
    category: string;
    severity: Ticket['severity'];
    priority: Ticket['priority'];
    slaHours: number;
    channelStatus: SecureChannel['status'];
    zokiiStatus: ZokiiObject['status'];
    tunnelState: string;
    label: string;
  }
> = {
  tunnel_down: {
    category: 'Сбой криптошлюза / разрыв туннеля IPsec/ViPNet',
    severity: 'critical',
    priority: 'P1',
    slaHours: 2,
    channelStatus: 'down',
    zokiiStatus: 'critical',
    tunnelState: 'TUNNEL DOWN',
    label: 'Критический разрыв защищённого криптотуннеля (потеря IKE SA)',
  },
  cert_expired: {
    category: 'Истечение или компрометация ключей СКЗИ',
    severity: 'critical',
    priority: 'P1',
    slaHours: 2,
    channelStatus: 'down',
    zokiiStatus: 'critical',
    tunnelState: 'CERT EXPIRED',
    label: 'Блокировка узла СКЗИ из-за истечения срока действия ключевого сертификата',
  },
  high_latency: {
    category: 'Деградация пропускной способности / высокий jitter',
    severity: 'high',
    priority: 'P2',
    slaHours: 6,
    channelStatus: 'degraded',
    zokiiStatus: 'attention',
    tunnelState: 'DEGRADED',
    label: 'Деградация канала связи: превышен порог задержки и потерь пакетов',
  },
  intrusion_alert: {
    category: 'Попытка НСД / аномалия сетевого трафика',
    severity: 'high',
    priority: 'P2',
    slaHours: 4,
    channelStatus: 'degraded',
    zokiiStatus: 'attention',
    tunnelState: 'IDS ALERT',
    label: 'Срабатывание СОВ на внешнем интерфейсе криптошлюза (аномальный трафик)',
  },
  heartbeat: {
    category: 'Штатная телеметрия КЗС',
    severity: 'low',
    priority: 'P4',
    slaHours: 72,
    channelStatus: 'active',
    zokiiStatus: 'normal',
    tunnelState: 'IPsec SA ACTIVE',
    label: 'Штатный контроль доступности канала и проверка активности СКЗИ',
  },
};

export async function GET() {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }
    const col = await dbGetAllCollections();
    return NextResponse.json({
      channels: (col.channels as SecureChannel[]) || [],
      logs: ((col.monitoring_logs as MonitoringLog[]) || []).slice(-40),
    });
  } catch (err) {
    console.error('GET /api/monitoring error:', err);
    return NextResponse.json({ error: 'Ошибка сервера мониторинга' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      channelId?: string;
      event?: string;
      latencyMs?: number;
      packetLoss?: number;
      details?: string;
    };

    const channelId = String(body.channelId || '').trim();
    const event = String(body.event || 'heartbeat').trim();
    const preset = EVENT_PRESETS[event] || EVENT_PRESETS.tunnel_down;

    const col = await dbGetAllCollections();
    const channels = (col.channels as SecureChannel[]) || [];
    const zokii = (col.zokii as ZokiiObject[]) || [];
    const tickets = (col.tickets as Ticket[]) || [];
    let notifications = (col.notifications as AppNotification[]) || [];
    let logs = (col.monitoring_logs as MonitoringLog[]) || [];

    const channel = channels.find((c) => c.id === channelId) || channels[0];
    if (!channel) {
      return NextResponse.json({ error: 'Канал связи не найден' }, { status: 404 });
    }

    const isAlarm = event !== 'heartbeat';
    const ts = nowTimestamp();
    const latency = typeof body.latencyMs === 'number' ? body.latencyMs : isAlarm ? (event === 'high_latency' ? 74 : 0) : 8;
    const loss = typeof body.packetLoss === 'number' ? body.packetLoss : isAlarm ? (event === 'high_latency' ? 5.4 : 100) : 0;
    const detailsText = String(body.details || '').trim() || preset.label;

    const updatedChannels = channels.map((c) =>
      c.id === channel.id
        ? {
            ...c,
            status: preset.channelStatus,
            latencyMs: latency,
            lastCheckAt: ts,
            uptimePercent: isAlarm
              ? Math.max(95, Number((c.uptimePercent - 0.12).toFixed(2)))
              : Math.min(99.99, Number((c.uptimePercent + 0.02).toFixed(2))),
          }
        : c
    );

    const updatedZokii = zokii.map((z) => {
      if (z.id !== channel.zokiiId) return z;
      if (isAlarm) {
        return { ...z, status: preset.zokiiStatus };
      }
      const otherDown = updatedChannels.some(
        (c) => c.zokiiId === z.id && c.status !== 'active'
      );
      return { ...z, status: otherDown ? z.status : ('normal' as const) };
    });

    let createdTicket: Ticket | null = null;
    if (isAlarm) {
      const ticketId = 'INC-MON-' + Math.floor(1000 + Math.random() * 9000);
      const deadline = new Date(Date.now() + preset.slaHours * 3600_000)
        .toISOString()
        .slice(0, 16)
        .replace('T', ' ');

      createdTicket = {
        id: ticketId,
        type: 'incident',
        title: `${preset.label} (${channel.code})`,
        zokiiId: channel.zokiiId,
        zokiiName: channel.zokiiName,
        channelId: channel.id,
        channelName: channel.code,
        branch: channel.branch,
        category: preset.category,
        severity: preset.severity,
        priority: preset.priority,
        status: 'new',
        source: 'monitoring',
        authorId: authUser.id,
        authorName: `Система мониторинга (${authUser.name.split(' ')[0]})`,
        assigneeId: '',
        assigneeName: 'Не назначен',
        slaHours: preset.slaHours,
        deadlineAt: deadline,
        createdAt: ts,
        description: `[Автоматический сигнал мониторинга КЗС] Канал ${channel.code} (${channel.cryptoGateway}, ${channel.gatewayIp}). ${detailsText}. Задержка: ${latency} мс, потери: ${loss}%.`,
        history: [
          {
            at: ts,
            by: 'Система мониторинга КЗС',
            to: 'new',
            note: `Событие ${preset.tunnelState} — ожидает распределения дежурным оператором`,
          },
        ],
      };

      tickets.unshift(createdTicket);

      const allUsers = await dbListUsers();
      const targets = allUsers.filter((u) =>
        ['admin', 'operator', 'security'].includes(u.role)
      );
      for (const u of targets) {
        notifications.push({
          id: 'n_mon_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          userId: u.id,
          ticketId: createdTicket.id,
          title: `Тревога мониторинга: ${channel.code}`,
          text: `${detailsText}. Создан инцидент ${createdTicket.id} (${preset.priority}).`,
          level: preset.severity === 'critical' ? 'critical' : 'warning',
          at: ts,
          read: false,
          linkTab: 'tickets',
        });
      }
      notifications = notifications.slice(-400);
    }

    const logItem: MonitoringLog = {
      id: 'mlog_' + Date.now(),
      channelId: channel.id,
      channelCode: channel.code,
      channelName: channel.name,
      zokiiName: channel.zokiiName,
      event,
      isAlarm,
      latencyMs: latency,
      packetLoss: loss,
      tunnelState: preset.tunnelState,
      details: detailsText,
      at: ts,
      ticketId: createdTicket ? createdTicket.id : null,
    };

    logs = [...logs, logItem].slice(-100);

    await Promise.all([
      dbSetCollection('channels', updatedChannels),
      dbSetCollection('zokii', updatedZokii),
      dbSetCollection('monitoring_logs', logs),
      ...(isAlarm
        ? [
            dbSetCollection('tickets', tickets),
            dbSetCollection('notifications', notifications),
          ]
        : []),
    ]);

    return NextResponse.json({
      ok: true,
      isAlarm,
      ticketId: createdTicket?.id ?? null,
      channelStatus: preset.channelStatus,
      message: isAlarm
        ? `Зафиксирован сбой ${channel.code}, создан инцидент ${createdTicket?.id}`
        : `Канал ${channel.code}: связь штатная (Heartbeat OK)`,
    });
  } catch (err) {
    console.error('POST /api/monitoring error:', err);
    return NextResponse.json({ error: 'Ошибка обработки сигнала мониторинга' }, { status: 500 });
  }
}
