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
    darkCardClass: string;
    iconBgClass: string;
    description: string;
  }
> = {
  admin: {
    label: 'Администратор ИС',
    shortLabel: 'Админ',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
    darkCardClass: 'border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-zinc-100',
    iconBgClass: 'bg-rose-600 text-white',
    description: 'Полное управление реестрами, пользователями, ролями и параметрами системы',
  },
  security: {
    label: 'Специалист ИБ',
    shortLabel: 'ИБ',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-300',
    darkCardClass: 'border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/20 text-zinc-100',
    iconBgClass: 'bg-teal-600 text-white',
    description: 'Контроль СКЗИ, ключей/сертификатов, ИБ-инцидентов и смены криптоключей',
  },
  operator: {
    label: 'Дежурный оператор',
    shortLabel: 'Оператор',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    darkCardClass: 'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-zinc-100',
    iconBgClass: 'bg-amber-600 text-white',
    description: 'Приём обращений и сигналов мониторинга, приоритеты, назначение исполнителей',
  },
  engineer: {
    label: 'Сетевой инженер',
    shortLabel: 'Инженер',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300',
    darkCardClass: 'border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-zinc-100',
    iconBgClass: 'bg-cyan-600 text-white',
    description: 'Настройка КЗС, выполнение назначенных заявок, ТО и восстановление связи',
  },
  director: {
    label: 'Руководитель',
    shortLabel: 'Руководитель',
    badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-300',
    darkCardClass: 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-zinc-100',
    iconBgClass: 'bg-emerald-600 text-white',
    description: 'Аналитика надёжности и защищённости КИИ, SLA, проблемные участки, отчёты',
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
    department: 'Служба ИБ (Отдел КИИ)',
  },
  {
    role: 'operator',
    name: 'Кузнецов Д. С.',
    email: 'kuznetsov@donenergo.ru',
    department: 'ЦУС АО «Донэнерго»',
  },
  {
    role: 'engineer',
    name: 'Морозов И. П.',
    email: 'morozov@donenergo.ru',
    department: 'Ростовские ГЭС (РГЭС)',
  },
  {
    role: 'director',
    name: 'Лебедев В. А.',
    email: 'lebedev@donenergo.ru',
    department: 'Дирекция по ИТ и ИБ',
  },
];

export const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; badgeClass: string; colBg: string; dotClass: string }
> = {
  new: {
    label: 'Зарегистрирована',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    colBg: 'bg-zinc-100 border-zinc-200',
    dotClass: 'bg-sky-500',
  },
  assigned: {
    label: 'Назначена',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    colBg: 'bg-teal-50/40 border-teal-200',
    dotClass: 'bg-teal-600',
  },
  in_progress: {
    label: 'В работе',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    colBg: 'bg-amber-50/40 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  review: {
    label: 'Проверка связи',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    colBg: 'bg-violet-50/40 border-violet-200',
    dotClass: 'bg-violet-500',
  },
  resolved: {
    label: 'Устранена',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    colBg: 'bg-emerald-50/40 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
};

export const SEVERITY_META: Record<TicketSeverity, { label: string; className: string; borderClass: string }> = {
  critical: {
    label: 'Критическая',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    borderClass: 'border-l-rose-600',
  },
  high: {
    label: 'Высокая',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    borderClass: 'border-l-amber-500',
  },
  medium: {
    label: 'Средняя',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
    borderClass: 'border-l-sky-500',
  },
  low: {
    label: 'Низкая',
    className: 'bg-zinc-100 text-zinc-700 border-zinc-200',
    borderClass: 'border-l-zinc-400',
  },
};

export const PRIORITY_META: Record<TicketPriority, { label: string; className: string }> = {
  P1: { label: 'P1 — Экстренный (2 ч)', className: 'bg-rose-600 text-white' },
  P2: { label: 'P2 — Высокий (6 ч)', className: 'bg-amber-600 text-white' },
  P3: { label: 'P3 — Штатный (24 ч)', className: 'bg-teal-700 text-white' },
  P4: { label: 'P4 — Плановый (72 ч)', className: 'bg-zinc-600 text-white' },
};

export const SKZI_KEY_STATUS_META: Record<SkziKeyStatus, { label: string; className: string }> = {
  valid: { label: 'Действует', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  expiring: { label: 'Истекает < 30 дн.', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  expired: { label: 'Просрочен / блокировка', className: 'bg-rose-50 text-rose-800 border-rose-200' },
  reserve: { label: 'Резерв (склад ИБ)', className: 'bg-zinc-100 text-zinc-700 border-zinc-200' },
};

export const WORK_TYPE_LABELS: Record<MaintenanceWorkType, string> = {
  key_rotation: 'Плановая смена криптоключей',
  preventive_to: 'Регламентное ТО канала и шлюза',
  cert_renewal: 'Перевыпуск сертификата СКЗИ',
  firmware_update: 'Обновление ПО криптошлюза',
};

export const MAINTENANCE_STATUS_META: Record<MaintenanceStatus, { label: string; className: string }> = {
  planned: { label: 'Запланировано', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  in_progress: { label: 'Выполняется', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  completed: { label: 'Выполнено', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  overdue: { label: 'Просрочено', className: 'bg-rose-50 text-rose-800 border-rose-200' },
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
    { id: 'dashboard', label: 'Центр управления' },
    { id: 'registry', label: 'ЗОКИИ и каналы КЗС' },
    { id: 'tickets', label: 'Заявки и инциденты' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'maintenance', label: 'Регламент и ТО' },
    { id: 'analytics', label: 'Аналитика и отчёты' },
    { id: 'users', label: 'Персонал и филиалы' },
  ],
  security: [
    { id: 'dashboard', label: 'Сводка ИБ' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'registry', label: 'ЗОКИИ и каналы КЗС' },
    { id: 'tickets', label: 'Инциденты и заявки' },
    { id: 'maintenance', label: 'Смена ключей и ТО' },
    { id: 'analytics', label: 'Аналитика защищённости' },
  ],
  operator: [
    { id: 'dashboard', label: 'Пульт дежурного' },
    { id: 'tickets', label: 'Диспетчерская заявок' },
    { id: 'registry', label: 'ЗОКИИ и каналы КЗС' },
    { id: 'maintenance', label: 'График ТО и ключей' },
    { id: 'analytics', label: 'Контроль SLA' },
  ],
  engineer: [
    { id: 'dashboard', label: 'Рабочий стол' },
    { id: 'tickets', label: 'Мои заявки и сбои' },
    { id: 'registry', label: 'Карточки ЗОКИИ и КЗС' },
    { id: 'skzi', label: 'Учёт СКЗИ на узлах' },
    { id: 'maintenance', label: 'План ТО и работ' },
  ],
  director: [
    { id: 'dashboard', label: 'Исполнительная сводка' },
    { id: 'analytics', label: 'Аналитика и отчёты' },
    { id: 'registry', label: 'Реестр ЗОКИИ и КЗС' },
    { id: 'skzi', label: 'Состояние СКЗИ' },
    { id: 'tickets', label: 'Инциденты и SLA' },
    { id: 'users', label: 'Структура филиалов' },
  ],
};
