import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Circle,
  GitBranch,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  UserCheck,
  BadgeCheck,
  Coins,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { ApiError } from '../../../lib/errors';
import { formatInr } from '../../review/format';
import type { ProjectDetail } from '../../../services/project/types';
import { publishProject } from '../../../services/project/api';
import { githubApi } from '../../../services/github/api';
import { paymentApi } from '../../../services/payment/api';
import { reviewApi } from '../../../services/review/api';

const PENDING_REPO_KEY = (projectId: string) => `cb:pending-repo:${projectId}`;
const ASSIGNED_STATUSES = new Set(['ASSIGNED', 'IN_PROGRESS', 'CHANGES_REQUESTED', 'COMPLETED']);

function describeError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.detail || fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

interface StepProps {
  done: boolean;
  active: boolean;
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}

const Step: React.FC<StepProps> = ({ done, active, icon, title, children }) => (
  <li className="flex gap-3">
    <div className="pt-0.5 shrink-0">
      {done ? (
        <CheckCircle2 className="w-5 h-5 text-success" aria-hidden="true" />
      ) : active ? (
        <span className="text-primary">{icon}</span>
      ) : (
        <Circle className="w-5 h-5 text-text-muted" aria-hidden="true" />
      )}
    </div>
    <div className="flex-1 min-w-0 space-y-1.5">
      <p className={`text-sm font-semibold ${done || active ? 'text-text' : 'text-text-muted'}`}>{title}</p>
      {children}
    </div>
  </li>
);

export interface ProjectWorkflowCardProps {
  project: ProjectDetail;
  /** Called after any action that changes project state, so the page can refetch. */
  onChanged: () => void;
  /** Set when the owner just returned from GitHub authorization. */
  githubJustAuthorized?: boolean;
}

/**
 * Owner-side lifecycle for one project, driven entirely by backend state:
 * repository → publish → assign developer → authorize payment → review → release & verify.
 */
