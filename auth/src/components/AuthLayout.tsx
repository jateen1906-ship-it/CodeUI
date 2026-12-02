import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Code2,
  GitBranch,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  Wallet,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const FLOW = [
  { icon: GitBranch, label: "Repository connected", detail: "Read-only GitHub access" },
  { icon: TerminalSquare, label: "Workspace running", detail: "Isolated sandbox, tests in-container" },
  { icon: ShieldCheck, label: "Review approved", detail: "Owner checklist passed" },
  { icon: Wallet, label: "Escrow released", detail: "Payment sent to developer" },
  { icon: BadgeCheck, label: "Work verified", detail: "Permanent proof-of-work record" },
];

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Cycles through the delivery pipeline so the brand panel tells the product story. */
function useFlowStep(length: number, intervalMs = 2200) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => setStep((s) => (s + 1) % length), intervalMs);
    return () => window.clearInterval(id);
  }, [length, intervalMs]);
  return step;
}

function BrandPanel() {
  const step = useFlowStep(FLOW.length);
  const active = FLOW[step] ?? FLOW[0]!;
  const ActiveIcon = active.icon;

  return (
    <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between cb-dark-panel p-10 xl:p-14 cb-on-brand">
      {/* Ambient orbs */}
      <motion.div
        aria-hidden="true"
        className="absolute -top-32 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--cb-violet) 55%, transparent), transparent 65%)" }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden="true"
        className="absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--cb-lime) 32%, transparent), transparent 65%)" }}
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />
      {/* Grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(var(--cb-white) 1px, transparent 1px), linear-gradient(90deg, var(--cb-white) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage: "radial-gradient(ellipse at 30% 40%, black 30%, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl cb-brand-bg cb-shadow-brand">
          <Code2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold tracking-tight">CodeBridge</span>
      </div>

      <div className="relative z-10 max-w-xl">
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="inline-flex items-center gap-2 rounded-full cb-hero-chip px-3 py-1 text-xs font-medium cb-hero-muted backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5 cb-lime-icon" aria-hidden="true" />
          Verified freelance delivery
        </motion.span>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
          className="mt-5 text-4xl xl:text-5xl font-bold leading-[1.08] tracking-tight"
        >
          Ship real work.
          <br />
          <span className="cb-headline-gradient">
            Get paid with proof.
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.16, ease: EASE }}
          className="mt-4 text-base leading-relaxed cb-hero-muted"
        >
          Owners connect a repository, pick a developer and fund escrow. Developers build in an isolated
          workspace. Every approved delivery becomes a verified work record.
        </motion.p>

        {/* Live pipeline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.24, ease: EASE }}
          className="mt-9 rounded-2xl cb-hero-chip p-5 backdrop-blur-xl"
        >
          <div className="flex items-center justify-between text-xs cb-hero-muted opacity-80">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full cb-lime-dot cb-live-dot" aria-hidden="true" />
              Delivery pipeline
            </span>
            <span className="font-mono tabular-nums">
              {step + 1}/{FLOW.length}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
            {FLOW.map((item, index) => (
              <div key={item.label} className="h-1.5 flex-1 overflow-hidden rounded-full cb-hero-chip">
                <motion.div
                  className="h-full rounded-full cb-pipeline-bar"
                  initial={false}
                  animate={{ width: index <= step ? "100%" : "0%" }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
              </div>
            ))}
          </div>

          <div className="relative mt-5 h-14">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.label}
                initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
                transition={{ duration: 0.4, ease: EASE }}
                className="absolute inset-0 flex items-center gap-4"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl cb-brand-bg cb-shadow-brand">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{active.label}</p>
                  <p className="text-xs cb-hero-muted opacity-80">{active.detail}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <div className="relative z-10 grid grid-cols-3 gap-4 text-sm">
        {[
          { k: "Escrow", v: "Funds held until approval" },
          { k: "Read-only", v: "Repository access" },
          { k: "Audited", v: "Every admin action" },
        ].map((item, i) => (
          <motion.div
            key={item.k}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 + i * 0.08, ease: EASE }}
            className="border-l cb-hero-chip pl-3"
          >
            <p className="font-semibold cb-on-brand">{item.k}</p>
            <p className="text-xs cb-hero-muted opacity-80">{item.v}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground lg:grid lg:grid-cols-[1.1fr_1fr]">
      <BrandPanel />

      <div className="relative flex min-h-screen flex-col">
        {/* Soft glow behind the form */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-0"
          style={{
            background:
              "radial-gradient(32rem 24rem at 80% 10%, color-mix(in srgb, var(--cb-violet) 12%, transparent), transparent 70%), radial-gradient(28rem 20rem at 10% 95%, color-mix(in srgb, var(--cb-lime) 14%, transparent), transparent 70%)",
          }}
        />

        <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
          <div className="flex items-center gap-2.5 font-semibold lg:invisible">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl cb-brand-bg cb-on-brand cb-shadow-brand">
              <Code2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base tracking-tight">CodeBridge</span>
          </div>
          <ThemeToggle />
        </header>

        <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-12 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="w-full max-w-[26rem]"
          >
            <div className="mb-8">
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
                className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card shadow-sm"
              >
                <LockKeyhole className="h-5 w-5 text-primary" aria-hidden="true" />
              </motion.div>
              <h2 className="text-3xl font-bold tracking-tight text-foreground">{title}</h2>
              {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
            </div>

            <div className="rounded-3xl border border-border bg-card/80 p-6 sm:p-8 cb-glass cb-card">{children}</div>

            <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Protected by CodeBridge session authentication
            </p>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
