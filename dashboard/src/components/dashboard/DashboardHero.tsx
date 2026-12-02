import React from 'react';
import { Sparkles } from 'lucide-react';

export interface DashboardHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Small stat pills shown under the description. */
  highlights?: { label: string; value: React.ReactNode }[];
}

/** Gradient banner shown at the top of dashboard pages. Presentational only. */
export const DashboardHero: React.FC<DashboardHeroProps> = ({ eyebrow, title, description, actions, highlights }) => (
  <section className="cb-hero cb-enter px-6 py-7 sm:px-8 sm:py-9">
    <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full cb-hero-ring cb-float" />
    <div aria-hidden="true" className="pointer-events-none absolute right-24 bottom-[-3rem] h-32 w-32 rounded-full cb-hero-ring cb-float [animation-delay:1.5s]" />
    <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 rounded-full cb-hero-chip px-3 py-1 text-[11px] font-medium uppercase tracking-wider cb-hero-muted backdrop-blur">
            <Sparkles className="h-3 w-3 cb-lime-icon" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
        <h2 className="mt-3 text-2xl font-bold tracking-tight cb-on-brand sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-relaxed cb-hero-muted">{description}</p>}
        {highlights && highlights.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {highlights.map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 rounded-xl cb-hero-chip px-3 py-1.5 text-xs cb-hero-muted backdrop-blur"
              >
                <span className="font-semibold tabular-nums cb-on-brand">{item.value}</span>
                {item.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  </section>
);
