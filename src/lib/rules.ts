import type {
  AppNotification,
  ChannelStatus,
  MaintenanceTask,
  SecureChannel,
  SkziAsset,
  Ticket,
  TicketPriority,
  TicketStatus,
  UserPublic,
  UserRole,
  ZokiiObject,
  ZokiiStatus,
} from '@/types/domain';
import { TICKET_STATUS_META } from './constants';

export const WRITABLE_KEYS = [
  'zokii',
  'channels',
  'skzi',
  'tickets',
  'maintenance',
  'departments',
] as const;

export type WritableKey = (typeof WRITABLE_KEYS)[number];

export const CAN_WRITE_KEY: Record<WritableKey, UserRole[]> = {
  zokii: ['admin', 'security', 'engineer'],
  channels: ['admin', 'security', 'engineer', 'operator'],
  skzi: ['admin', 'security', 'engineer'],
  tickets: ['admin', 'security', 'operator', 'engineer'],
  maintenance: ['admin', 'security', 'operator', 'engineer'],
  departments: ['admin'],
};

const ZOKII_STATUSES: ZokiiStatus[] = ['normal', 'attention', 'critical'];
const CHANNEL_STATUSES: ChannelStatus[] = ['active', 'degraded', 'down'];
const TICKET_STATUSES: TicketStatus[] = ['new', 'assigned', 'in_progress', 'review', 'resolved'];
const PRIORITIES: TicketPriority[] = ['P1', 'P2', 'P3', 'P4'];

export function nowTimestamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

function makeNotice(
  userId: string,
  title: string,
  text: string,
  level: AppNotification['level'],
  ticketId?: string,
  linkTab = 'tickets'
): AppNotification {
  return {
    id: 'n_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    userId,
    ticketId,
    title,
    text,
    level,
    at: nowTimestamp(),
    read: false,
    linkTab,
  };
}

