import React, { useMemo, useState } from 'react';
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

type Range = '24h' | '7d' | '30d';
const RANGE_MS: Record<Range, number> = { '24h': 864e5, '7d': 7 * 864e5, '30d': 30 * 864e5 };

/** Smooth SVG path through points. */
function smooth(points: [number, number][]): string {
  if (points.length === 0) return '';
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!;
    const [x1, y1] = points[i]!;
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/** Buckets project activity and budget across the selected window. */
function useTimeline(projects: Project[], range: Range) {
  return useMemo(() => {
    const end = Date.now();
    const start = end - RANGE_MS[range];
    const inRange = projects
      .map((p) => ({ t: p.updatedAt ? new Date(p.updatedAt).getTime() : NaN, budget: p.budget || 0 }))
      .filter((p) => !Number.isNaN(p.t) && p.t >= start && p.t <= end)
      .sort((x, y) => x.t - y.t);
    // Running totals in update order: one point per update, starting from zero.
    let c = 0;
    let b = 0;
    const cumCount = [0, ...inRange.map(() => (c += 1))];
    const cumBudget = [0, ...inRange.map((p) => (b += p.budget))];
    if (cumCount.length < 3) {
      cumCount.push(c, c);
      cumBudget.push(b, b);
    }
    return { cumCount, cumBudget, total: c };
  }, [projects, range]);
}

function AreaChart({ series }: { series: { values: number[]; cls: string }[] }) {
  const W = 600;
  const H = 170;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" preserveAspectRatio="none" aria-hidden="true">
      {series.map(({ values, cls }, si) => {
        const max = Math.max(1, ...values);
        const pts = values.map((v, i) => [
          (i / (values.length - 1)) * W,
          H - 12 - (v / max) * (H - 30) * (1 - si * 0.18),
        ]) as [number, number][];
        const line = smooth(pts);
        return (
          <g key={si} className={cls}>
            <path d={`${line} L${W},${H} L0,${H} Z`} fill="currentColor" fillOpacity={0.22} />
            <path d={line} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}

function Donut({ parts }: { parts: { value: number; cls: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const r = 30;
  const C = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg viewBox="0 0 80 80" className="h-24 w-24" aria-hidden="true">
      <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={14} />
      {total > 0 &&
        parts.map((p, i) => {
          const len = (p.value / total) * C;
          const el = (
            <circle
              key={i}
              cx="40"
              cy="40"
              r={r}
              fill="none"
              strokeWidth={14}
              className={p.cls}
              stroke="currentColor"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 40 40)"
            />
          );
          offset += len;
          return el;
        })}
    </svg>
  );
}

interface OwnerWorkPanelsProps {
  projects: Project[];
  isLoading: boolean;
  onPostProject: () => void;
}

/** Active work, pipeline and native analytics for the owner overview. */
export const OwnerWorkPanels: React.FC<OwnerWorkPanelsProps> = ({ projects, isLoading, onPostProject }) => {
  const [range, setRange] = useState<Range>('30d');
  const timeline = useTimeline(projects, range);

  const active = [...projects]
    .filter((p) => p.status !== 'completed')
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    
    .slice(0, 2);
  const total = projects.length;
  const committed = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const counts = STATUS.map((s) => ({ ...s, count: projects.filter((p) => p.status === s.status).length }));
  const budgets = STATUS.map((s) => ({
    ...s,
    value: projects.filter((p) => p.status === s.status).reduce((sum, p) => sum + (p.budget || 0), 0),
  }));
  const maxBudget = Math.max(1, ...budgets.map((b) => b.value));
  const skills = Array.from(new Set(projects.flatMap((p) => p.tags || []))).slice(0, 6);
  const donutClasses = ['cb-c2', 'cb-c3', 'cb-c5', 'cb-c4', 'cb-c1'];
  const barClasses = ['cb-bg-c2', 'cb-bg-c1', 'cb-bg-c3', 'cb-bg-c4', 'cb-bg-c2'];

  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2" aria-label="Project activity">
      {/* Left column */}
      <div className="flex flex-col gap-5">
        <div className="cb-fill-1 rounded-3xl px-6 py-5">
          <div className="flex items-center justify-between">
            <h3 className="cb-display text-4xl">Active Work</h3>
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
                    <span className="block truncate text-lg group-hover:underline">{p.title}</span>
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

        <div className="cb-fill-2 flex-1 rounded-3xl px-6 py-5">
          <h3 className="cb-display text-4xl">Pipeline</h3>
          <p className="mt-1 text-base">
            {total} project{total === 1 ? '' : 's'} · {formatMoney(committed)} committed
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-x-10 gap-y-3 sm:grid-cols-2">
            {counts.map((step) => (
              <li key={step.status}>
                <div className="mb-1.5 flex items-center justify-between text-base">
                  <span>{step.label}</span>
                  <span className="tabular-nums">{step.count}</span>
                </div>
                <div className="cb-track h-2 overflow-hidden rounded-full">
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

      {/* Right column */}
      <div className="flex flex-col gap-5">
        <div className="cb-analytics rounded-3xl p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="cb-display text-4xl">Analytics</h3>
              <p className="cb-muted-on-dark mt-1 text-base">Project activity and committed budget</p>
            </div>
            <div className="cb-seg flex rounded-full p-1 text-sm" role="radiogroup" aria-label="Time range">
              {(['24h', '7d', '30d'] as Range[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={range === r}
                  onClick={() => setRange(r)}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${range === r ? 'cb-seg-on' : ''}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3">
            <AreaChart
              series={[
                { values: timeline.cumBudget, cls: 'cb-c1' },
                { values: timeline.cumCount, cls: 'cb-c2' },
                { values: timeline.cumCount.map((v, i) => (v + (timeline.cumBudget[i] ? 1 : 0)) / 2), cls: 'cb-c3' },
              ]}
            />
          </div>
          <p className="cb-muted-on-dark text-xs">
            {timeline.total} project update{timeline.total === 1 ? '' : 's'} in the last {range}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="cb-fill-5 rounded-3xl p-5">
            <h4 className="text-base font-semibold">Projects by Status</h4>
            <div className="mt-3 flex justify-center">
              <Donut parts={counts.map((c, i) => ({ value: c.count, cls: donutClasses[i]! }))} />
            </div>
          </div>
          <div className="cb-fill-6 rounded-3xl p-5">
            <h4 className="text-base font-semibold">Budget by Status</h4>
            <div className="mt-4 flex h-24 items-end justify-between gap-2">
              {budgets.map((b, i) => (
                <div
                  key={b.status}
                  title={`${b.label}: ${formatMoney(b.value)}`}
                  className={`${barClasses[i]} w-full rounded-md transition-[height] duration-700`}
                  style={{ height: `${Math.max((b.value / maxBudget) * 100, 8)}%` }}
                />
              ))}
            </div>
          </div>
          <div className="cb-fill-4 rounded-3xl p-5">
            <h4 className="text-base font-semibold">Required Skills</h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.length === 0 ? (
                <span className="text-sm opacity-80">No skills listed yet</span>
              ) : (
                skills.map((s) => (
                  <span key={s} className="cb-chip-cream rounded-full px-2.5 py-1 text-xs font-medium">
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
