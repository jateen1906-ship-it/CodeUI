import React from 'react';

export interface DashboardHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Small facts shown under the description. */
  highlights?: { label: string; value: React.ReactNode }[];
}

/** Page header: large serif title, short description, pill actions on the right. */
export const DashboardHero: React.FC<DashboardHeroProps> = ({ eyebrow, title, description, actions, highlights }) => (
  <section className="cb-enter flex flex-col gap-5 pt-2 lg:flex-row lg:items-end lg:justify-between">
    <div className="max-w-2xl">
      {eyebrow && <p className="sr-only">{eyebrow}</p>}
      <h2 className="cb-display text-3xl text-foreground sm:text-4xl">{title}</h2>
      {description && <p className="mt-2 text-sm text-muted-foreground sm:text-base">{description}</p>}
      {highlights && highlights.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-10 text-sm">
          {highlights.map((item) => (
            <div key={item.label}>
              <p className="cb-display text-3xl tabular-nums">{item.value}</p>
              <p className="mt-1 text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-3 lg:mt-12">{actions}</div>}
  </section>
);
