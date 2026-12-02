import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { GitBranch, Lock } from "lucide-react";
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

/** Background artwork: a branch merging into main, a code window and a fine grid. */
function RepoArtwork() {
  return (
    <svg
      viewBox="0 0 700 880"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <defs>
        <pattern id="cb-grid" width="44" height="44" patternUnits="userSpaceOnUse">
          <path d="M44 0H0V44" fill="none" stroke="currentColor" strokeOpacity="0.06" />
        </pattern>
        <linearGradient id="cb-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <rect width="700" height="880" fill="url(#cb-grid)" />

      {/* code window */}
      <g transform="translate(372 120)">
        <rect width="270" height="168" rx="18" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.16" />
        <circle cx="22" cy="22" r="4" fill="currentColor" fillOpacity="0.35" />
        <circle cx="36" cy="22" r="4" fill="currentColor" fillOpacity="0.25" />
        <circle cx="50" cy="22" r="4" fill="currentColor" fillOpacity="0.15" />
        <text x="250" y="26" textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="10" fill="currentColor" fillOpacity="0.45">checkout.ts</text>
        <rect x="22" y="48" width="120" height="7" rx="3.5" fill="#d6e8a4" fillOpacity="0.85" />
        <rect x="150" y="48" width="70" height="7" rx="3.5" fill="currentColor" fillOpacity="0.25" />
        <rect x="38" y="68" width="160" height="7" rx="3.5" fill="currentColor" fillOpacity="0.22" />
        <rect x="38" y="88" width="96" height="7" rx="3.5" fill="currentColor" fillOpacity="0.22" />
        <rect x="142" y="88" width="64" height="7" rx="3.5" fill="#d6e8a4" fillOpacity="0.55" />
        <rect x="38" y="108" width="132" height="7" rx="3.5" fill="currentColor" fillOpacity="0.22" />
        <rect x="22" y="128" width="54" height="7" rx="3.5" fill="currentColor" fillOpacity="0.3" />
        <rect x="190" y="132" width="58" height="20" rx="10" fill="#d6e8a4" />
        <text x="219" y="146" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="10" fontWeight="600" fill="#10120e">passed</text>
      </g>

      {/* branch graph */}
      <g fill="none" strokeLinecap="round">
        <path d="M-20 380H720" stroke="currentColor" strokeOpacity="0.28" strokeWidth="2" />
        <path d="M150 380C210 380 210 320 270 320H450C510 320 510 380 570 380" stroke="#d6e8a4" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="1 0" />
      </g>
      <g fontFamily="JetBrains Mono, monospace" fontSize="10" fill="currentColor" fillOpacity="0.5">
        <text x="60" y="404">main</text>
        <text x="290" y="306">fix/checkout</text>
        <text x="588" y="404">release</text>
      </g>
      {[60, 150, 330, 660].map((x) => (
        <circle key={x} cx={x} cy="380" r="7" fill="var(--cb-panel)" stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
      ))}
      {[270, 360, 450].map((x) => (
        <circle key={x} cx={x} cy="320" r="6" fill="var(--cb-panel)" stroke="#d6e8a4" strokeWidth="2" />
      ))}
      <circle cx="570" cy="380" r="11" fill="#d6e8a4" />
      <path d="M565 380l3.5 3.5 6.5-7" stroke="#10120e" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />

      {/* soft fade so the headline stays readable */}
      <rect width="700" height="880" fill="url(#cb-fade)" />
    </svg>
  );
}

function ShowcasePanel() {
  return (
    <div className="relative hidden lg:block">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="cb-dark-panel absolute inset-y-4 right-4 left-0 overflow-hidden rounded-[2rem]"
      >
        <RepoArtwork />
        <div className="relative flex h-full flex-col justify-between p-14">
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

        <main className="flex flex-1 items-center px-6 pb-16 sm:px-12 lg:pr-16">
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
