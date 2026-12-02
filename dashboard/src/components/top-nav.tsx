import * as React from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  CreditCard,
  ExternalLink,
  Flag,
  FolderKanban,
  History,
  LayoutDashboard,
  LineChart,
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
  { title: "Analytics", href: "#analytics", icon: LineChart },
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

/** Slim dark sidebar plus top-right utilities for the owner and admin dashboards. */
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
    <>
      <aside
        aria-label="Main"
        className="cb-sidebar fixed inset-y-0 left-0 z-40 flex w-[68px] flex-col items-center py-3 sm:w-[76px]"
      >
        <a href={fallback} onClick={(e) => go(e, fallback)} aria-label="CodeBridge home" className="flex flex-col items-center gap-1.5">
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-[var(--cb-paper)]" aria-hidden="true">
            <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
          </svg>
          <span className="text-[11px] font-semibold tracking-tight text-[var(--cb-paper)] sm:text-xs">CodeBridge</span>
        </a>

        <ul className="mt-8 flex w-full flex-1 flex-col items-center gap-1.5 px-2">
          {items.map((item) => {
            const Icon = item.icon
            const isActive = item.href === active
            return (
              <li key={item.href} className="w-full">
                <a
                  href={item.href}
                  aria-label={item.title}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => go(e, item.href)}
                  className="cb-side-item flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center"
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span className="text-[10px] leading-tight sm:text-[11px]">{item.title}</span>
                </a>
              </li>
            )
          })}
        </ul>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Account menu"
              className="cb-sage flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold transition-opacity hover:opacity-85"
            >
              {initialsOf(name)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" sideOffset={12} className="min-w-60 rounded-2xl border-border bg-popover p-1.5">
            <DropdownMenuLabel className="px-2.5 py-2 font-normal">
              <p className="truncate text-sm font-semibold text-foreground">{name}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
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
      </aside>

      <div className="absolute right-4 top-5 z-30 flex items-center gap-2 sm:right-8 lg:right-10">
        <NotificationBell />
        <ThemeToggle />
      </div>
    </>
  )
}
