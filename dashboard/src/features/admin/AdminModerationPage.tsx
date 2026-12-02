import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, ShieldCheck, Flag, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Panel } from '../../components/dashboard/Panel';
import { DashboardHero } from '../../components/dashboard/DashboardHero';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { useToast } from '../../components/ui/Toast';
import { useSession } from '../session/session';
import {
  adminApi,
  AdminUser,
  ModerationReport,
  ReportResolution,
  ReportSeverity,
  ReportTargetType,
} from '../../services/admin/api';

type Tab = 'users' | 'reports' | 'projects' | 'audit' | 'actions';

const TABS: { id: Tab; label: string }[] = [
  { id: 'users', label: 'Users' },
  { id: 'reports', label: 'Reports' },
  { id: 'projects', label: 'Projects' },
  { id: 'audit', label: 'Audit log' },
  { id: 'actions', label: 'Admin actions' },
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIN_REASON = 5;

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function errorMessage(error: unknown): string {
  const err = error as { detail?: string; message?: string } | null;
  return err?.detail || err?.message || 'Request failed';
}

function shortId(id: string | null | undefined): string {
  return id ? `${id.slice(0, 8)}…` : '—';
}

const inputClass =
  'w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring';

const Pager: React.FC<{ page: number; totalPages: number; onChange: (page: number) => void }> = ({
  page,
  totalPages,
  onChange,
}) => (
  <div className="flex items-center justify-end gap-2 pt-4 text-xs text-muted-foreground">
    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
      <ChevronLeft className="w-3.5 h-3.5" />
    </Button>
    <span className="tabular-nums">
      Page {page} of {Math.max(1, totalPages)}
    </span>
    <Button
      variant="outline"
      size="sm"
      disabled={page >= totalPages}
      onClick={() => onChange(page + 1)}
      aria-label="Next page"
    >
      <ChevronRight className="w-3.5 h-3.5" />
    </Button>
  </div>
);

/* ------------------------------------------------------------------ Users */

const UsersTab: React.FC = () => {
  const { user: me } = useSession();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [role, setRole] = useState('');
  const [pending, setPending] = useState<{ user: AdminUser; action: 'suspend' | 'restore' } | null>(null);
  const [reason, setReason] = useState('');

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', page, role],
    queryFn: () => adminApi.listUsers(page, 20, role || undefined),
  });

  const moderate = useMutation({
    mutationFn: async () => {
      if (!pending) return;
      const text = reason.trim();
      if (pending.action === 'suspend') await adminApi.suspendUser(pending.user.id, text);
      else await adminApi.restoreUser(pending.user.id, text);
    },
    onSuccess: () => {
      addToast({
        type: 'success',
        title: pending?.action === 'suspend' ? 'User suspended' : 'User restored',
        description: pending?.user.email,
      });
      setPending(null);
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (error) => addToast({ type: 'error', title: 'Moderation failed', description: errorMessage(error) }),
  });

  const data = usersQuery.data;

  return (
    <Panel
      id="admin-users"
      title="Platform users"
      serviceName="identity-service"
      isLoading={usersQuery.isLoading}
      isRefreshing={usersQuery.isFetching}
      error={usersQuery.error as Error | null}
      onRefresh={() => usersQuery.refetch()}
      isEmpty={!!data && data.items.length === 0}
      emptyMessage="No users match this filter"
      actions={
        <select
          aria-label="Filter by role"
          className="rounded-xl border border-input bg-background px-2 py-1 text-xs"
          value={role}
          onChange={(event) => {
            setRole(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All roles</option>
          <option value="owner">Owners</option>
          <option value="freelancer">Freelancers</option>
          <option value="admin">Admins</option>
        </select>
      }
    >
      {pending && (
        <div className="mb-4 rounded-xl border border-border bg-secondary/40 p-4 space-y-3">
          <p className="text-sm font-medium text-foreground">
            {pending.action === 'suspend' ? 'Suspend' : 'Restore'} {pending.user.fullName} ({pending.user.email})
          </p>
          <textarea
            className={inputClass}
            rows={2}
            maxLength={1000}
            placeholder="Reason (recorded in the admin action log, min 5 characters)"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={pending.action === 'suspend' ? 'danger' : 'primary'}
              disabled={reason.trim().length < MIN_REASON || moderate.isPending}
              onClick={() => moderate.mutate()}
            >
              {moderate.isPending ? 'Saving…' : pending.action === 'suspend' ? 'Confirm suspension' : 'Confirm restore'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={moderate.isPending}
              onClick={() => {
                setPending(null);
                setReason('');
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      {data && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Role</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Joined</th>
                  <th className="py-2 font-medium sr-only">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => {
                  const isSelf = me?.id === user.id;
                  return (
                    <tr key={user.id} className="border-t border-border">
                      <td className="py-2 pr-4 text-foreground">{user.fullName}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{user.email}</td>
                      <td className="py-2 pr-4 capitalize">{user.role}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={user.isActive ? 'secondary' : 'destructive'}>
                          {user.isActive ? 'Active' : 'Suspended'}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">{formatDate(user.createdAt)}</td>
                      <td className="py-2 text-right">
                        {isSelf ? (
                          <span className="text-xs text-muted-foreground">You</span>
                        ) : user.isActive ? (
                          <Button size="sm" variant="outline" onClick={() => setPending({ user, action: 'suspend' })}>
                            <ShieldAlert className="w-3.5 h-3.5" /> Suspend
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => setPending({ user, action: 'restore' })}>
                            <ShieldCheck className="w-3.5 h-3.5" /> Restore
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </Panel>
  );
};

/* ---------------------------------------------------------------- Reports */

const ReportRow: React.FC<{ report: ModerationReport }> = ({ report }) => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState('');

  const resolve = useMutation({
    mutationFn: (status: ReportResolution) => adminApi.resolveReport(report.id, status, notes.trim()),
    onSuccess: (_data, status) => {
      addToast({ type: 'success', title: status === 'RESOLVED' ? 'Report resolved' : 'Report dismissed' });
      setOpen(false);
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (error) => addToast({ type: 'error', title: 'Could not update report', description: errorMessage(error) }),
  });

  const isOpen = report.status.toUpperCase() === 'OPEN';

  return (
    <li className="rounded-xl border border-border p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={['HIGH', 'CRITICAL'].includes(report.severity) ? 'destructive' : 'secondary'}>{report.severity}</Badge>
        <Badge variant="outline">{report.status}</Badge>
        <span className="text-xs text-muted-foreground">
          {report.targetType} · <span className="font-mono select-all">{report.targetId}</span>
        </span>
        <span className="ml-auto text-xs text-muted-foreground">{formatDate(report.createdAt)}</span>
      </div>
      <p className="text-sm text-foreground whitespace-pre-wrap break-words">{report.reason}</p>
      {report.resolutionNotes && (
        <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">
          Resolution ({formatDate(report.resolvedAt)}): {report.resolutionNotes}
        </p>
      )}
      {isOpen && !open && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          Resolve…
        </Button>
      )}
      {isOpen && open && (
        <div className="space-y-2">
          <textarea
            className={inputClass}
            rows={2}
            maxLength={2000}
            placeholder="Resolution notes (min 5 characters)"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              disabled={notes.trim().length < MIN_REASON || resolve.isPending}
              onClick={() => resolve.mutate('RESOLVED')}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark resolved
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={notes.trim().length < MIN_REASON || resolve.isPending}
              onClick={() => resolve.mutate('DISMISSED')}
            >
              <XCircle className="w-3.5 h-3.5" /> Dismiss
            </Button>
            <Button size="sm" variant="ghost" disabled={resolve.isPending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </li>
  );
};

const NewReportForm: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [targetType, setTargetType] = useState<ReportTargetType>('USER');
  const [targetId, setTargetId] = useState('');
  const [severity, setSeverity] = useState<ReportSeverity>('MEDIUM');
  const [reason, setReason] = useState('');

  const create = useMutation({
    mutationFn: () => adminApi.createReport({ targetType, targetId: targetId.trim(), reason: reason.trim(), severity }),
    onSuccess: () => {
      addToast({ type: 'success', title: 'Report filed' });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      onDone();
    },
    onError: (error) => addToast({ type: 'error', title: 'Could not file report', description: errorMessage(error) }),
  });

  const idValid = UUID_RE.test(targetId.trim());
  const valid = idValid && reason.trim().length >= MIN_REASON;

  return (
    <div className="mb-4 rounded-xl border border-border bg-secondary/40 p-4 space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <select
          aria-label="Target type"
          className={inputClass}
          value={targetType}
          onChange={(event) => setTargetType(event.target.value as ReportTargetType)}
        >
          <option value="USER">User</option>
          <option value="PROJECT">Project</option>
          <option value="SUBMISSION">Submission</option>
          <option value="OTHER">Other</option>
        </select>
        <input
          aria-label="Target ID"
          className={`${inputClass} font-mono`}
          placeholder="Target ID (UUID)"
          value={targetId}
          onChange={(event) => setTargetId(event.target.value)}
        />
        <select
          aria-label="Severity"
          className={inputClass}
          value={severity}
          onChange={(event) => setSeverity(event.target.value as ReportSeverity)}
        >
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>
      {targetId.trim() !== '' && !idValid && <p className="text-xs text-danger">Enter a valid UUID.</p>}
      <textarea
        className={inputClass}
        rows={3}
        maxLength={2000}
        placeholder="What happened? (min 5 characters)"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <div className="flex gap-2">
        <Button size="sm" variant="primary" disabled={!valid || create.isPending} onClick={() => create.mutate()}>
          {create.isPending ? 'Filing…' : 'File report'}
        </Button>
        <Button size="sm" variant="outline" disabled={create.isPending} onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

const ReportsTab: React.FC = () => {
  const [status, setStatus] = useState('OPEN');
  const [creating, setCreating] = useState(false);
  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports', status],
    queryFn: () => adminApi.listReports(status || undefined),
  });
  const reports = reportsQuery.data;

  return (
    <Panel
      id="admin-reports"
      title="Moderation reports"
      serviceName="admin-service"
      isLoading={reportsQuery.isLoading}
      isRefreshing={reportsQuery.isFetching}
      error={reportsQuery.error as Error | null}
      onRefresh={() => reportsQuery.refetch()}
      isEmpty={!creating && !!reports && reports.length === 0}
      emptyMessage="No reports in this state"
      actions={
        <>
          <select
            aria-label="Filter by status"
            className="rounded-xl border border-input bg-background px-2 py-1 text-xs"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
            <option value="DISMISSED">Dismissed</option>
            <option value="">All</option>
          </select>
          {!creating && (
            <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
              <Flag className="w-3.5 h-3.5" /> New report
            </Button>
          )}
        </>
      }
    >
      {creating && <NewReportForm onDone={() => setCreating(false)} />}
      {reports && reports.length > 0 && (
        <ul className="space-y-3">
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </ul>
      )}
    </Panel>
  );
};

/* --------------------------------------------------------------- Projects */

const ProjectsTab: React.FC = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const projectsQuery = useQuery({
    queryKey: ['admin', 'projects', page, status],
    queryFn: () => adminApi.listProjects(page, 20, status || undefined),
  });
  const data = projectsQuery.data;

  return (
    <Panel
      id="admin-projects"
      title="Projects"
      serviceName="project-service"
      isLoading={projectsQuery.isLoading}
      isRefreshing={projectsQuery.isFetching}
      error={projectsQuery.error as Error | null}
      onRefresh={() => projectsQuery.refetch()}
      isEmpty={!!data && data.items.length === 0}
      emptyMessage="No projects match this filter"
      actions={
        <select
          aria-label="Filter by status"
          className="rounded-xl border border-input bg-background px-2 py-1 text-xs"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CHANGES_REQUESTED', 'COMPLETED', 'CANCELLED'].map(
            (value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, ' ').toLowerCase()}
              </option>
            )
          )}
        </select>
      }
    >
      {data && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4 font-medium">Title</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Budget</th>
                  <th className="py-2 pr-4 font-medium">Owner</th>
                  <th className="py-2 pr-4 font-medium">Freelancer</th>
                  <th className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((project) => (
                  <tr key={project.id} className="border-t border-border">
                    <td className="py-2 pr-4 text-foreground">
                      {project.title}
                      <div className="font-mono text-[11px] text-muted-foreground select-all">{project.id}</div>
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant="outline">{project.status.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="py-2 pr-4 tabular-nums">
                      {project.budget === null ? '—' : `${project.currency} ${project.budget.toLocaleString()}`}
                    </td>
                    <td className="py-2 pr-4 font-mono text-xs text-muted-foreground" title={project.ownerId}>
                      {shortId(project.ownerId)}
                    </td>
                    <td className="py-2 pr-4 font-mono text-xs text-muted-foreground" title={project.assignedFreelancerId ?? ''}>
                      {shortId(project.assignedFreelancerId)}
                    </td>
                    <td className="py-2 text-muted-foreground">{formatDate(project.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </Panel>
  );
};

/* ------------------------------------------------------------------ Audit */

const AuditTab: React.FC = () => {
  const [service, setService] = useState('');
  const auditQuery = useQuery({
    queryKey: ['admin', 'audit', service],
    queryFn: () => adminApi.listAuditLogs(100, service || undefined),
  });
  const data = auditQuery.data;

  return (
    <Panel
      id="admin-audit"
      title="Audit log"
      serviceName="audit-service"
      isLoading={auditQuery.isLoading}
      isRefreshing={auditQuery.isFetching}
      error={auditQuery.error as Error | null}
      onRefresh={() => auditQuery.refetch()}
      isEmpty={!!data && data.items.length === 0}
      emptyMessage="No audit events recorded"
      actions={
        <select
          aria-label="Filter by service"
          className="rounded-xl border border-input bg-background px-2 py-1 text-xs"
          value={service}
          onChange={(event) => setService(event.target.value)}
        >
          <option value="">All services</option>
          {['admin-service', 'payment-service', 'review-service', 'verification-service', 'workspace-service', 'project-service'].map(
            (value) => (
              <option key={value} value={value}>
                {value}
              </option>
            )
          )}
        </select>
      }
    >
      {data && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4 font-medium">When</th>
                <th className="py-2 pr-4 font-medium">Service</th>
                <th className="py-2 pr-4 font-medium">Action</th>
                <th className="py-2 pr-4 font-medium">Resource</th>
                <th className="py-2 pr-4 font-medium">Actor</th>
                <th className="py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((event) => (
                <tr key={event.id} className="border-t border-border">
                  <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">{formatDate(event.createdAt)}</td>
                  <td className="py-2 pr-4">{event.serviceName}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{event.action}</td>
                  <td className="py-2 pr-4 text-xs text-muted-foreground">
                    {event.resourceType}
                    {event.resourceId ? ` · ${shortId(event.resourceId)}` : ''}
                  </td>
                  <td className="py-2 pr-4 text-xs text-muted-foreground" title={event.actorId ?? ''}>
                    {event.actorRole ? `${event.actorRole.toLowerCase()} ` : ''}
                    {shortId(event.actorId)}
                  </td>
                  <td className="py-2">
                    <Badge variant={event.outcome.toUpperCase() === 'SUCCESS' ? 'secondary' : 'destructive'}>
                      {event.outcome}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

/* ---------------------------------------------------------------- Actions */

const ActionsTab: React.FC = () => {
  const actionsQuery = useQuery({ queryKey: ['admin', 'actions'], queryFn: () => adminApi.listActions(100) });
  const actions = actionsQuery.data;

  return (
    <Panel
      id="admin-actions"
      title="Admin actions"
      serviceName="admin-service"
      isLoading={actionsQuery.isLoading}
      isRefreshing={actionsQuery.isFetching}
      error={actionsQuery.error as Error | null}
      onRefresh={() => actionsQuery.refetch()}
      isEmpty={!!actions && actions.length === 0}
      emptyMessage="No admin actions recorded yet"
    >
      {actions && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4 font-medium">When</th>
                <th className="py-2 pr-4 font-medium">Action</th>
                <th className="py-2 pr-4 font-medium">Target</th>
                <th className="py-2 pr-4 font-medium">Reason</th>
                <th className="py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {actions.map((action) => (
                <tr key={action.id} className="border-t border-border align-top">
                  <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">{formatDate(action.createdAt)}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{action.actionType}</td>
                  <td className="py-2 pr-4 text-xs text-muted-foreground" title={action.targetId}>
                    {action.targetType} · {shortId(action.targetId)}
                  </td>
                  <td className="py-2 pr-4 text-xs break-words max-w-xs">{action.reason}</td>
                  <td className="py-2">
                    <Badge variant="outline">{action.outcome}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

/* ------------------------------------------------------------------- Page */

function tabFromHash(hash: string): Tab {
  const id = hash.replace(/^#/, '');
  return TABS.some((item) => item.id === id) ? (id as Tab) : 'users';
}

export const AdminModerationPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTabState] = useState<Tab>(() => tabFromHash(location.hash));

  // The sidebar links to #users, #reports, ... so keep the selected tab in sync with the hash.
  useEffect(() => {
    setTabState(tabFromHash(location.hash));
  }, [location.hash]);

  useEffect(() => {
    const onHashChange = () => setTabState(tabFromHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setTab = (next: Tab) => {
    setTabState(next);
    navigate({ hash: `#${next}` }, { replace: true });
  };

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Platform admin"
        title="Admin moderation"
        description="Suspend or restore accounts, handle reports and inspect platform activity. Every action is recorded in the audit log."
      />
      <div role="tablist" aria-label="Admin sections" className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card/70 p-1.5 cb-glass w-fit">
        {TABS.map((item) => (
          <Button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            size="sm"
            variant={tab === item.id ? 'primary' : 'outline'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      {tab === 'users' && <UsersTab />}
      {tab === 'reports' && <ReportsTab />}
      {tab === 'projects' && <ProjectsTab />}
      {tab === 'audit' && <AuditTab />}
      {tab === 'actions' && <ActionsTab />}
    </div>
  );
};

export default AdminModerationPage;
