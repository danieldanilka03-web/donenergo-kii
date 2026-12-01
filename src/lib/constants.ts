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
    cardClass: string;
    iconBgClass: string;
    description: string;
  }
> = {
  admin: {
    label: 'Администратор ИС',
    shortLabel: 'Админ',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    cardClass: 'border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-950',
    iconBgClass: 'bg-rose-600 text-white',
    description: 'Полное управление реестрами, пользователями, ролями и параметрами системы',
  },
  security: {
    label: 'Специалист ИБ',
    shortLabel: 'ИБ',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    cardClass: 'border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-950',
    iconBgClass: 'bg-indigo-600 text-white',
    description: 'Контроль СКЗИ, ключей/сертификатов, ИБ-инцидентов и смены криптоключей',
  },
  operator: {
    label: 'Дежурный оператор',
    shortLabel: 'Оператор',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    cardClass: 'border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-950',
    iconBgClass: 'bg-amber-500 text-white',
    description: 'Приём обращений и сигналов мониторинга, приоритеты, назначение исполнителей',
  },
  engineer: {
    label: 'Сетевой инженер',
    shortLabel: 'Инженер',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    cardClass: 'border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-sky-950',
    iconBgClass: 'bg-sky-600 text-white',
    description: 'Настройка КЗС, выполнение назначенных заявок, ТО и восстановление связи',
  },
  director: {
    label: 'Руководитель',
    shortLabel: 'Руководитель',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    cardClass: 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-950',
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
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    colBg: 'bg-slate-100/80 border-slate-200',
    dotClass: 'bg-blue-500',
  },
  assigned: {
    label: 'Назначена',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    colBg: 'bg-indigo-50/60 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  in_progress: {
    label: 'В работе',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    colBg: 'bg-amber-50/60 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  review: {
    label: 'Проверка связи',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
    colBg: 'bg-purple-50/60 border-purple-200',
    dotClass: 'bg-purple-500',
  },
  resolved: {
    label: 'Устранена',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    colBg: 'bg-emerald-50/60 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
};

export const SEVERITY_META: Record<TicketSeverity, { label: string; className: string }> = {
  critical: { label: 'Критическая', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  high: { label: 'Высокая', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  medium: { label: 'Средняя', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  low: { label: 'Низкая', className: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const PRIORITY_META: Record<TicketPriority, { label: string; className: string }> = {
  P1: { label: 'P1 — Экстренный (2 ч)', className: 'bg-rose-600 text-white' },
  P2: { label: 'P2 — Высокий (6 ч)', className: 'bg-orange-500 text-white' },
  P3: { label: 'P3 — Штатный (24 ч)', className: 'bg-blue-600 text-white' },
  P4: { label: 'P4 — Плановый (72 ч)', className: 'bg-slate-500 text-white' },
};

export const SKZI_KEY_STATUS_META: Record<SkziKeyStatus, { label: string; className: string }> = {
  valid: { label: 'Действует', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  expiring: { label: 'Истекает < 30 дн.', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  expired: { label: 'Просрочен / блокировка', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  reserve: { label: 'Резерв (склад ИБ)', className: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export const WORK_TYPE_LABELS: Record<MaintenanceWorkType, string> = {
  key_rotation: 'Плановая смена криптоключей',
  preventive_to: 'Регламентное ТО канала и шлюза',
  cert_renewal: 'Перевыпуск сертификата СКЗИ',
  firmware_update: 'Обновление ПО криптошлюза',
};

export const MAINTENANCE_STATUS_META: Record<MaintenanceStatus, { label: string; className: string }> = {
  planned: { label: 'Запланировано', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  in_progress: { label: 'Выполняется', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  completed: { label: 'Выполнено', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  overdue: { label: 'Просрочено', className: 'bg-rose-100 text-rose-800 border-rose-200' },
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
    { id: 'dashboard', label: 'Сводка' },
    { id: 'registry', label: 'Реестр ЗОКИИ и каналы' },
    { id: 'tickets', label: 'Заявки и инциденты' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'maintenance', label: 'Регламент и смена ключей' },
    { id: 'analytics', label: 'Аналитика и отчёты' },
    { id: 'users', label: 'Сотрудники и подразделения' },
  ],
  security: [
    { id: 'dashboard', label: 'Сводка ИБ' },
    { id: 'skzi', label: 'СКЗИ и ключи' },
    { id: 'registry', label: 'Реестр ЗОКИИ и каналы' },
    { id: 'tickets', label: 'Инциденты и заявки' },
    { id: 'maintenance', label: 'Смена ключей и ТО' },
    { id: 'analytics', label: 'Аналитика защищённости' },
  ],
  operator: [
    { id: 'dashboard', label: 'Пульт дежурного' },
    { id: 'tickets', label: 'Диспетчерская заявок' },
    { id: 'registry', label: 'ЗОКИИ и каналы' },
    { id: 'maintenance', label: 'График ТО и ключей' },
    { id: 'analytics', label: 'Мониторинг SLA' },
  ],
  engineer: [
    { id: 'dashboard', label: 'Сводка инженера' },
    { id: 'tickets', label: 'Мои заявки и инциденты' },
    { id: 'registry', label: 'Карточки ЗОКИИ и КЗС' },
    { id: 'skzi', label: 'Учёт СКЗИ на узлах' },
    { id: 'maintenance', label: 'План ТО и работ' },
  ],
  director: [
    { id: 'dashboard', label: 'Сводка руководства' },
    { id: 'analytics', label: 'Аналитика и отчёты' },
    { id: 'registry', label: 'Реестр ЗОКИИ и КЗС' },
    { id: 'skzi', label: 'Состояние СКЗИ' },
    { id: 'tickets', label: 'Инциденты и SLA' },
    { id: 'users', label: 'Подразделения' },
  ],
};