export const ProjectWorkflowCard: React.FC<ProjectWorkflowCardProps> = ({
  project,
  onChanged,
  githubJustAuthorized = false,
}) => {
  const queryClient = useQueryClient();
  const status = (project.rawStatus || '').toUpperCase();
  const isAssigned = ASSIGNED_STATUSES.has(status);

  const [repoInput, setRepoInput] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(PENDING_REPO_KEY(project.id)) || project.repoUrl || '';
    } catch {
      return project.repoUrl || '';
    }
  });
  const [busy, setBusy] = useState<null | 'repo' | 'publish' | 'authorize' | 'release'>(null);
  const [error, setError] = useState<string | null>(null);
  const autoConnectTried = useRef(false);

  const repoQuery = useQuery({
    queryKey: ['github-status', project.id],
    queryFn: () => githubApi.getRepoStatus(project.id),
    staleTime: 30_000,
    retry: 1,
  });

  const paymentQuery = useQuery({
    queryKey: ['project-payment', project.id],
    queryFn: () => paymentApi.getProjectPayment(project.id, project.freelancerName || ''),
    enabled: isAssigned,
    staleTime: 10_000,
    retry: 1,
  });

  const submissionQuery = useQuery({
    queryKey: ['review-submission', project.id],
    queryFn: () => reviewApi.getCurrentSubmission(project.id, project.freelancerName || ''),
    enabled: isAssigned,
    staleTime: 10_000,
    retry: 1,
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['github-status', project.id] });
    queryClient.invalidateQueries({ queryKey: ['project-payment', project.id] });
    queryClient.invalidateQueries({ queryKey: ['review-submission', project.id] });
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    onChanged();
  };

  const connect = async (repoUrl: string) => {
    setBusy('repo');
    setError(null);
    try {
      const res = await githubApi.connectRepo(project.id, repoUrl);
      if (res.status === 'not_connected' && res.authorizeUrl) {
        // Remember the repository so it is connected automatically after GitHub returns.
        window.sessionStorage.setItem(PENDING_REPO_KEY(project.id), repoUrl);
        window.location.assign(res.authorizeUrl);
        return;
      }
      if (res.status === 'error') {
        setError(res.error?.message || 'Could not connect the repository.');
      } else {
        window.sessionStorage.removeItem(PENDING_REPO_KEY(project.id));
        setRepoInput('');
        refreshAll();
      }
    } catch (err) {
      setError(describeError(err, 'Could not connect the repository.'));
    } finally {
      setBusy(null);
    }
  };

  // After returning from GitHub authorization, finish connecting the remembered repository.
  useEffect(() => {
    if (!githubJustAuthorized || autoConnectTried.current) return;
    const pending = window.sessionStorage.getItem(PENDING_REPO_KEY(project.id));
    if (pending && repoQuery.data && repoQuery.data.status !== 'connected') {
      autoConnectTried.current = true;
      void connect(pending);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [githubJustAuthorized, repoQuery.data, project.id]);

  const run = async (kind: 'publish' | 'authorize' | 'release', action: () => Promise<unknown>, fallback: string) => {
    setBusy(kind);
    setError(null);
    try {
      await action();
      refreshAll();
    } catch (err) {
      setError(describeError(err, fallback));
    } finally {
      setBusy(null);
    }
  };

  const repoConnected = repoQuery.data?.status === 'connected';
  const payment = paymentQuery.data;
  const paymentHeld = payment?.state === 'held' || payment?.state === 'release_pending';
  const paymentReleased = payment?.state === 'released';
  const submission = submissionQuery.data;
  const submissionStatus = submission?.status ?? 'none';
  const currency = project.currency || 'INR';

  if (status === 'CANCELLED') {
    return (
      <section className="p-5 rounded-xl border border-border bg-surface">
        <p className="text-sm text-text-muted">This project was cancelled.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="workflow-heading" className="p-5 rounded-xl border border-border bg-surface space-y-4">
      <h2 id="workflow-heading" className="text-base font-bold text-text">
        Project workflow
      </h2>

      <ol className="space-y-4">
        {/* 1. Repository */}
        <Step
          done={repoConnected}
          active={!repoConnected}
          icon={<GitBranch className="w-5 h-5" />}
          title="Connect the GitHub repository (read-only)"
        >
          {repoQuery.isLoading ? (
            <p className="text-xs text-text-muted">Checking repository…</p>
          ) : repoConnected ? (
            <p className="text-xs text-text-muted">
              <span className="font-mono text-text">{repoQuery.data?.repo?.fullName}</span>
              {repoQuery.data?.repo?.defaultBranch ? ` · ${repoQuery.data.repo.defaultBranch}` : ''}. The
              developer gets a read-only snapshot; your GitHub token never leaves CodeBridge.
            </p>
          ) : (
            <form
              className="flex flex-col sm:flex-row gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (repoInput.trim()) void connect(repoInput.trim());
              }}
            >
              <label htmlFor="repo-url" className="sr-only">
                GitHub repository URL
              </label>
              <input
                id="repo-url"
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="https://github.com/owner/repository"
                className="flex-1 h-8 rounded-lg border border-border bg-surface px-3 text-xs text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
              />
              <Button type="submit" variant="primary" size="sm" disabled={busy === 'repo' || !repoInput.trim()}>
                {busy === 'repo' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitBranch className="w-3.5 h-3.5" />}
                Connect repository
              </Button>
            </form>
          )}
        </Step>

        {/* 2. Publish */}
        <Step
          done={status !== 'DRAFT' && status !== ''}
          active={status === 'DRAFT'}
          icon={<Send className="w-5 h-5" />}
          title="Publish the project"
        >
          {status === 'DRAFT' ? (
            <Button
              variant="primary"
              size="sm"
              disabled={busy === 'publish'}
              onClick={() =>
                run('publish', () => publishProject(project.id, `pub-${project.id}-${Date.now()}`), 'Could not publish the project.')
              }
            >
              {busy === 'publish' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Publish
            </Button>
          ) : (
            <p className="text-xs text-text-muted">Visible to developers.</p>
          )}
        </Step>

        {/* 3. Assign */}
        <Step
          done={isAssigned}
          active={status === 'OPEN'}
          icon={<UserCheck className="w-5 h-5" />}
          title="Select a developer"
        >
          <p className="text-xs text-text-muted">
            {isAssigned
              ? `Assigned to ${project.freelancerName || 'the selected developer'}.`
              : status === 'OPEN'
              ? 'Choose a developer from the recommendations below and click "Assign".'
              : 'Available after the project is published.'}
          </p>
        </Step>

        {/* 4. Payment */}
        <Step
          done={paymentHeld || paymentReleased}
          active={isAssigned && !paymentHeld && !paymentReleased}
          icon={<Lock className="w-5 h-5" />}
          title="Authorize payment into escrow"
        >
          {!isAssigned ? (
            <p className="text-xs text-text-muted">Available after a developer is assigned.</p>
          ) : paymentQuery.isLoading ? (
            <p className="text-xs text-text-muted">Checking escrow…</p>
          ) : paymentQuery.isError ? (
            <p className="text-xs text-danger">Escrow status is unavailable right now.</p>
          ) : paymentHeld || paymentReleased ? (
            <p className="text-xs text-text-muted">
              {formatInr(payment?.amount ?? 0)} {paymentReleased ? 'released.' : 'held in escrow until you approve the work.'}
            </p>
          ) : (
            <div className="space-y-1.5">
              <p className="text-xs text-text-muted">
                Pay securely with Razorpay (UPI, cards, netbanking). Funds stay in escrow until you approve the submission.
              </p>
              <Button
                variant="primary"
                size="sm"
                disabled={busy === 'authorize' || !(project.budget > 0)}
                onClick={() =>
                  run('authorize', () => paymentApi.authorizePayment(project.id, project.budget, currency), 'Could not authorize the payment.')
                }
              >
                {busy === 'authorize' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                Pay {formatInr(project.budget)} with Razorpay
              </Button>
            </div>
          )}
        </Step>

        {/* 5. Review */}
        <Step
          done={submissionStatus === 'approved'}
          active={submissionStatus === 'in_review'}
          icon={<BadgeCheck className="w-5 h-5" />}
          title="Review the submission"
        >
          {!isAssigned ? (
            <p className="text-xs text-text-muted">The developer submits work from their workspace.</p>
          ) : submissionStatus === 'in_review' ? (
            <Link to={`/owner/projects/${project.id}/review`}>
              <Button variant="primary" size="sm">
                Review submission
              </Button>
            </Link>
          ) : (
            <p className="text-xs text-text-muted">
              {submissionStatus === 'approved'
                ? 'Approved.'
                : submissionStatus === 'changes_requested'
                ? 'Changes requested. Waiting for the developer to resubmit.'
                : submissionStatus === 'rejected'
                ? 'Rejected.'
                : 'Waiting for the developer to submit.'}
            </p>
          )}
        </Step>

        {/* 6. Release */}
        <Step
          done={paymentReleased}
          active={submissionStatus === 'approved' && paymentHeld}
          icon={<Coins className="w-5 h-5" />}
          title="Release payment and issue the verified work record"
        >
          {paymentReleased ? (
            <p className="text-xs text-text-muted">Payment released. The developer's verified work record is on their profile.</p>
          ) : submissionStatus === 'approved' && paymentHeld ? (
            <Button
              variant="primary"
              size="sm"
              disabled={busy === 'release'}
              onClick={() => run('release', () => paymentApi.releasePayment(project.id), 'Could not release the payment.')}
            >
              {busy === 'release' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Coins className="w-3.5 h-3.5" />}
              Release {formatInr(payment?.amount ?? 0)}
            </Button>
          ) : (
            <p className="text-xs text-text-muted">Available after you approve the submission.</p>
          )}
        </Step>
      </ol>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
};

export default ProjectWorkflowCard;
