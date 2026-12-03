import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, ExternalLink, FileArchive, GitMerge, GitPullRequest, Sparkles } from 'lucide-react';
import { http } from '../../../lib/http';
import { getAccessToken } from '../../../lib/authHeader';
import { Button } from '../../../components/ui/button';

interface AiReview {
  engine: 'gemini' | 'static';
  score: number;
  recommendation: 'APPROVED_FOR_RELEASE' | 'REVISION_REQUIRED' | 'SECURITY_ALERT';
  summary: string;
  findings: string[];
  security_issues: string[];
}

interface Artifact {
  filename: string;
  size_bytes: number;
  file_count: number;
  ai_review: AiReview | null;
}

interface PullRequest {
  number: number;
  url: string | null;
  state: 'open' | 'closed' | 'merged';
  branch: string | null;
}

const REC: Record<AiReview['recommendation'], { label: string; tone: string }> = {
  APPROVED_FOR_RELEASE: { label: 'Looks ready to approve', tone: 'text-success' },
  REVISION_REQUIRED: { label: 'Changes recommended', tone: 'text-warning' },
  SECURITY_ALERT: { label: 'Security concern', tone: 'text-danger' },
};

interface CodeDeliveryPanelProps {
  projectId: string;
  submissionId: string;
  title: string;
}

/** Uploaded zip, its AI review, and the GitHub PR flow (open → merge) before the owner approves. */
export const CodeDeliveryPanel: React.FC<CodeDeliveryPanelProps> = ({ projectId, submissionId, title }) => {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const { data: artifact, isLoading } = useQuery<Artifact | null>({
    queryKey: ['submission-artifact', submissionId],
    queryFn: async () => {
      try {
        return await http.get<Artifact>(`/api/v1/submissions/${submissionId}/artifact`);
      } catch {
        return null;
      }
    },
    enabled: !!submissionId,
  });

  const prKey = ['submission-pr', projectId, submissionId];
  const { data: pr } = useQuery<PullRequest | null>({
    queryKey: prKey,
    queryFn: async () => {
      try {
        const res = await http.get<{ pull_request: PullRequest | null }>(
          `/api/v1/projects/${projectId}/github/pull-requests?submission_id=${submissionId}`
        );
        return res.pull_request;
      } catch {
        return null;
      }
    },
    enabled: !!artifact,
  });

  const onErr = (err: any) => setError(err?.detail || err?.message || 'GitHub action failed.');

  const createPr = useMutation({
    mutationFn: () =>
      http.post<{ pull_request: PullRequest }>(`/api/v1/projects/${projectId}/github/pull-requests`, {
        submission_id: submissionId,
        title: title.slice(0, 250) || 'CodeBridge delivery',
      }, { timeoutMs: 180_000 }),
    onMutate: () => setError(null),
    onSuccess: (res) => queryClient.setQueryData(prKey, res.pull_request),
    onError: onErr,
  });

  const mergePr = useMutation({
    mutationFn: (n: number) =>
      http.post<{ pull_request: PullRequest }>(`/api/v1/projects/${projectId}/github/pull-requests/${n}/merge`, {}, { timeoutMs: 120_000 }),
    onMutate: () => setError(null),
    onSuccess: (res) => queryClient.setQueryData(prKey, res.pull_request),
    onError: onErr,
  });

  const download = async () => {
    setError(null);
    try {
      const token = getAccessToken();
      const res = await fetch(`/api/v1/submissions/${submissionId}/artifact/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Download failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = artifact?.filename || 'submission.zip';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      onErr(err);
    }
  };

  if (isLoading || !artifact) return null;
  const review = artifact.ai_review;

  return (
    <section className="space-y-4 rounded-xl border border-border bg-surface p-5" aria-label="Code delivery">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileArchive className="h-5 w-5 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-text">Code delivery</h2>
            <p className="text-xs text-text-muted">
              {artifact.filename} · {artifact.file_count} files · {(artifact.size_bytes / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={download}>
          <Download className="h-3.5 w-3.5" /> Download zip
        </Button>
      </div>

      {review && (
        <div className="space-y-2 rounded-lg border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-text">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {review.engine === 'gemini' ? 'AI code review' : 'Automated code check'}
            </span>
            <span className={`text-sm font-semibold tabular-nums ${REC[review.recommendation].tone}`}>
              {review.score}/100 · {REC[review.recommendation].label}
            </span>
          </div>
          <p className="text-sm text-text">{review.summary}</p>
          {review.security_issues.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-danger">
              {review.security_issues.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
          {review.findings.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-text-muted">
              {review.findings.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background p-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text">Pull request</p>
          <p className="text-xs text-text-muted">
            {pr?.state === 'merged'
              ? `PR #${pr.number} is merged into your repository. You can now approve the work to release payment.`
              : pr
                ? `PR #${pr.number} is open on branch ${pr.branch ?? ''}. Merge it when you're happy with the code.`
                : 'Open a pull request on your connected GitHub repository with this code.'}
          </p>
        </div>
        {pr?.url && (
          <a href={pr.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            View on GitHub <ExternalLink className="h-3 w-3" />
          </a>
        )}
        {!pr && (
          <Button size="sm" onClick={() => createPr.mutate()} disabled={createPr.isPending}>
            <GitPullRequest className="h-3.5 w-3.5" />
            {createPr.isPending ? 'Opening PR…' : 'Create pull request'}
          </Button>
        )}
        {pr?.state === 'open' && (
          <Button size="sm" onClick={() => mergePr.mutate(pr.number)} disabled={mergePr.isPending}>
            <GitMerge className="h-3.5 w-3.5" />
            {mergePr.isPending ? 'Merging…' : 'Merge pull request'}
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
};
