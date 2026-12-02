import { useEffect, useRef } from "react";

export interface StepHeadingProps {
  stepKey: string | number;
  title: string;
  subtitle?: string;
}

export function StepHeading({ stepKey, title, subtitle }: StepHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [stepKey]);

  return (
    <div className="space-y-2 mb-8">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="cb-display text-4xl text-text outline-none"
      >
        {title}
      </h1>
      {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
    </div>
  );
}
