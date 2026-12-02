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

/** Collapses the floating nav into a circle after the pointer has been away for `delay` ms. */
function useAutoCollapse(delay = 2000) {
  const [collapsed, setCollapsed] = React.useState(false)
  const timer = React.useRef<number | undefined>(undefined)
  const hovering = React.useRef(false)
  const schedule = React.useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCollapsed(true), delay)
  }, [delay])
  React.useEffect(() => {
    schedule()
    return () => window.clearTimeout(timer.current)
  }, [schedule])
  const expand = () => {
    window.clearTimeout(timer.current)
    setCollapsed(false)
  }
  return {
    collapsed,
    expand: () => {
      expand()
      if (!hovering.current) schedule()
    },
    handlers: {
      onMouseEnter: () => {
        hovering.current = true
        expand()
      },
      onMouseLeave: () => {
        hovering.current = false
        schedule()
      },
      onFocus: expand,
      onBlur: (e: React.FocusEvent) => {
        if (!hovering.current && !e.currentTarget.contains(e.relatedTarget as Node | null)) schedule()
      },
    },
  }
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

  const nav = useAutoCollapse()
  const ActiveIcon = (items.find((item) => item.href === active) ?? items[0]!).icon

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-4 pt-4 sm:px-8 lg:px-10">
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
      </header>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-3">
        <motion.nav
          layout
          aria-label="Main"
          {...nav.handlers}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          style={{ borderRadius: 9999 }}
          className="cb-floating-nav pointer-events-auto max-w-full overflow-hidden p-1.5"
        >
          {nav.collapsed ? (
            <motion.button
              key="nav-dot"
              type="button"
              aria-label="Show navigation"
              onClick={nav.expand}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="cb-lime-chip flex h-11 w-11 items-center justify-center rounded-full"
            >
              <ActiveIcon className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          ) : (
        <motion.ul key="nav-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2, delay: 0.08 }} className="flex items-center gap-1">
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
                  className={`relative flex h-11 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors sm:px-4 ${
                    "cb-nav-item"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="top-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="cb-nav-active absolute inset-0 rounded-full"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10 hidden md:inline">{item.title}</span>
                </a>
              </li>
            )
          })}
        </motion.ul>
          )}
        </motion.nav>
      </div>
    </>
  )
}
