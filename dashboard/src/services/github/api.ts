import { http } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import type { RepoStatusResponse, ConnectRepoResponse } from './types';
import { adaptRepoStatusResponse, adaptConnectRepoResponse } from './adapters';

export interface OwnerRepository {
  id: number;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
  description: string | null;
}

const MAX_REPO_PAGES = 10;

/** Extracts "owner/name" from a GitHub URL or an "owner/name" string. */
export function parseRepoFullName(input: string): string | null {
  const trimmed = (input || '').trim().replace(/\.git$/, '').replace(/\/+$/, '');
  const match =
    trimmed.match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/i) ||
    trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  return match ? `${match[1]}/${match[2]}` : null;
}

function isNoConnection(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}

export const githubApi = {
  getRepoStatus: async (projectId: string): Promise<RepoStatusResponse> => {
    const res = await http.get<any>(`/api/v1/projects/${projectId}/github/status`);
    return adaptRepoStatusResponse(res);
  },

  /** GitHub authorization URL for this project (owner must open it in the browser). */
  getAuthorizeUrl: async (projectId: string): Promise<string> => {
    const res = await http.get<{ authorize_url: string }>(
      `/api/v1/github/oauth/authorize-url?project_id=${encodeURIComponent(projectId)}`
    );
    return res.authorize_url;
  },

  /** Repositories visible to the owner's GitHub connection; throws 404 if not authorized yet. */
  listRepositories: async (page = 1, perPage = 50): Promise<{ items: OwnerRepository[]; hasNext: boolean }> => {
    const res = await http.get<any>(`/api/v1/github/repositories?page=${page}&per_page=${perPage}`);
    const items: OwnerRepository[] = (Array.isArray(res?.items) ? res.items : []).map((r: any) => ({
      id: Number(r.github_repository_id),
      fullName: String(r.full_name),
      defaultBranch: String(r.default_branch || ''),
      isPrivate: Boolean(r.is_private),
      description: r.description ?? null,
    }));
    return { items, hasNext: Boolean(res?.has_next_page) };
  },

  connectRepository: async (projectId: string, repo: { id: number; fullName: string }): Promise<ConnectRepoResponse> => {
    const res = await http.post<any>(`/api/v1/projects/${projectId}/github/connect`, {
      github_repository_id: repo.id,
      full_name: repo.fullName,
    });
    return adaptConnectRepoResponse(res);
  },

  /**
   * Connects a repository given its URL. If the owner has not authorized GitHub yet, returns
   * `not_connected` with the authorization URL to open.
   */
  connectRepo: async (projectId: string, repoUrl: string): Promise<ConnectRepoResponse> => {
    const fullName = parseRepoFullName(repoUrl);
    if (!fullName) {
      return {
        status: 'error',
        authorizeUrl: null,
        repo: null,
        error: { code: 'REPO_NOT_FOUND', message: 'Enter a GitHub repository URL like https://github.com/owner/repo.' },
      };
    }

    let found: OwnerRepository | null = null;
    try {
      for (let page = 1; page <= MAX_REPO_PAGES && !found; page += 1) {
        const { items, hasNext } = await githubApi.listRepositories(page);
        found = items.find((r) => r.fullName.toLowerCase() === fullName.toLowerCase()) ?? null;
        if (!hasNext) break;
      }
    } catch (err) {
      if (!isNoConnection(err)) throw err;
      return {
        status: 'not_connected',
        authorizeUrl: await githubApi.getAuthorizeUrl(projectId),
        repo: null,
        error: null,
      };
    }

    if (!found) {
      return {
        status: 'error',
        authorizeUrl: null,
        repo: null,
        error: {
          code: 'REPO_NOT_FOUND',
          message: `${fullName} is not accessible with your connected GitHub account.`,
        },
      };
    }
    return githubApi.connectRepository(projectId, found);
  },
};

export const connectRepo = githubApi.connectRepo;
export const getRepoStatus = githubApi.getRepoStatus;
