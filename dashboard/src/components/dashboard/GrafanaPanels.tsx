import React, { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { env } from '../../lib/env';
import { parseGrafanaUrl, buildPanelUrl, buildOpenUrl, type TimeRange } from '../../features/overview-analytics/grafanaUrl';

interface GrafanaPanelsProps {
  /** Owner id to scope the charts to, or 'All' for platform-wide numbers. */
  scope: string;
}

const SMALL: { id: number; title: string; cls: string }[] = [
  { id: 7, title: 'Projects by Status', cls: 'cb-fill-5' },
  { id: 8, title: 'Budget by Status', cls: 'cb-fill-6' },
  { id: 6, title: 'Required Skills', cls: 'cb-fill-4' },
];

function Frame({ src, title, height }: { src: string | null; title: string; height: number }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative w-full overflow-hidden rounded-2xl" style={{ height }}>
      {!loaded && <div className="absolute inset-0 animate-pulse rounded-2xl bg-[color:var(--cb-paper)]/10" />}
      {src ? (
        <iframe
          src={src}
          title={`${title} (Grafana)`}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          className={`h-full w-full border-0 transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-xs opacity-70">Grafana is not configured</div>
      )}
    </div>
  );
}

/** Grafana panels laid out as one dark timeline card plus three small cards. */
export const GrafanaPanels: React.FC<GrafanaPanelsProps> = ({ scope }) => {
  const [range, setRange] = useState<TimeRange>('30d');
  const parsed = useMemo(() => parseGrafanaUrl(env.VITE_GRAFANA_URL), []);
  const vars = useMemo(() => ({ owner_id: scope }), [scope]);
  const url = (panelId: number, theme: 'dark' | 'light') =>
    parsed.ok ? buildPanelUrl(parsed, { panelId, range, refresh: '1m', theme, vars, ownerId: scope } as never) : null;
  const openUrl = parsed.ok ? buildOpenUrl(parsed, { range, vars, ownerId: scope } as never) : null;

  return (
    <div id="analytics" className="flex flex-col gap-3">
      <div className="cb-analytics rounded-3xl p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="cb-display text-2xl">Analytics</h2>
            <p className="cb-muted-on-dark mt-0.5 text-sm">Project creation timeline</p>
          </div>
          <div className="flex items-center gap-2">
            {openUrl && (
              <a href={openUrl} target="_blank" rel="noopener noreferrer" aria-label="Open in Grafana" className="cb-seg rounded-full p-2">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <div className="cb-seg flex rounded-full p-1 text-xs" role="radiogroup" aria-label="Time range">
              {(['24h', '7d', '30d'] as TimeRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={range === r}
                  onClick={() => setRange(r)}
                  className={`rounded-full px-2.5 py-1 font-medium transition-colors ${range === r ? 'cb-seg-on' : ''}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-3">
          <Frame src={url(5, 'dark')} title="Project Creation Timeline" height={140} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 gap-3">
        {SMALL.map((p) => (
          <div key={p.id} className={`${p.cls} rounded-3xl p-3`}>
            <h4 className="px-1 pb-2 text-sm font-semibold">{p.title}</h4>
            <Frame src={url(p.id, 'light')} title={p.title} height={110} />
          </div>
        ))}
      </div>
    </div>
  );
};
