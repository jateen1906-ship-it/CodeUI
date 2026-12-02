import { http } from '../../lib/http';

/**
 * Client for Admin Service (`/api/v1/admin/*`, admin role only).
 * Every call goes to the real backend; there are no mock fallbacks for moderation.
 */

export type ReportTargetType = 'USER' | 'PROJECT' | 'SUBMISSION' | 'OTHER';
export type ReportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ReportResolution = 'RESOLVED' | 'DISMISSED';

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminProject {
  id: string;
  title: string;
  ownerId: string;
  status: string;
  budget: number | null;
  currency: string;
  createdAt: string;
  assignedFreelancerId: string | null;
}

export interface AuditEvent {
  id: string;
  serviceName: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  projectId: string | null;
  outcome: string;
  requestId: string | null;
  createdAt: string;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  severity: string;
  status: string;
  resolutionNotes: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AdminAction {
  id: string;
  adminId: string;
  actionType: string;
  targetType: string;
  targetId: string;
  reason: string;
  outcome: string;
  createdAt: string;
}

const str = (value: unknown, fallback = ''): string =>
  value === null || value === undefined ? fallback : String(value);
const strOrNull = (value: unknown): string | null =>
  value === null || value === undefined || value === '' ? null : String(value);

export function adaptAdminUser(raw: any): AdminUser {
  return {
    id: str(raw?.id),
    fullName: str(raw?.full_name ?? raw?.displayName, 'Unnamed user'),
    email: str(raw?.email),
    role: str(raw?.role).toLowerCase(),
    isActive: raw?.is_active !== false,
    isVerified: Boolean(raw?.is_verified),
    createdAt: str(raw?.created_at),
  };
}

export function adaptAdminProject(raw: any): AdminProject {
  const budget = Number(raw?.budget);
  return {
    id: str(raw?.id),
    title: str(raw?.title, 'Untitled project'),
    ownerId: str(raw?.owner_id),
    status: str(raw?.status).toUpperCase(),
    budget: raw?.budget !== undefined && raw?.budget !== null && Number.isFinite(budget) ? budget : null,
    currency: str(raw?.currency, 'INR'),
    createdAt: str(raw?.created_at),
    assignedFreelancerId: strOrNull(raw?.active_assignment?.freelancer_id),
  };
}

export function adaptAuditEvent(raw: any): AuditEvent {
  return {
    id: str(raw?.id),
    serviceName: str(raw?.service_name),
    actorId: strOrNull(raw?.actor_id),
    actorRole: strOrNull(raw?.actor_role),
    action: str(raw?.action),
    resourceType: str(raw?.resource_type),
    resourceId: strOrNull(raw?.resource_id),
    projectId: strOrNull(raw?.project_id),
    outcome: str(raw?.outcome),
    requestId: strOrNull(raw?.request_id),
    createdAt: str(raw?.created_at),
  };
}

export function adaptReport(raw: any): ModerationReport {
  return {
    id: str(raw?.id),
    reporterId: str(raw?.reporter_id),
    targetType: str(raw?.target_type),
    targetId: str(raw?.target_id),
    reason: str(raw?.reason),
    severity: str(raw?.severity),
    status: str(raw?.status),
    resolutionNotes: strOrNull(raw?.resolution_notes),
    resolvedBy: strOrNull(raw?.resolved_by),
    resolvedAt: strOrNull(raw?.resolved_at),
    createdAt: str(raw?.created_at),
  };
}

export function adaptAdminAction(raw: any): AdminAction {
  return {
    id: str(raw?.id),
    adminId: str(raw?.admin_id),
    actionType: str(raw?.action_type),
    targetType: str(raw?.target_type),
    targetId: str(raw?.target_id),
    reason: str(raw?.reason),
    outcome: str(raw?.outcome),
    createdAt: str(raw?.created_at),
  };
}

function adaptPaged<T>(raw: any, adapt: (item: any) => T, page: number, pageSize: number): Paged<T> {
  const items = Array.isArray(raw?.items) ? raw.items.map(adapt) : [];
  const total = Number.isFinite(Number(raw?.total)) ? Number(raw.total) : items.length;
  const size = Number(raw?.page_size) || pageSize;
  return {
    items,
    total,
    page: Number(raw?.page) || page,
    pageSize: size,
    totalPages: Number(raw?.total_pages) || Math.max(1, Math.ceil(total / size)),
  };
}

function query(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

/** Admin Service fans out to other services, so allow more than the default 3.5 s. */
const TIMEOUT = { timeoutMs: 15000 };

export const adminApi = {
  listUsers: async (page = 1, pageSize = 20, role?: string): Promise<Paged<AdminUser>> => {
    const raw = await http.get<any>(
      `/api/v1/admin/users${query({ page, page_size: pageSize, role: role ? role.toUpperCase() : undefined })}`,
      TIMEOUT
    );
    return adaptPaged(raw, adaptAdminUser, page, pageSize);
  },

  suspendUser: async (userId: string, reason: string): Promise<void> => {
    await http.post(`/api/v1/admin/users/${encodeURIComponent(userId)}/suspend`, { reason }, TIMEOUT);
  },

  restoreUser: async (userId: string, reason: string): Promise<void> => {
    await http.post(`/api/v1/admin/users/${encodeURIComponent(userId)}/restore`, { reason }, TIMEOUT);
  },

  listProjects: async (page = 1, pageSize = 20, status?: string): Promise<Paged<AdminProject>> => {
    const raw = await http.get<any>(
      `/api/v1/admin/projects${query({ page, page_size: pageSize, status })}`,
      TIMEOUT
    );
    return adaptPaged(raw, adaptAdminProject, page, pageSize);
  },

  listAuditLogs: async (limit = 50, serviceName?: string): Promise<{ total: number; items: AuditEvent[] }> => {
    const raw = await http.get<any>(
      `/api/v1/admin/audit-logs${query({ limit, service_name: serviceName })}`,
      TIMEOUT
    );
    const items = Array.isArray(raw?.items) ? raw.items.map(adaptAuditEvent) : [];
    return { total: Number(raw?.total) || items.length, items };
  },

  listReports: async (status?: string): Promise<ModerationReport[]> => {
    const raw = await http.get<any>(`/api/v1/admin/reports${query({ status })}`, TIMEOUT);
    return Array.isArray(raw) ? raw.map(adaptReport) : [];
  },

  createReport: async (input: {
    targetType: ReportTargetType;
    targetId: string;
    reason: string;
    severity: ReportSeverity;
  }): Promise<ModerationReport> => {
    const raw = await http.post<any>(
      '/api/v1/admin/reports',
      {
        target_type: input.targetType,
        target_id: input.targetId,
        reason: input.reason,
        severity: input.severity,
      },
      TIMEOUT
    );
    return adaptReport(raw);
  },

  resolveReport: async (reportId: string, status: ReportResolution, notes: string): Promise<ModerationReport> => {
    const raw = await http.post<any>(
      `/api/v1/admin/reports/${encodeURIComponent(reportId)}/resolve`,
      { status, resolution_notes: notes },
      TIMEOUT
    );
    return adaptReport(raw);
  },

  listActions: async (limit = 100): Promise<AdminAction[]> => {
    const raw = await http.get<any>(`/api/v1/admin/actions${query({ limit })}`, TIMEOUT);
    return Array.isArray(raw) ? raw.map(adaptAdminAction) : [];
  },
};
