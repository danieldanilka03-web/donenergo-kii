import type {
  MaintenanceStatus,
  MaintenanceWorkType,
  SkziKeyStatus,
  TicketPriority,
  TicketSeverity,
  TicketStatus,
  UserRole,
} from '@/types/domain';

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    description: string;
  }
> = {
  admin: {
    label: 'Администратор',
    shortLabel: 'Админ',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Управление пользователями, реестром ЗОКИИ, каналами и правами доступа',
  },
  security: {
    label: 'Специалист ИБ',
    shortLabel: 'ИБ',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Контроль СКЗИ, ключей и сертификатов, ИБ-инциденты и аналитика',
  },
  operator: {
    label: 'Дежурный оператор',
    shortLabel: 'Оператор',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    description: 'Приём обращений и сигналов мониторинга, приоритеты и назначение исполнителей',
  },
  engineer: {
    label: 'Сетевой инженер',
    shortLabel: 'Инженер',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    description: 'Настройка КЗС, выполнение назначенных заявок и регламентного ТО',
  },
  director: {
    label: 'Руководитель',
    shortLabel: 'Руководитель',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Аналитика доступности каналов, статистика инцидентов и сводные отчёты',
  },
};

export const DEMO_ACCOUNTS: Array<{
  role: UserRole;
  name: string;
  email: string;
  department: string;
}> = [
  {
    role: 'admin',
    name: 'Волков А. И.',
    email: 'volkov@donenergo.ru',
    department: 'Исполнительный аппарат',
  },
  {
    role: 'security',
    name: 'Соколова Е. В.',
    email: 'sokolova@donenergo.ru',
    department: 'Служба ИБ',
  },
  {
    role: 'operator',
    name: 'Кузнецов Д. С.',
    email: 'kuznetsov@donenergo.ru',
    department: 'ЦУС',
  },
  {
    role: 'engineer',
    name: 'Морозов И. П.',
    email: 'morozov@donenergo.ru',
    department: 'РГЭС',
  },
  {
    role: 'director',
    name: 'Лебедев В. А.',
    email: 'lebedev@donenergo.ru',
    department: 'Дирекция по ИТ',
  },
];

export const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; badgeClass: string; colBg: string; dotClass: string }
> = {
  new: {
    label: 'Новая',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    colBg: 'bg-slate-50 border-slate-200/80',
    dotClass: 'bg-sky-500',
  },
  assigned: {
    label: 'Назначена',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    colBg: 'bg-slate-50 border-slate-200/80',
    dotClass: 'bg-blue-500',
  },
  in_progress: {
    label: 'В работе',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    colBg: 'bg-slate-50 border-slate-200/80',
    dotClass: 'bg-amber-500',
  },
  review: {
    label: 'Проверка',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    colBg: 'bg-slate-50 border-slate-200/80',
    dotClass: 'bg-violet-500',
  },
  resolved: {
    label: 'Устранена',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    colBg: 'bg-slate-50 border-slate-200/80',
    dotClass: 'bg-emerald-500',
  },
};

export const SEVERITY_META: Record<TicketSeverity, { label: string; className: string; borderClass: string }> = {
  critical: {
    label: 'Критическая',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    borderClass: 'border-l-rose-500',
  },
  high: {
    label: 'Высокая',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    borderClass: 'border-l-amber-400',
  },
  medium: {
    label: 'Средняя',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
    borderClass: 'border-l-sky-400',
  },
  low: {
    label: 'Низкая',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
    borderClass: 'border-l-slate-300',
  },
};

export const PRIORITY_META: Record<TicketPriority, { label: string; className: string }> = {
  P1: { label: 'P1 • 2 ч', className: 'bg-rose-100 text-rose-800' },
  P2: { label: 'P2 • 6 ч', className: 'bg-amber-100 text-amber-800' },
  P3: { label: 'P3 • 24 ч', className: 'bg-blue-100 text-blue-800' },
  P4: { label: 'P4 • 72 ч', className: 'bg-slate-100 text-slate-700' },
};

export const SKZI_KEY_STATUS_META: Record<SkziKeyStatus, { label: string; className: string }> = {
  valid: { label: 'Действует', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  expiring: { label: 'Истекает', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  expired: { label: 'Просрочен', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  reserve: { label: 'Резерв', className: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const WORK_TYPE_LABELS: Record<MaintenanceWorkType, string> = {
  key_rotation: 'Плановая смена криптоключей',
  preventive_to: 'Регламентное ТО канала и шлюза',
  cert_renewal: 'Перевыпуск сертификата СКЗИ',
  firmware_update: 'Обновление ПО криптошлюза',
};

export const MAINTENANCE_STATUS_META: Record<MaintenanceStatus, { label: string; className: string }> = {
  planned: { label: 'Запланировано', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  in_progress: { label: 'Выполняется', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  completed: { label: 'Выполнено', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  overdue: { label: 'Просрочено', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const TICKET_CATEGORIES = [
  'Обрыв защищённого канала связи',
  'Сбой криптошлюза / разрыв туннеля IPsec/ViPNet',
  'Истечение или компрометация ключей СКЗИ',
  'Деградация пропускной способности / высокий jitter',
  'Первичная настройка и ввод канала КЗС в эксплуатацию',
  'Плановая смена криптографических ключей',
  'Попытка НСД / аномалия сетевого трафика',
];

export const BRANCHES = [
  'Исполнительный аппарат (г. Ростов-на-Дону)',
  'Ростовские ГЭС (РГЭС)',
  'Таганрогские МЭС',
  'Шахтинские МЭС',
  'Волгодонские МЭС',
  'Новочеркасские МЭС',
  'Каменские МЭС',
  'Азовские МЭС',
];

export const ROLE_TABS: Record<
  UserRole,
  Array<{ id: string; label: string }>
> = {
  admin: [
    { id: 'dashboard', label: 'Обзор' },
    { id: 'registry', label: 'ЗОКИИ и каналы' },
    { id: 'tickets', label: 'Заявки и инциденты' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'maintenance', label: 'Регламент и ТО' },
    { id: 'analytics', label: 'Аналитика' },
    { id: 'users', label: 'Персонал' },
  ],
  security: [
    { id: 'dashboard', label: 'Обзор ИБ' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'registry', label: 'ЗОКИИ и каналы' },
    { id: 'tickets', label: 'Инциденты' },
    { id: 'maintenance', label: 'Смена ключей' },
    { id: 'analytics', label: 'Аналитика' },
  ],
  operator: [
    { id: 'dashboard', label: 'Пульт' },
    { id: 'tickets', label: 'Диспетчерская' },
    { id: 'registry', label: 'ЗОКИИ и каналы' },
    { id: 'maintenance', label: 'График ТО' },
    { id: 'analytics', label: 'Контроль SLA' },
  ],
  engineer: [
    { id: 'dashboard', label: 'Обзор' },
    { id: 'tickets', label: 'Мои задачи' },
    { id: 'registry', label: 'Карточки ЗОКИИ' },
    { id: 'skzi', label: 'Учёт СКЗИ' },
    { id: 'maintenance', label: 'План ТО' },
  ],
  director: [
    { id: 'dashboard', label: 'Сводка' },
    { id: 'analytics', label: 'Аналитика' },
    { id: 'registry', label: 'Реестр ЗОКИИ' },
    { id: 'skzi', label: 'СКЗИ' },
    { id: 'tickets', label: 'Инциденты' },
    { id: 'users', label: 'Филиалы' },
  ],
};
