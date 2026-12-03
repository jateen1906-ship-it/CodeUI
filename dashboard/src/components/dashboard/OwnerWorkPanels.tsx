import React from 'react';
import { GrafanaPanels } from './GrafanaPanels';
import { Link } from 'react-router-dom';
import { ArrowUpRight, FolderGit2, Plus } from 'lucide-react';
import type { Project, ProjectStatus } from '../../services/project/types';
import { formatMoney, formatRelativeTime } from '../../lib/format';

const STATUS: { status: ProjectStatus; label: string }[] = [
  { status: 'draft', label: 'Draft' },
  { status: 'open', label: 'Open' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'in_review', label: 'In review' },
  { status: 'completed', label: 'Completed' },
];

interface OwnerWorkPanelsProps {
  projects: Project[];
  isLoading: boolean;
  onPostProject: () => void;
  /** Grafana owner scope (user id or 'All'). */
  scope: string;
}

/** Active work, pipeline and native analytics for the owner overview. */
export const OwnerWorkPanels: React.FC<OwnerWorkPanelsProps> = ({ projects, isLoading, onPostProject, scope }) => {
  const active = [...projects]
    .filter((p) => p.status !== 'completed')
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    
    .slice(0, 2);
  const total = projects.length;
  const committed = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const counts = STATUS.map((s) => ({ ...s, count: projects.filter((p) => p.status === s.status).length }));
  return (
    <section className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-stretch" aria-label="Project activity">
      {/* Left column */}
      <div className="flex h-full flex-col gap-3">
        <div className="cb-fill-1 rounded-3xl px-5 py-4">
          <div className="flex items-center justify-between">
            <h3 className="cb-display text-2xl">Active Work</h3>
            <a href="#projects" className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
              All projects <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          {isLoading ? (
            <div className="mt-4 h-14 animate-pulse rounded-2xl bg-card/40" role="status" aria-label="Loading projects" />
          ) : active.length === 0 ? (
            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="text-base">No active projects yet.</p>
              <button type="button" onClick={onPostProject} className="cb-pill cb-pill-solid">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create your first project
              </button>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-[color:var(--text)]/10">
              {active.map((p) => (
                <li key={p.id}>
                  <Link to={`/owner/projects/${p.id}`} className="group block py-2.5">
                    <span className="block truncate text-base group-hover:underline">{p.title}</span>
                    <span className="mt-1 flex items-center gap-2 text-sm opacity-80">
                      <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                      {p.freelancerName ? `With ${p.freelancerName}` : 'No developer yet'} ·{' '}
                      {STATUS.find((s) => s.status === p.status)?.label ?? p.status} · {formatMoney(p.budget)}
                      {p.updatedAt ? ` · ${formatRelativeTime(p.updatedAt)}` : ''}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-1 flex-col rounded-3xl border border-border bg-white px-5 py-4 text-[#1f1f1f] shadow-sm">
          <h3 className="cb-display text-2xl">Pipeline</h3>
          <p className="mt-1 text-sm">
            {total} project{total === 1 ? '' : 's'} · {formatMoney(committed)} committed
          </p>
          <ul className="mt-4 grid flex-1 grid-cols-1 content-around gap-x-10 gap-y-3 sm:grid-cols-2">
            {counts.map((step) => (
              <li key={step.status}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span>{step.label}</span>
                  <span className="tabular-nums">{step.count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-[var(--cb-panel)] transition-[width] duration-700"
                    style={{ width: total ? `${Math.max((step.count / total) * 100, step.count ? 8 : 0)}%` : '0%' }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Right column: live Grafana panels */}
      <GrafanaPanels scope={scope} />
    </section>
  );
};
