import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PENDING_PREFIX = 'cb:pending-repo:';

/** Project whose repository connection was started in this tab (used when GitHub reports an error). */
function pendingProjectId(): string | null {
  try {
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith(PENDING_PREFIX)) {
        const id = key.slice(PENDING_PREFIX.length);
        if (UUID_RE.test(id)) return id;
      }
    }
  } catch {
    // sessionStorage unavailable
  }
  return null;
}

/**
 * Landing route for GitHub Service's OAuth redirect
 * (FRONTEND_OAUTH_SUCCESS_URL / FRONTEND_OAUTH_FAILURE_URL). Sends the owner back to the project.
 */
export const GithubCallbackPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const status = params.get('status');
    const fromQuery = params.get('project_id');
    const projectId = fromQuery && UUID_RE.test(fromQuery) ? fromQuery : pendingProjectId();

    if (!projectId) {
      navigate('/owner', { replace: true });
      return;
    }
    if (status === 'connected') {
      navigate(`/owner/projects/${projectId}?github=connected`, { replace: true });
    } else {
      const code = (params.get('code') || 'GITHUB_OAUTH_FAILED').replace(/[^A-Z0-9_]/gi, '').slice(0, 60);
      navigate(`/owner/projects/${projectId}?github=error&code=${encodeURIComponent(code)}`, { replace: true });
    }
  }, [params, navigate]);

  return (
    <div className="flex items-center justify-center gap-2 py-24 text-sm text-text-muted">
      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
      Finishing GitHub connection…
    </div>
  );
};

export default GithubCallbackPage;
