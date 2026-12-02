import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/card';
import { Skeleton } from '../ui/skeleton';

export interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'money';
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  /** Soft colour fill (1-6). */
  tint?: 1 | 2 | 3 | 4 | 5 | 6;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  hint,
  icon,
  tone = 'default',
  isLoading = false,
  error = null,
  onRetry,
  tint,
  className = '',
}) => {
  return (
    <Card
      className={`relative rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5 border-border bg-card cb-soft-shadow ${className}`}
    >
      <CardHeader className="relative p-5 pb-1">
        <div className="flex items-center justify-between gap-2">
          <CardDescription className="text-lg font-semibold text-foreground">
            {label}
          </CardDescription>
          {icon && (
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full ${
                tint
                  ? `cb-fill-${tint} text-foreground`
                  : tone === 'money'
                    ? 'cb-sage-soft text-money'
                    : 'bg-secondary text-foreground'
              }`}
            >
              {icon}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2 pt-2" role="status" aria-label={`Loading ${label}`}>
            <Skeleton height={30} width="60%" className="rounded-lg" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-center justify-between text-danger pt-2 gap-2"
          >
            <div className="flex items-center gap-1.5 text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Failed to load</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                aria-label={`Retry loading ${label}`}
                className="text-xs text-foreground underline hover:text-accent cursor-pointer p-1"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            )}
          </div>
        ) : (
          <CardTitle
            className={`pt-1 cb-display text-5xl tabular-nums ${
              'text-foreground'
            }`}
          >
            {value}
          </CardTitle>
        )}
      </CardHeader>

      {hint && !error && (
        <CardFooter className="px-5 pb-5 pt-0 text-sm text-muted-foreground">
          {isLoading ? (
            <Skeleton height={14} width="45%" className="rounded-md" />
          ) : (
            <span className="truncate">{hint}</span>
          )}
        </CardFooter>
      )}
    </Card>
  );
};
