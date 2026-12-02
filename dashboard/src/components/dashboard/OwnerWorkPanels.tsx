import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, FolderGit2, Plus } from 'lucide-react';
import type { Project, ProjectStatus } from '../../services/project/types';
import { StatusChip } from './StatusChip';
import { formatMoney, formatRelativeTime } from '../../lib/format';

const PIPELINE: { status: ProjectStatus; label: string; bar: string }[] = [
  { status: 'draft', label: 'Draft', bar: 'cb-bar-1' },
  { status: 'open', label: 'Open', bar: 'cb-bar-2' },
  { status: 'in_progress', label: 'In progress', bar: 'cb-bar-3' },
  { status: 'in_review', label: 'In review', bar: 'cb-bar-4' },
  { status: 'completed', label: 'Completed', bar: 'cb-bar-5' },
];

interface OwnerWorkPanelsProps {
  projects: Project[];
  isLoading: boolean;
  onPostProject: () => void;
}

/** Active work list and status pipeline for the owner overview. */
export const OwnerWorkPanels: React.FC<OwnerWorkPanelsProps> = ({ projects, isLoading, onPostProject }) => {
  const active = [...projects]
    .filter((p) => p.status !== 'completed')
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    .slice(0, 5);
  const total = projects.length;
  const counts = PIPELINE.map((step) => ({
    ...step,
    count: projects.filter((p) => p.status === step.status).length,
  }));
  const committed = projects.reduce((sum, p) => sum + (p.budget || 0), 0);

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-3" aria-label="Project activity">
      <div className="cb-tint-1 rounded-3xl p-5 lg:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="cb-display text-2xl text-foreground">Active work</h3>
            <p className="text-xs text-muted-foreground">Most recently updated projects</p>
          </div>
          <a href="#projects" className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline">
            All projects <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {isLoading ? (
          <div className="space-y-2" role="status" aria-label="Loading projects">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-secondary" />
            ))}
          </div>
        ) : active.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-secondary px-6 py-10 text-center">
            <FolderGit2 className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">No active projects yet.</p>
            <button type="button" onClick={onPostProject} className="cb-pill cb-pill-solid">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create your first project
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {active.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/owner/projects/${p.id}`}
                  className="group flex items-center gap-4 rounded-2xl px-2 py-3 transition-colors hover:bg-secondary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground group-hover:bg-card">
                    <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{p.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.freelancerName ? `With ${p.freelancerName}` : 'No developer assigned'}
                      {p.updatedAt ? ` · ${formatRelativeTime(p.updatedAt)}` : ''}
                    </span>
                  </span>
                  <StatusChip category="project" status={p.status} size="sm" />
                  <span className="hidden w-24 text-right text-sm font-medium tabular-nums text-money sm:block">
                    {formatMoney(p.budget)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="cb-tint-2 flex flex-col rounded-3xl p-5">
        <h3 className="cb-display text-2xl text-foreground">Pipeline</h3>
        <p className="text-xs text-muted-foreground">
          {total} project{total === 1 ? '' : 's'} · {formatMoney(committed)} committed
        </p>
        <ul className="mt-5 flex flex-1 flex-col justify-between gap-3">
          {counts.map((step) => (
            <li key={step.status}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{step.label}</span>
                <span className="tabular-nums text-muted-foreground">{step.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`${step.bar} h-full rounded-full transition-[width] duration-700`}
                  style={{ width: total ? `${Math.max((step.count / total) * 100, step.count ? 6 : 0)}%` : '0%' }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