export function applyCollectionWrite(
  key: WritableKey,
  incoming: unknown,
  current: unknown[],
  actor: UserPublic,
  context: {
    users: UserPublic[];
    zokii: ZokiiObject[];
    channels: SecureChannel[];
  }
): { data?: unknown[]; notes: AppNotification[]; error?: string } {
  if (!Array.isArray(incoming)) {
    return { error: 'Ожидается массив записей', notes: [] };
  }

  const role = actor.role;
  const notes: AppNotification[] = [];

  if (key === 'departments') {
    if (role !== 'admin') return { error: 'Управлять подразделениями может только администратор', notes };
    return { data: incoming, notes };
  }

  if (key === 'zokii') {
    const cur = current as ZokiiObject[];
    const inc = incoming as ZokiiObject[];
    if (role === 'admin') {
      return { data: inc, notes };
    }
    const curById = new Map(cur.map((x) => [x.id, x]));
    const incIds = new Set(inc.map((x) => x?.id));
    if (cur.some((x) => !incIds.has(x.id)) || inc.some((x) => !curById.has(x.id))) {
      return { error: 'Добавлять и удалять объекты ЗОКИИ может только администратор', notes };
    }
    const next = cur.map((item) => {
      const updated = inc.find((x) => x.id === item.id);
      if (!updated) return item;
      return {
        ...item,
        status: ZOKII_STATUSES.includes(updated.status) ? updated.status : item.status,
        connectionScheme:
          typeof updated.connectionScheme === 'string'
            ? updated.connectionScheme
            : item.connectionScheme,
        description:
          typeof updated.description === 'string' ? updated.description : item.description,
      };
    });
    return { data: next, notes };
  }

  if (key === 'channels') {
    const cur = current as SecureChannel[];
    const inc = incoming as SecureChannel[];
    if (role === 'admin' || role === 'security') {
      return { data: inc, notes };
    }
    const curById = new Map(cur.map((x) => [x.id, x]));
    const incIds = new Set(inc.map((x) => x?.id));
    if (cur.some((x) => !incIds.has(x.id)) || inc.some((x) => !curById.has(x.id))) {
      return { error: 'Добавлять и удалять каналы КЗС могут только администратор и специалист ИБ', notes };
    }
    const next = cur.map((ch) => {
      const updated = inc.find((x) => x.id === ch.id);
      if (!updated) return ch;
      return {
        ...ch,
        status: CHANNEL_STATUSES.includes(updated.status) ? updated.status : ch.status,
        connectionTopology:
          role === 'engineer' && typeof updated.connectionTopology === 'string'
            ? updated.connectionTopology
            : ch.connectionTopology,
        lastCheckAt: nowTimestamp(),
      };
    });
    return { data: next, notes };
  }

  if (key === 'skzi') {
    const cur = current as SkziAsset[];
    const inc = incoming as SkziAsset[];
    if (role === 'admin' || role === 'security') {
      return { data: inc, notes };
    }
    // Engineer can only update audit date / notes on existing SKZI
    const curById = new Map(cur.map((x) => [x.id, x]));
    const incIds = new Set(inc.map((x) => x?.id));
    if (cur.some((x) => !incIds.has(x.id)) || inc.some((x) => !curById.has(x.id))) {
      return { error: 'Регистрировать или списывать СКЗИ могут только администратор и специалист ИБ', notes };
    }
    const next = cur.map((asset) => {
      const updated = inc.find((x) => x.id === asset.id);
      if (!updated) return asset;
      return {
        ...asset,
        lastAuditDate:
          typeof updated.lastAuditDate === 'string' ? updated.lastAuditDate : asset.lastAuditDate,
        location: typeof updated.location === 'string' ? updated.location : asset.location,
      };
    });
    return { data: next, notes };
  }

  if (key === 'maintenance') {
    const cur = current as MaintenanceTask[];
    const inc = incoming as MaintenanceTask[];
    const curById = new Map(cur.map((x) => [x.id, x]));
    const incIds = new Set(inc.map((x) => x?.id));
    const isDeleting = cur.some((x) => !incIds.has(x.id));
    if (isDeleting && role !== 'admin' && role !== 'security') {
      return { error: 'Удалять регламентные работы могут только администратор и специалист ИБ', notes };
    }
    const fresh = inc.filter((x) => x && x.id && !curById.has(x.id));
    if (fresh.length && !['admin', 'security', 'operator'].includes(role)) {
      return { error: 'Создавать плановые работы ТО могут администратор, ИБ или оператор', notes };
    }
    return { data: inc, notes };
  }

  // key === 'tickets'
  const cur = current as Ticket[];
  const inc = incoming as Ticket[];
  const curById = new Map(cur.map((x) => [x.id, x]));
  const incIds = new Set(inc.map((x) => x?.id));

  if (cur.some((x) => !incIds.has(x.id)) && role !== 'admin') {
    return { error: 'Удалять заявки и инциденты может только администратор', notes };
  }

  const fresh = inc.filter((x) => x && x.id && !curById.has(x.id)).slice(0, 15);
  for (const item of fresh) {
    const existsZokii = context.zokii.some((z) => z.id === item.zokiiId);
    if (!existsZokii) {
      return { error: 'Указанный объект ЗОКИИ не найден в реестре', notes };
    }
  }

  const updatedExisting = cur.map((oldT) => {
    const nextT = inc.find((x) => x.id === oldT.id);
    if (!nextT) return oldT;

    const merged: Ticket = { ...oldT };

    // Operator / Admin / Security can set priority, SLA, assignee
    if (role === 'admin' || role === 'operator' || role === 'security') {
      if (PRIORITIES.includes(nextT.priority)) merged.priority = nextT.priority;
      if (typeof nextT.slaHours === 'number' && nextT.slaHours > 0) merged.slaHours = nextT.slaHours;
      if (typeof nextT.deadlineAt === 'string') merged.deadlineAt = nextT.deadlineAt;
      if (typeof nextT.assigneeId === 'string' && nextT.assigneeId !== oldT.assigneeId) {
        merged.assigneeId = nextT.assigneeId;
        merged.assigneeName = nextT.assigneeName || 'Назначен';
        if (nextT.assigneeId && nextT.assigneeId !== actor.id) {
          notes.push(
            makeNotice(
              nextT.assigneeId,
              `Назначена ${oldT.type === 'incident' ? 'аварийная заявка' : 'заявка'} ${oldT.id}`,
              `${oldT.title} (приоритет ${merged.priority})`,
              oldT.severity === 'critical' ? 'critical' : 'warning',
              oldT.id,
              'tickets'
            )
          );
        }
      }
    }

    // Status change permissions:
    // admin/operator/security can transition any ticket;
    // engineer can transition tickets assigned to them (or move unassigned to in_progress/review)
    const canTransition =
      role === 'admin' ||
      role === 'operator' ||
      role === 'security' ||
      (role === 'engineer' &&
        (oldT.assigneeId === actor.id || !oldT.assigneeId) &&
        ['in_progress', 'review', 'resolved'].includes(nextT.status));

    if (canTransition && TICKET_STATUSES.includes(nextT.status) && nextT.status !== oldT.status) {
      merged.status = nextT.status;
      if (nextT.status === 'resolved') {
        merged.resolvedAt = nowTimestamp();
      }
      if (typeof nextT.resolutionNotes === 'string') {
        merged.resolutionNotes = nextT.resolutionNotes;
      }
      const statusLabel = TICKET_STATUS_META[nextT.status]?.label || nextT.status;
      merged.history = [
        ...(oldT.history || []),
        {
          at: nowTimestamp(),
          by: actor.name,
          from: oldT.status,
          to: nextT.status,
          note: nextT.resolutionNotes && nextT.status === 'resolved' ? nextT.resolutionNotes : undefined,
        },
      ];

      if (oldT.authorId && oldT.authorId !== actor.id) {
        notes.push(
          makeNotice(
            oldT.authorId,
            `Заявка ${oldT.id}: статус «${statusLabel}»`,
            `${oldT.title}`,
            nextT.status === 'resolved' ? 'info' : 'warning',
            oldT.id,
            'tickets'
          )
        );
      }
    } else if (typeof nextT.resolutionNotes === 'string' && (role !== 'engineer' || oldT.assigneeId === actor.id)) {
      merged.resolutionNotes = nextT.resolutionNotes;
    }

    return merged;
  });

  // Keep deletions only for admin
  const filteredBase =
    role === 'admin' ? updatedExisting.filter((t) => incIds.has(t.id)) : updatedExisting;

  const createdItems: Ticket[] = fresh.map((item) => {
    const isDirectAssign =
      (role === 'admin' || role === 'operator') && item.assigneeId && item.assigneeId.trim() !== '';
    const status: TicketStatus = isDirectAssign ? 'assigned' : 'new';
    const created: Ticket = {
      ...item,
      status,
      authorId: actor.id,
      authorName: actor.name,
      assigneeId: isDirectAssign ? item.assigneeId : '',
      assigneeName: isDirectAssign ? item.assigneeName : 'Не назначен',
      createdAt: item.createdAt || nowTimestamp(),
      history: [
        {
          at: nowTimestamp(),
          by: actor.name,
          to: status,
          note: isDirectAssign
            ? `Создано и назначено на ${item.assigneeName}`
            : 'Обращение зарегистрировано',
        },
      ],
    };

    // Notify operators & admins about new incoming incident/request
    const targets = context.users.filter(
      (u) => (u.role === 'operator' || u.role === 'admin') && u.id !== actor.id
    );
    for (const target of targets) {
      notes.push(
        makeNotice(
          target.id,
          `Новое обращение ${created.id}`,
          `${created.title} (${created.zokiiName})`,
          created.severity === 'critical' ? 'critical' : 'warning',
          created.id,
          'tickets'
        )
      );
    }
    if (isDirectAssign && created.assigneeId !== actor.id) {
      notes.push(
        makeNotice(
          created.assigneeId,
          `Назначена заявка ${created.id}`,
          created.title,
          created.severity === 'critical' ? 'critical' : 'info',
          created.id,
          'tickets'
        )
      );
    }

    return created;
  });

  return {
    data: [...createdItems, ...filteredBase],
    notes,
  };
}
