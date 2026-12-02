import * as React from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import {
  CreditCard,
  ExternalLink,
  Flag,
  FolderKanban,
  History,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { NotificationBell } from "@/components/dashboard/NotificationBell"
import { useSession, logout } from "@/features/session/session"
import { env } from "@/lib/env"

interface NavItem {
  title: string
  href: string
  icon: LucideIcon
}

const OWNER_NAV: NavItem[] = [
  { title: "Overview", href: "#overview", icon: LayoutDashboard },
  { title: "Projects", href: "#projects", icon: FolderKanban },
  { title: "Payments", href: "#payments", icon: CreditCard },
  { title: "Settings", href: "#settings", icon: Settings },
]

const ADMIN_NAV: NavItem[] = [
  { title: "Users", href: "#users", icon: Users },
  { title: "Reports", href: "#reports", icon: Flag },
  { title: "Projects", href: "#projects", icon: FolderKanban },
  { title: "Audit log", href: "#audit", icon: ScrollText },
  { title: "Admin actions", href: "#actions", icon: History },
]

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "CB"
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase()
}

/** Floating top navigation for the owner and admin dashboards. */
export function TopNav() {
  const { user } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const isAdmin = user?.role === "admin"
  const items = isAdmin ? ADMIN_NAV : OWNER_NAV
  const fallback = items[0]!.href

  const [hash, setHash] = React.useState(
    () => (typeof window !== "undefined" ? window.location.hash : "") || fallback
  )

  React.useEffect(() => {
    const onHash = () => setHash(window.location.hash || fallback)
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [fallback])

  React.useEffect(() => {
    setHash(location.hash || fallback)
  }, [location.hash, fallback])

  const active = items.some((item) => item.href === hash) ? hash : fallback

  const go = (e: React.MouseEvent, href: string) => {
    const basePath = isAdmin ? "/admin" : "/owner"
    if (location.pathname !== basePath && (isAdmin || location.pathname !== "/")) {
      e.preventDefault()
      navigate(`${basePath}${href}`)
    } else {
      window.location.hash = href
      setHash(href)
    }
  }

  const name = user?.displayName || (isAdmin ? "Admin" : "Project owner")

  return (
    <div className="sticky top-0 z-40 mx-auto w-full max-w-7xl px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        aria-label="Main"
        className="cb-floating-nav flex h-16 items-center gap-2 pl-4 pr-2 sm:pl-5"
      >
        <a
          href={fallback}
          onClick={(e) => go(e, fallback)}
          className="flex shrink-0 items-center gap-2.5 pr-2"
          aria-label="CodeBridge home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
            </svg>
          </span>
          <span className="hidden flex-col leading-tight lg:flex">
            <span className="text-sm font-semibold tracking-tight text-foreground">CodeBridge</span>
            <span className="text-[11px] text-muted-foreground">{isAdmin ? "Admin" : "Owner"}</span>
          </span>
        </a>

        <ul className="mx-auto flex min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-secondary p-1 [scrollbar-width:none]">
          {items.map((item) => {
            const isActive = item.href === active
            const Icon = item.icon
            return (
              <li key={item.href} className="shrink-0">
                <a
                  href={item.href}
                  aria-label={item.title}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => go(e, item.href)}
                  className={`relative flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors sm:px-4 ${
                    isActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10 hidden md:inline">{item.title}</span>
                </a>
              </li>
            )
          })}
        </ul>

        <div className="flex shrink-0 items-center gap-1.5">
          <NotificationBell />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="ml-1 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--cb-sage)] text-xs font-semibold text-foreground transition-opacity hover:opacity-85"
              >
                {initialsOf(name)}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="min-w-60 rounded-2xl border-border bg-popover p-1.5">
              <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                <p className="truncate text-sm font-semibold text-foreground">{name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {!isAdmin && (
                <DropdownMenuItem asChild className="cursor-pointer rounded-xl">
                  <a href="#settings" onClick={(e) => go(e, "#settings")}>
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild className="cursor-pointer rounded-xl">
                <a href={env.VITE_ACCOUNT_URL}>
                  <ExternalLink className="h-4 w-4" />
                  <span>Account</span>
                </a>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="cursor-pointer rounded-xl text-danger">
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </nav>
    </div>
  )
}
