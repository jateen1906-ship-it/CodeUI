import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Inbox, UserRound } from 'lucide-react';
import { getFreelancer } from '../../../services/talent/api';
import type { ProjectApplication } from '../../../services/project/api';
import { formatRelativeTime } from '../../../lib/format';

const STATUS_STYLE: Record<ProjectApplication['status'], string> = {
  PENDING: 'cb-fill-4',
  ACCEPTED: 'cb-fill-1',
  REJECTED: 'cb-track',
  WITHDRAWN: 'cb-track',
};

const STATUS_LABEL: Record<ProjectApplication['status'], string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Hired',
  REJECTED: 'Declined',
  WITHDRAWN: 'Withdrawn',
};

interface ApplicationsPanelProps {
  applications: ProjectApplication[];
  isLoading: boolean;
  error: string | null;
  canDecide: boolean;
  busyId: string | null;
  onViewProfile: (application: ProjectApplication) => void;
  onAccept: (application: ProjectApplication) => void;
  onReject: (application: ProjectApplication) => void;
}

/** Freelancers who asked to be hired for this project. */
export const ApplicationsPanel: React.FC<ApplicationsPanelProps> = ({
  applications,
  isLoading,
  error,
  canDecide,
  busyId,
  onViewProfile,
  onAccept,
  onReject,
}) => {
  const pending = applications.filter((a) => a.status === 'PENDING').length;

  return (
    <section id="applications" className="scroll-mt-6 rounded-3xl border border-border bg-card px-5 py-4 cb-soft-shadow" aria-label="Applications">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="cb-display text-2xl">Applications</h2>
        <span className="text-xs text-muted-foreground">
          {pending} pending · {applications.length} total
        </span>
      </div>

      {isLoading ? (
        <div className="h-14 animate-pulse rounded-2xl cb-track" role="status" aria-label="Loading applications" />
      ) : error ? (
        <p role="alert" className="py-3 text-sm text-danger">
          {error}
        </p>
      ) : applications.length === 0 ? (
        <div className="flex items-center gap-3 py-4 text-sm text-muted-foreground">
          <Inbox className="h-5 w-5" aria-hidden="true" />
          No applications yet. Freelancers who apply from their task radar will appear here.
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {applications.map((a) => (
            <ApplicationRow
              key={a.id}
              application={a}
              canDecide={canDecide && a.status === 'PENDING'}
              busy={busyId === a.id}
              disabled={busyId !== null}
              onViewProfile={() => onViewProfile(a)}
              onAccept={() => onAccept(a)}
              onReject={() => onReject(a)}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

const ApplicationRow: React.FC<{
  application: ProjectApplication;
  canDecide: boolean;
  busy: boolean;
  disabled: boolean;
  onViewProfile: () => void;
  onAccept: () => void;
  onReject: () => void;
}> = ({ application, canDecide, busy, disabled, onViewProfile, onAccept, onReject }) => {
  const { data: profile } = useQuery({
    queryKey: ['freelancer-profile', application.freelancerId],
    queryFn: () => getFreelancer(application.freelancerId),
    staleTime: 60_000,
    retry: false,
  });
  const name = profile?.displayName || 'Freelancer';
  const skills = profile?.skills?.slice(0, 4) ?? [];

  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
      <span className="cb-sage flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
        <UserRound className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-foreground">{name}</span>
          <span className={`${STATUS_STYLE[application.status]} rounded-full px-2 py-0.5 text-[10px] font-medium`}>
            {STATUS_LABEL[application.status]}
          </span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {profile ? `${profile.verifiedWorkCount} verified work · ` : ''}
          {skills.join(', ') || 'No skills listed'}
          {application.createdAt ? ` · applied ${formatRelativeTime(application.createdAt)}` : ''}
        </span>
        {application.message && (
          <span className="mt-1 block text-xs italic text-muted-foreground">“{application.message}”</span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={onViewProfile} className="cb-pill cb-pill-outline h-8 px-3 text-xs">
          View profile
        </button>
        {canDecide && (
          <>
            <button
              type="button"
              onClick={onReject}
              disabled={disabled}
              className="cb-pill cb-pill-outline h-8 px-3 text-xs disabled:opacity-50"
              aria-label={`Decline ${name}`}
            >
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              disabled={disabled}
              className="cb-pill cb-pill-solid h-8 px-3 text-xs disabled:opacity-50"
              aria-label={`Accept ${name}`}
            >
              {busy ? 'Hiring…' : 'Accept'}
            </button>
          </>
        )}
      </span>
    </li>
  );
};
