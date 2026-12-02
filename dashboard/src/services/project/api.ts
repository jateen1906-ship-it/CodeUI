import { http } from '../../lib/http';

export interface ProjectApplication {
  id: string;
  freelancerId: string;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
  createdAt: string;
}
import {
  ProjectsResponse,
  ProjectDetail,
  CreateProjectPayload,
} from './types';
import {
  adaptProjectDetail,
  adaptProjectsResponse,
  adaptCreateProjectRequest,
  adaptUpdateProjectRequest,
} from './adapters';
import { adaptConfirmedBrief } from '../../features/ai-brief/adapters';
import type { ConfirmedBrief } from '../../types/aiVerification';

const SHORTLIST_KEY = (projectId: string) => `cb:shortlist:${projectId}`;

function readShortlist(projectId: string): string[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_KEY(projectId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeShortlist(projectId: string, ids: string[]): void {
  try {
    window.localStorage.setItem(SHORTLIST_KEY(projectId), JSON.stringify(ids));
  } catch {
    // Storage unavailable (private mode); shortlist simply is not persisted.
  }
}

export const projectApi = {
  getProjects: async (): Promise<ProjectsResponse> => {
    const res = await http.get<any>('/api/v1/projects');
    return adaptProjectsResponse(res);
  },

  getProject: async (id: string): Promise<ProjectDetail> => {
    const res = await http.get<any>(`/api/v1/projects/${id}`);
    return adaptProjectDetail(res);
  },

  createProject: async (
    payload: CreateProjectPayload,
    idempotencyKey?: string
  ): Promise<ProjectDetail> => {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }

    const reqBody = adaptCreateProjectRequest(payload);
    const res = await http.post<any>('/api/v1/projects', reqBody, { headers });
    return adaptProjectDetail(res);
  },

  updateProject: async (
    id: string,
    payload: Partial<CreateProjectPayload>
  ): Promise<ProjectDetail> => {
    const reqBody = adaptUpdateProjectRequest(payload);
    const res = await http.patch<any>(`/api/v1/projects/${id}`, reqBody);
    return adaptProjectDetail(res);
  },

  publishProject: async (
    id: string,
    idempotencyKey?: string
  ): Promise<ProjectDetail> => {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const res = await http.post<any>(`/api/v1/projects/${id}/publish`, {}, { headers });
    return adaptProjectDetail(res);
  },

  saveBrief: async (
    id: string,
    brief: ConfirmedBrief
  ): Promise<ConfirmedBrief> => {
    const res = await http.put<any>(`/api/v1/projects/${id}/brief`, brief);
    return adaptConfirmedBrief(res);
  },

  getBrief: async (id: string): Promise<ConfirmedBrief> => {
    const res = await http.get<any>(`/api/v1/projects/${id}/brief`);
    return adaptConfirmedBrief(res);
  },

  /** Assigns a verified freelancer (user id) to an OPEN project. */
  selectFreelancer: async (projectId: string, freelancerId: string): Promise<void> => {
    // Returns the created assignment; callers refetch the project for the new status.
    // Hiring moves the project straight to IN_PROGRESS and notifies the freelancer.
    await http.post<any>(`/api/v1/projects/${projectId}/hire`, {
      freelancer_id: freelancerId,
    });
  },

  /** Freelancer applications (hire requests) for one of the owner's projects. */
  listApplications: async (projectId: string): Promise<ProjectApplication[]> => {
    const raw = await http.get<any>(`/api/v1/projects/${projectId}/applications`);
    const items: any[] = Array.isArray(raw?.items) ? raw.items : [];
    return items.map((a) => ({
      id: String(a.id),
      freelancerId: String(a.freelancer_id),
      message: a.message ?? null,
      status: String(a.status || 'PENDING').toUpperCase() as ProjectApplication['status'],
      createdAt: String(a.created_at || ''),
    }));
  },

  acceptApplication: async (projectId: string, applicationId: string): Promise<void> => {
    await http.post<any>(`/api/v1/projects/${projectId}/applications/${applicationId}/accept`, {});
  },

  rejectApplication: async (projectId: string, applicationId: string): Promise<void> => {
    await http.post<any>(`/api/v1/projects/${projectId}/applications/${applicationId}/reject`, {});
  },

  /** Shortlists are kept in this browser only (Project Service has no shortlist resource). */
  addShortlist: async (projectId: string, freelancerId: string): Promise<void> => {
    const ids = new Set(readShortlist(projectId));
    ids.add(freelancerId);
    writeShortlist(projectId, [...ids]);
  },

  removeShortlist: async (projectId: string, freelancerId: string): Promise<void> => {
    writeShortlist(
      projectId,
      readShortlist(projectId).filter((id) => id !== freelancerId)
    );
  },

  getShortlist: (projectId: string): string[] => readShortlist(projectId),

  deleteProject: async (id: string): Promise<void> => {
    try {
      await http.delete(`/api/v1/projects/${id}`);
    } catch (err: any) {
      // Fall back to cancel endpoint if DELETE is not supported by gateway route
      try {
        await http.post(`/api/v1/projects/${id}/cancel`);
      } catch {
        throw err;
      }
    }
  },
};

export const getProjects = projectApi.getProjects;
export const getProject = projectApi.getProject;
export const createProject = projectApi.createProject;
export const deleteProject = projectApi.deleteProject;
export const updateProject = projectApi.updateProject;
export const publishProject = projectApi.publishProject;
export const saveBrief = projectApi.saveBrief;
export const getBrief = projectApi.getBrief;
export const selectFreelancer = projectApi.selectFreelancer;
export const getShortlist = projectApi.getShortlist;
export const addShortlist = projectApi.addShortlist;
export const removeShortlist = projectApi.removeShortlist;
