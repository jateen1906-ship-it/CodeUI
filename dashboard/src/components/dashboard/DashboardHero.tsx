import React from 'react';

export interface DashboardHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** Small facts shown under the description. */
  highlights?: { label: string; value: React.ReactNode }[];
}

/** Editorial page header: serif title, short description, hairline rule. */
export const DashboardHero: React.FC<DashboardHeroProps> = ({ eyebrow, title, description, actions, highlights }) => (
  <section className="cb-enter flex flex-col gap-6 border-b border-border pb-8 pt-2 lg:flex-row lg:items-end lg:justify-between">
    <div className="max-w-2xl">
      {eyebrow && <p className="cb-eyebrow">{eyebrow}</p>}
      <h2 className="cb-display mt-3 text-5xl text-foreground sm:text-6xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-muted-foreground">{description}</p>}
      {highlights && highlights.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-8 text-sm">
          {highlights.map((item) => (
            <div key={item.label}>
              <p className="text-xl font-medium tabular-nums text-foreground">{item.value}</p>
              <p className="text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
  </section>
);
