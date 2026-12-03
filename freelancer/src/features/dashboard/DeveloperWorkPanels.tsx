import React from "react";
import { ArrowUpRight, Check, Circle, Compass, TerminalSquare } from "lucide-react";
import type { ProjectScope } from "../../services/project/types";
import { formatCurrencyINR } from "../../lib/format";

const STATE_LABEL: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  in_progress: "In progress",
  in_review: "In review",
  completed: "Completed",
};

interface DeveloperWorkPanelsProps {
  projects: ProjectScope[];
  skillsCount: number;
  verifiedCount: number;
  onOpenWorkspace: (projectId: string) => void;
  onOpenRadar: () => void;
  onOpenProfile: () => void;
}

/** Current work list and a getting-started checklist built from real profile data. */
export const DeveloperWorkPanels: React.FC<DeveloperWorkPanelsProps> = ({
  projects,
  skillsCount,
  verifiedCount,
  onOpenWorkspace,
  onOpenRadar,
  onOpenProfile,
}) => {
  const work = [...projects]
    .filter((p) => p.projectState !== "completed")
    .sort((a, b) => Number(b.projectState === "in_progress") - Number(a.projectState === "in_progress"))
    .slice(0, 5);
  const hasActive = projects.some((p) => p.projectState === "in_progress");

  const steps = [
    { done: skillsCount > 0, label: "Add your skills", hint: "Owners are matched to you by skill.", action: onOpenProfile },
    { done: hasActive, label: "Accept a task", hint: "Pick funded work from the radar.", action: onOpenRadar },
    { done: verifiedCount > 0, label: "Ship verified work", hint: "Approved work becomes a verified record.", action: onOpenRadar },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section className="flex h-full flex-col gap-3" aria-label="Your work">
      <div className="cb-fill-1 rounded-3xl px-5 py-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="cb-display text-2xl text-foreground">Your work</h3>
            <p className="text-xs text-muted">Tasks in progress first, then open tasks</p>
          </div>
          <button
            type="button"
            onClick={onOpenRadar}
            className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
          >
            Tasks radar <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {work.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl cb-track px-6 py-10 text-center">
            <Compass className="h-6 w-6 text-muted" aria-hidden="true" />
            <p className="text-sm text-muted">No tasks yet. Funded tasks appear in the radar.</p>
            <button type="button" onClick={onOpenRadar} className="cb-pill cb-pill-solid">
              Browse tasks
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {work.map((p) => {
              const inProgress = p.projectState === "in_progress";
              return (
                <li key={p.id} className="flex items-center gap-4 px-2 py-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      inProgress ? "bg-primary text-primary-foreground" : "cb-track text-foreground"
                    }`}
                  >
                    {inProgress ? (
                      <TerminalSquare className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Compass className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{p.title}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.ownerName ? `For ${p.ownerName}` : "Project owner"} · {STATE_LABEL[p.projectState] ?? p.projectState}
                    </span>
                  </span>
                  <span className="hidden w-24 text-right text-sm font-medium tabular-nums text-money-text sm:block">
                    {formatCurrencyINR(p.budget || 0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => (inProgress ? onOpenWorkspace(p.id) : onOpenRadar())}
                    className={`cb-pill h-9 px-4 text-xs ${inProgress ? "cb-pill-solid" : "cb-pill-outline"}`}
                  >
                    {inProgress ? "Open" : "View"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="cb-fill-2 flex flex-1 flex-col rounded-3xl px-5 py-4">
        <div className="flex items-center justify-between">
          <h3 className="cb-display text-2xl text-foreground">Getting started</h3>
          <span className="text-xs tabular-nums text-muted">
            {doneCount}/{steps.length}
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full cb-track">
          <div
            className="cb-bar-3 h-full rounded-full transition-[width] duration-700"
            style={{ width: `${(doneCount / steps.length) * 100}%` }}
          />
        </div>
        <ul className="mt-4 flex flex-1 flex-col justify-around gap-2">
          {steps.map((step) => (
            <li key={step.label}>
              <button
                type="button"
                onClick={step.action}
                className="flex w-full items-start gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:cb-track"
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    step.done ? "bg-primary text-primary-foreground" : "border border-line text-muted"
                  }`}
                >
                  {step.done ? <Check className="h-3 w-3" aria-hidden="true" /> : <Circle className="h-2 w-2" aria-hidden="true" />}
                </span>
                <span>
                  <span className={`block text-sm font-medium ${step.done ? "text-muted line-through" : "text-foreground"}`}>
                    {step.label}
                  </span>
                  <span className="block text-xs text-muted">{step.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
