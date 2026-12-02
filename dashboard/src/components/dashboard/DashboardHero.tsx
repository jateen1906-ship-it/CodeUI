import React from 'react';

export interface DashboardHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Small facts shown under the description. */
  highlights?: { label: string; value: React.ReactNode }[];
}

/** Page banner: forest-green panel, serif title, sage brand arch. */
export const DashboardHero: React.FC<DashboardHeroProps> = ({ eyebrow, title, description, actions, highlights }) => (
  <section className="cb-forest cb-enter relative overflow-hidden rounded-[2rem] px-7 py-9 sm:px-10 sm:py-11">
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-16 -right-10 h-72 w-72 text-[var(--cb-sage)] opacity-25 sm:h-96 sm:w-96"
    >
      <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
    </svg>

    <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <span className="inline-flex items-center rounded-full bg-[var(--cb-sage)] px-3 py-1 text-xs font-medium text-[var(--cb-ink)]">
            {eyebrow}
          </span>
        )}
        <h2 className="cb-display mt-5 text-5xl sm:text-6xl">{title}</h2>
        {description && <p className="cb-muted-on-dark mt-4 text-base leading-relaxed">{description}</p>}
        {highlights && highlights.length > 0 && (
          <div className="mt-7 flex flex-wrap gap-10 text-sm">
            {highlights.map((item) => (
              <div key={item.label}>
                <p className="cb-display text-3xl tabular-nums">{item.value}</p>
                <p className="cb-muted-on-dark mt-1">{item.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  </section>
);
