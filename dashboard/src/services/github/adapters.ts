import type { RepoStatusResponse, ConnectRepoResponse, RepoInfo } from './types';

function adaptRepository(raw: any): RepoInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const fullName = raw.full_name ?? raw.fullName;
  if (!fullName) return null;
  return {
    fullName: String(fullName),
    defaultBranch: String(raw.default_branch ?? raw.defaultBranch ?? ''),
    headCommitSha: String(raw.head_commit_sha ?? raw.headCommitSha ?? ''),
    private: Boolean(raw.is_private ?? raw.private ?? false),
    access: 'read-only',
  };
}

/** Maps GitHub Service `GET /projects/{id}/github/status`. */
export function adaptRepoStatusResponse(raw: any): RepoStatusResponse {
  if (raw && typeof raw.connected === 'boolean') {
    const repo = adaptRepository(raw.repository);
    return {
      status: raw.connected && repo ? 'connected' : 'not_connected',
      repo,
      authorizeUrl: null,
      error: null,
    };
  }
  // Legacy envelope shape `{ status, repo }`.
  return {
    status: raw?.status || 'not_connected',
    repo: adaptRepository(raw?.repo),
    authorizeUrl: raw?.authorizeUrl ?? raw?.authorize_url ?? null,
    error: raw?.error ?? null,
  };
}

/** Maps GitHub Service `POST /projects/{id}/github/connect` (returns repository metadata). */
export function adaptConnectRepoResponse(raw: any): ConnectRepoResponse {
  const repo = adaptRepository(raw?.repository ?? raw);
  return {
    status: repo ? 'connected' : 'pending',
    authorizeUrl: null,
    repo,
    error: null,
  };
}
