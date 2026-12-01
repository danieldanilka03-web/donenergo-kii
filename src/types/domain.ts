export type UserRole = 'admin' | 'security' | 'operator' | 'engineer' | 'director';

export interface UserPublic {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  role: UserRole;
  department: string;
  position: string;
  active: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  city: string;
  headName: string;
  phone: string;
}

export type ZokiiStatus = 'normal' | 'attention' | 'critical';

export interface ZokiiObject {
  id: string;
  code: string;
  name: string;
  category: '1 категория' | '2 категория' | '3 категория';
  branch: string;
  address: string;
  responsibleId: string;
  responsibleName: string;
  status: ZokiiStatus;
  slaTarget: number;
  availability: number;
  connectionScheme: string;
  description: string;
  createdDate: string;
}

export type ChannelStatus = 'active' | 'degraded' | 'down';

export interface SecureChannel {
  id: string;
  code: string;
  name: string;
  zokiiId: string;
  zokiiName: string;
  branch: string;
  channelType: string;
  bandwidth: string;
  cryptoGateway: string;
  gatewayIp: string;
  encryptionProtocol: string;
  certSerial: string;
  certExpiresAt: string;
  status: ChannelStatus;
  uptimePercent: number;
  latencyMs: number;
  lastCheckAt: string;
  connectionTopology: string;
}

export type SkziKeyStatus = 'valid' | 'expiring' | 'expired' | 'reserve';

export interface SkziAsset {
  id: string;
  inventoryNo: string;
  name: string;
  skziType: 'Криптошлюз' | 'ПО СКЗИ' | 'Ключевой носитель';
  serialNumber: string;
  regNumber: string;
  carrierType: string;
  carrierSerial: string;
  zokiiId: string;
  zokiiName: string;
  channelId: string;
  assignedTo: string;
  certValidFrom: string;
  certValidTo: string;
  keyStatus: SkziKeyStatus;
  location: string;
  lastAuditDate: string;
}

export type TicketType = 'incident' | 'request';
export type TicketSeverity = 'critical' | 'high' | 'medium' | 'low';
export type TicketPriority = 'P1' | 'P2' | 'P3' | 'P4';
export type TicketStatus = 'new' | 'assigned' | 'in_progress' | 'review' | 'resolved';

export interface TicketHistoryEntry {
  at: string;
  by: string;
  from?: TicketStatus;
  to: TicketStatus;
  note?: string;
}

export interface Ticket {
  id: string;
  type: TicketType;
  title: string;
  zokiiId: string;
  zokiiName: string;
  channelId: string;
  channelName: string;
  branch: string;
  category: string;
  severity: TicketSeverity;
  priority: TicketPriority;
  status: TicketStatus;
  source: 'specialist' | 'monitoring';
  authorId: string;
  authorName: string;
  assigneeId: string;
  assigneeName: string;
  slaHours: number;
  deadlineAt: string;
  createdAt: string;
  resolvedAt?: string;
  description: string;
  resolutionNotes?: string;
  history: TicketHistoryEntry[];
}

export type MaintenanceWorkType =
  | 'key_rotation'
  | 'preventive_to'
  | 'cert_renewal'
  | 'firmware_update';

export type MaintenanceStatus = 'planned' | 'in_progress' | 'completed' | 'overdue';

export interface MaintenanceTask {
  id: string;
  title: string;
  workType: MaintenanceWorkType;
  zokiiId: string;
  zokiiName: string;
  channelId: string;
  skziId?: string;
  responsibleId: string;
  responsibleName: string;
  scheduledDate: string;
  status: MaintenanceStatus;
  notes: string;
  completedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  ticketId?: string;
  title: string;
  text: string;
  level: 'critical' | 'warning' | 'info';
  at: string;
  read: boolean;
  linkTab?: string;
}

export interface MonitoringLog {
  id: string;
  channelId: string;
  channelCode: string;
  channelName: string;
  zokiiName: string;
  event: string;
  isAlarm: boolean;
  latencyMs: number;
  packetLoss: number;
  tunnelState: string;
  details: string;
  at: string;
  ticketId?: string | null;
}

export interface AppDataset {
  users: UserPublic[];
  departments: Department[];
  zokii: ZokiiObject[];
  channels: SecureChannel[];
  skzi: SkziAsset[];
  tickets: Ticket[];
  maintenance: MaintenanceTask[];
  notifications: AppNotification[];
  monitoring_logs: MonitoringLog[];
}
