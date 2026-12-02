import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, GitBranch, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "./ThemeToggle";

export interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const EASE = [0.2, 0.8, 0.2, 1] as const;

/** CodeBridge mark: a single arch. */
export function BrandMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
    </svg>
  );
}

const STATES = [
  { initials: "AK", name: "Aarav K.", title: "Payment released", meta: "Checkout bug fix", amount: "₹ 4,500" },
  { initials: "MS", name: "Meera S.", title: "Changes approved", meta: "Dashboard filters", amount: "₹ 7,000" },
  { initials: "RD", name: "Rohan D.", title: "Work verified", meta: "API rate limiting", amount: "₹ 3,200" },
];

function useCycle(length: number, intervalMs = 4200) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % length), intervalMs);
    return () => window.clearInterval(id);
  }, [length, intervalMs]);
  return index;
}

function ShowcasePanel() {
  const index = useCycle(STATES.length);
  const state = STATES[index] ?? STATES[0]!;

  return (
    <div className="relative hidden lg:block">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="cb-dark-panel absolute inset-0 overflow-hidden rounded-l-[2rem]"
      >
        <div className="flex h-full flex-col justify-between p-14">
          <p className="max-w-xs text-sm leading-relaxed opacity-70">
            Projects, workspaces, reviews and payouts in one place.
          </p>
          <div>
            <p className="cb-display text-[5.5rem] xl:text-[6.5rem]">
              From repo
              <br />
              <span className="italic">to release.</span>
            </p>
            <div className="mt-10 flex gap-12 text-sm">
              <div>
                <p className="text-xl font-medium">Escrow</p>
                <p className="opacity-60">held until approval</p>
              </div>
              <div>
                <p className="text-xl font-medium">Read-only</p>
                <p className="opacity-60">repository access</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating status card overlapping the panel edge */}
      <div className="absolute left-0 top-1/2 z-10 w-72 -translate-x-1/2 -translate-y-1/2">
        <AnimatePresence mode="wait">
          <motion.div
            key={state.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="rounded-3xl border border-border bg-popover p-5 text-foreground"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {state.initials}
              </span>
              <span className="text-sm font-medium">{state.name}</span>
              <Check className="ml-auto h-4 w-4" aria-hidden="true" />
            </div>
            <p className="cb-display mt-5 text-3xl">{state.title}</p>
            <div className="mt-5 flex items-end justify-between border-t border-border pt-4 text-sm">
              <span className="text-muted-foreground">{state.meta}</span>
              <span className="font-medium tabular-nums">{state.amount}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:grid lg:grid-cols-2">
      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between px-6 py-6 sm:px-12">
          <span className="flex items-center gap-2.5 text-[15px] font-medium tracking-tight">
            <BrandMark />
            CodeBridge
          </span>
          <div className="flex items-center gap-5">
            <Link to="/register" className="text-sm underline-offset-4 hover:underline">
              Create account
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center px-6 pb-16 sm:px-12 lg:pr-28">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="w-full max-w-md"
          >
            <h1 className="cb-display text-6xl sm:text-7xl">{title}</h1>
            {subtitle && (
              <p className="mt-8 border-t border-border pt-6 text-base text-muted-foreground">{subtitle}</p>
            )}
            <div className="mt-8">{children}</div>

            <div className="mt-12 flex items-center gap-8 border-t border-border pt-6 text-sm text-muted-foreground">
              <span className="flex items-center gap-2">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Secure session
              </span>
              <span className="flex items-center gap-2">
                <GitBranch className="h-4 w-4" aria-hidden="true" />
                GitHub, read-only
              </span>
            </div>
          </motion.div>
        </main>
      </div>

      <ShowcasePanel />
    </div>
  );
}
