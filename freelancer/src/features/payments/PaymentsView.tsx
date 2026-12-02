import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Clock, Lock, Wallet } from "lucide-react";
import { profileApi } from "../../services/profile/api";
import { projectApi } from "../../services/project/api";
import type { PortfolioSummary } from "../../services/profile/types";
import type { ProjectScope } from "../../services/project/types";
import { formatCurrencyINR } from "../../lib/format";

interface PaymentsViewProps {
  onOpenWorkspace: (projectId: string) => void;
  onOpenRadar: () => void;
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Full-page payment tracking: released payouts, escrow holds and funded open work. */
export const PaymentsView: React.FC<PaymentsViewProps> = ({ onOpenWorkspace, onOpenRadar }) => {
  const { data: portfolio, isLoading } = useQuery<PortfolioSummary>({
    queryKey: ["profile", "verified-work"],
    queryFn: () => profileApi.getVerifiedWork(),
    staleTime: 30_000,
  });
  const { data: projects = [] } = useQuery<ProjectScope[]>({
    queryKey: ["projects", "realtime-list"],
    queryFn: () => projectApi.getProjects(),
    staleTime: 30_000,
  });

  const released = portfolio?.records ?? [];
  const releasedTotal = portfolio?.escrowEarningsReleased ?? 0;
  const held = projects.filter((p) => !["draft", "open", "completed"].includes(p.projectState));
  const open = projects.filter((p) => p.projectState === "open");
  const heldTotal = held.reduce((s, p) => s + (p.budget || 0), 0);
  const openTotal = open.reduce((s, p) => s + (p.budget || 0), 0);

  const summary = [
    { label: "Total released", value: releasedTotal, note: `${released.length} payout${released.length === 1 ? "" : "s"}`, tint: "cb-fill-1" },
    { label: "Held in escrow", value: heldTotal, note: `${held.length} active task${held.length === 1 ? "" : "s"}`, tint: "cb-fill-4" },
    { label: "Open funded tasks", value: openTotal, note: `${open.length} available`, tint: "cb-fill-2" },
  ];

  return (
    <div className="flex-1 space-y-4 px-4 py-5 text-foreground sm:px-8 lg:pr-10">
      <header>
        <h1 className="cb-display text-3xl sm:text-4xl">Payments</h1>
        <p className="mt-1 text-sm text-muted">Every payout and escrow hold on your tasks.</p>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Payment summary">
        {summary.map((s) => (
          <div key={s.label} className={`${s.tint} rounded-3xl px-5 py-4`}>
            <p className="text-sm font-semibold">{s.label}</p>
            <p className="cb-display mt-1 text-3xl tabular-nums">{formatCurrencyINR(s.value)}</p>
            <p className="text-xs opacity-80">{s.note}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start">
        <section className="rounded-3xl border border-line bg-card px-5 py-4 cb-soft-shadow" aria-label="Released payouts">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" /> Released payouts
            </h2>
            <span className="text-xs tabular-nums text-muted">{released.length}</span>
          </div>
          {isLoading ? (
            <div className="h-16 animate-pulse rounded-2xl cb-track" role="status" aria-label="Loading payouts" />
          ) : released.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              <Wallet className="mx-auto mb-2 h-5 w-5" aria-hidden="true" />
              No payouts yet. Payments appear here after an owner approves your work.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {released.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{r.projectTitle}</span>
                    <span className="block text-xs text-muted">{formatDate(r.completedAt)}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-success">
                    +{formatCurrencyINR(r.payoutAmount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-card px-5 py-4 cb-soft-shadow" aria-label="Escrow holds">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Lock className="h-4 w-4 text-warning" aria-hidden="true" /> Escrow holds
            </h2>
            <span className="text-xs tabular-nums text-muted">{held.length}</span>
          </div>
          {held.length === 0 ? (
            <div className="flex items-center justify-between gap-3 py-4">
              <p className="text-sm text-muted">No funds held right now.</p>
              <button type="button" onClick={onOpenRadar} className="cb-pill cb-pill-solid">
                Browse tasks
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {held.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{p.title}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Escrow {p.escrowState.replace("_", " ")}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums">{formatCurrencyINR(p.budget)}</span>
                    <button
                      type="button"
                      onClick={() => onOpenWorkspace(p.id)}
                      className="cb-pill cb-pill-outline h-8 px-3 text-xs"
                      aria-label={`Open workspace for ${p.title}`}
                    >
                      Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
