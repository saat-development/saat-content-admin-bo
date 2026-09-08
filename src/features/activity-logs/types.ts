export type AuditLogProject = 'WATER' | 'WASH';

export type AuditLogProjectFilter = AuditLogProject | 'GLOBAL';

export type AuditLogActor = {
  id: string;
  fullName: string;
  email: string;
} | null;

export type AuditLog = {
  id: string;
  actorUserId: string | null;
  actor: AuditLogActor;
  project: AuditLogProject | null;
  action: string;
  entityType: string;
  entityId: string | null;
  description: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

export type AuditLogListParams = {
  page?: number;
  limit?: number;
  actorUserId?: string;
  project?: AuditLogProjectFilter;
  action?: string;
  entityType?: string;
  fromDate?: string;
  toDate?: string;
};

export type AuditLogExportParams = Omit<AuditLogListParams, 'page' | 'limit'>;

export type AuditLogListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AuditLogListResponse = {
  data: AuditLog[];
  meta: AuditLogListMeta;
};

export type ActivityLogSummary = {
  total: number;
  today: number;
  contentChanges: number;
  systemAuth: number;
};
