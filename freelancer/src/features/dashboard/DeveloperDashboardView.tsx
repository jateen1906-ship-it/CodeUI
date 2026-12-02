import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Award,
  Layers,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  Check,
  Clock,
  Radio,
  Server,
  FileCheck,
  ChevronRight,
  Lock,
} from "lucide-react";
import { profileApi } from "../../services/profile/api";
import { projectApi } from "../../services/project/api";
import type { PortfolioSummary } from "../../services/profile/types";
import type { ProjectScope } from "../../services/project/types";
import type { User } from "../../session/session";
import { formatCurrencyINR } from "../../lib/format";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AnalyticsSection } from "../analytics/AnalyticsSection";
import { DeveloperWorkPanels } from "./DeveloperWorkPanels";

interface DeveloperDashboardViewProps {
  user: User;
  onNavigateToRadar: () => void;
  onNavigateToWorkspace: (projectId: string) => void;
  onNavigateToProfile: () => void;
}

export const DeveloperDashboardView: React.FC<DeveloperDashboardViewProps> = ({
  user,
  onNavigateToRadar,
  onNavigateToWorkspace,
  onNavigateToProfile,
}) => {
  const [paymentsOpen, setPaymentsOpen] = useState(false);

  const { data: portfolio } = useQuery<PortfolioSummary>({
    queryKey: ["profile", "verified-work"],
    queryFn: () => profileApi.getVerifiedWork(),
    staleTime: 30_000,
  });

  const { data: projects = [] } = useQuery<ProjectScope[]>({
    queryKey: ["projects", "realtime-list"],
    queryFn: () => projectApi.getProjects(),
    staleTime: 30_000,
  });

  const { data: userSkills = [] } = useQuery<string[]>({
    queryKey: ["freelancer", "skills"],
    queryFn: () => profileApi.getFreelancerSkills(),
    staleTime: 60_000,
  });

  const verifiedProjectsCount = portfolio?.verifiedProjectsCount ?? 0;
  const releasedEarnings = portfolio?.escrowEarningsReleased ?? 0;
  const releasedRecords = portfolio?.records ?? [];
  const testPassRate: number | null = portfolio?.testPassRate ?? null;
  const skillsProvenCount = portfolio?.skillsProvenCount ?? userSkills.length;

  const inProgressProjects = projects.filter((p) => p.projectState === "in_progress");
  const openProjects = projects.filter(
    (p) => p.projectState !== "in_progress" && p.projectState !== "completed"
  );
  const totalInEscrow = inProgressProjects.reduce((sum, p) => sum + (p.budget || 0), 0);
  const totalOpenEscrow = openProjects.reduce((sum, p) => sum + (p.budget || 0), 0);

  return (
    <div className="flex-1 bg-background px-4 py-4 sm:px-8 lg:px-10 text-foreground">
      <div className="w-full space-y-5">
        {/* Page banner */}
        <section className="cb-forest cb-enter relative overflow-hidden rounded-[1.75rem] px-6 py-6 sm:px-9 sm:py-7">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -right-6 h-52 w-52 opacity-25 sm:h-64 sm:w-64 cb-arch-sage"
          >
            <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
          </svg>
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="cb-lime-chip inline-flex items-center rounded-full px-3 py-1 text-xs font-medium">
                Developer
              </span>
              <h1 className="cb-display mt-3 text-4xl sm:text-5xl">
                Hello, {(user.displayName || "there").split(" ")[0]}
              </h1>
              <p className="cb-muted-on-dark mt-2 max-w-xl text-sm leading-relaxed sm:text-base">
                Payouts, deliveries and open work in one place.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button type="button" onClick={onNavigateToProfile} className="cb-pill cb-pill-ghost-dark">
                <span>View profile</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onNavigateToRadar} className="cb-pill cb-pill-solid">
                <Radio className="h-4 w-4" aria-hidden="true" />
                <span>Browse tasks</span>
              </button>
            </div>
          </div>
        </section>

        {/* Performance & Escrow Metrics Section */}
        <section id="performance-metrics" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="cb-display text-2xl text-foreground">Summary</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 cb-stagger">
            {/* Card 1: Released Escrow Payouts (Clickable) */}
            <Card
              role="button"
              tabIndex={0}
              onClick={() => setPaymentsOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPaymentsOpen(true);
                }
              }}
              aria-label="Open payment and escrow details"
              className="cb-tint-1 rounded-3xl flex flex-col justify-between cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Total payment released
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-success-bg text-success border border-success-border">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  <span>Cleared</span>
                </span>
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground">
                  {formatCurrencyINR(releasedEarnings)}
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Paid out after the owner approves your work.
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span className="flex items-center gap-1.5 text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Escrow-backed</span>
                </span>
                <span className="text-primary dark:text-accent font-semibold inline-flex items-center gap-1 group-hover:underline">
                  <span>View payments</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </CardFooter>
            </Card>

            {/* Card 2: Projects Solved */}
            <Card className="cb-tint-2 rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Projects solved
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-info-bg text-primary dark:text-accent border border-info-border">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary dark:bg-accent" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground flex items-center gap-2">
                  <span>{verifiedProjectsCount}</span>
                  <CheckCircle2 className="h-5 w-5 text-primary dark:text-accent" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Projects approved and recorded as verified work.
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <FileCheck className="h-3.5 w-3.5 text-primary dark:text-accent" aria-hidden="true" />
                  <span>Verification records</span>
                </span>
                
              </CardFooter>
            </Card>

            {/* Card 3: Test-Gate Pass Rate */}
            <Card className="cb-tint-3 rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Test-gate pass rate
                </span>
                {testPassRate !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-success-bg text-success border border-success-border">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    <span>Reported</span>
                  </span>
                )}
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground flex items-center gap-2">
                  <span>{testPassRate === null ? "—" : `${testPassRate}%`}</span>
                  <Award className="h-5 w-5 text-primary dark:text-accent" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Share of submitted test runs that passed.
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span className="flex items-center gap-1.5 text-success">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>From submissions</span>
                </span>
                
              </CardFooter>
            </Card>

            {/* Card 4: Skills Proven */}
            <Card className="cb-tint-4 rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Skills proven
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-warning-bg text-warning border border-warning-border">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                  <span>Profile</span>
                </span>
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground flex items-center gap-2">
                  <span>{skillsProvenCount}</span>
                  <Layers className="h-5 w-5 text-warning" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Skills shown in verified work.
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span className="truncate">{userSkills.length ? `Profile: ${userSkills.slice(0, 3).join(", ")}` : "No skills on your profile yet"}</span>
                
              </CardFooter>
            </Card>

            {/* Card 5: Active In-Progress Tasks */}
            <Card className="cb-tint-5 rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Active in-progress tasks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-info-bg text-primary dark:text-accent border border-info-border">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary dark:bg-accent" aria-hidden="true" />
                  <span>Workspace</span>
                </span>
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground flex items-center gap-2">
                  <span>{inProgressProjects.length}</span>
                  <Server className="h-5 w-5 text-primary dark:text-accent" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  {inProgressProjects.length > 0 ? (
                    <>
                      <span className="font-mono tabular-nums font-medium text-foreground">
                        {formatCurrencyINR(totalInEscrow)}
                      </span>{" "}
                      currently held in escrow awaiting test verification.
                    </>
                  ) : (
                    "No tasks currently in progress. Accept an open task to begin."
                  )}
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span>{inProgressProjects.length > 0 ? "Ready to launch" : "Available"}</span>
                {inProgressProjects[0] && (
                  <button
                    type="button"
                    onClick={() => onNavigateToWorkspace(inProgressProjects[0].id)}
                    className="text-primary dark:text-accent font-semibold hover:underline flex items-center gap-1"
                  >
                    <span>Launch</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </CardFooter>
            </Card>

            {/* Card 6: Tasks in Radar */}
            <Card className="cb-tint-6 rounded-3xl flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-5 pt-4 pb-1">
                <span className="text-xs font-medium text-muted">
                  Tasks in radar
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-raised border border-border text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden="true" />
                  <span>Available</span>
                </span>
              </CardHeader>
              <CardContent className="space-y-1 px-5 pb-3">
                <div className="cb-display text-4xl tabular-nums text-foreground flex items-center gap-2">
                  <span>{openProjects.length}</span>
                  <Radio className="h-5 w-5 text-primary dark:text-accent" aria-hidden="true" />
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Open projects with funded escrow.
                </p>
              </CardContent>
              <CardFooter className="px-5 py-2.5 border-t border-line flex items-center justify-between text-xs text-muted">
                <span>Escrow funded</span>
                <button
                  type="button"
                  onClick={onNavigateToRadar}
                  className="text-primary dark:text-accent font-semibold hover:underline flex items-center gap-1"
                >
                  <span>Explore</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </CardFooter>
            </Card>
          </div>
        </section>

        <DeveloperWorkPanels
          projects={projects}
          skillsCount={userSkills.length}
          verifiedCount={verifiedProjectsCount}
          onOpenWorkspace={onNavigateToWorkspace}
          onOpenRadar={onNavigateToRadar}
          onOpenProfile={onNavigateToProfile}
        />

        {/* Live Grafana Telemetry & Personal Analytics */}
        <div className="pt-2">
          <AnalyticsSection user={user} ownerId="All" />
        </div>
      </div>

      {/* PAYMENTS & ESCROW DETAILS SHEET */}
      <Sheet open={paymentsOpen} onOpenChange={setPaymentsOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl lg:max-w-2xl overflow-y-auto overflow-x-hidden bg-card border-l border-border p-6 sm:p-8 space-y-6"
        >
          <SheetHeader className="space-y-1 pb-4 border-b border-border pr-8">
            <SheetTitle className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary dark:text-accent" aria-hidden="true" />
              <span>Payments</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-muted">
              Complete escrow payouts, active holds, and settlement status for {user.displayName}.
            </SheetDescription>
          </SheetHeader>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl border border-border bg-background space-y-1">
              <span className="text-xs text-muted block">Total released</span>
              <span className="text-xl font-bold font-mono tabular-nums text-success block">
                {formatCurrencyINR(releasedEarnings)}
              </span>
              <span className="text-[11px] text-muted block">
                {releasedRecords.length} settled payout{releasedRecords.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background space-y-1">
              <span className="text-xs text-muted block">Held in escrow</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground block">
                {formatCurrencyINR(totalInEscrow)}
              </span>
              <span className="text-[11px] text-muted block">
                {inProgressProjects.length} active scope{inProgressProjects.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-background space-y-1">
              <span className="text-xs text-muted block">Open funded scopes</span>
              <span className="text-xl font-bold font-mono tabular-nums text-foreground block">
                {formatCurrencyINR(totalOpenEscrow)}
              </span>
              <span className="text-[11px] text-muted block">
                {openProjects.length} available task{openProjects.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          {/* Released Payouts History */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                <span>Released payouts</span>
              </h3>
              <span className="text-xs text-muted font-mono tabular-nums">
                {releasedRecords.length} record{releasedRecords.length === 1 ? "" : "s"}
              </span>
            </div>

            {releasedRecords.length === 0 ? (
              <div className="p-5 rounded-2xl border border-border bg-background text-xs text-muted leading-relaxed">
                No payouts yet. Payments appear here after an owner approves your work.
              </div>
            ) : (
              <div className="space-y-2.5">
                {releasedRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-4 rounded-2xl border border-border bg-background flex items-start justify-between gap-4 min-w-0"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-sm font-semibold text-foreground break-words [overflow-wrap:anywhere]">
                        {rec.projectTitle}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted font-mono">
                        <span>{rec.id}</span>
                        <span>·</span>
                        <span>
                          {new Date(rec.completedAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div className="text-sm font-bold font-mono tabular-nums text-success">
                        +{formatCurrencyINR(rec.payoutAmount)}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-success-bg text-success border border-success-border">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                        Released
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Escrow Holds */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-warning" aria-hidden="true" />
                <span>Active escrow holds</span>
              </h3>
              <span className="text-xs text-muted font-mono tabular-nums">
                {inProgressProjects.length} active
              </span>
            </div>

            {inProgressProjects.length === 0 ? (
              <div className="p-5 rounded-2xl border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  No funds held right now.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setPaymentsOpen(false);
                    onNavigateToRadar();
                  }}
                  className="shrink-0 rounded-xl text-xs"
                >
                  Browse tasks
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {inProgressProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-4 rounded-2xl border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="text-sm font-semibold text-foreground break-words [overflow-wrap:anywhere]">
                        {proj.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <span className="font-mono">{proj.id}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-warning font-medium">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Escrow {proj.escrowState.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-sm font-bold font-mono tabular-nums text-foreground">
                        {formatCurrencyINR(proj.budget)}
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setPaymentsOpen(false);
                          onNavigateToWorkspace(proj.id);
                        }}
                        className="rounded-xl text-xs"
                      >
                        <span>Workspace</span>
                        <ArrowRight className="h-3 w-3 ml-1" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Settlement & Payout Rail Info */}
          <section className="p-4 rounded-2xl border border-border bg-background space-y-2.5 text-xs">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              <span>How payouts work</span>
            </div>
            <div className="flex items-center justify-between text-muted">
              <span>Settlement rail</span>
              <span className="font-medium text-foreground">Escrow (simulated)</span>
            </div>
            <div className="flex items-center justify-between text-muted">
              <span>Release trigger</span>
              <span className="font-medium text-foreground">Owner approval</span>
            </div>
            <div className="flex items-center justify-between text-muted">
              <span>Settlement currency</span>
              <span className="font-mono font-medium text-foreground">INR (₹)</span>
            </div>
          </section>
        </SheetContent>
      </Sheet>
    </div>
  );
};
