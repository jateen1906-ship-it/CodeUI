import * as React from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  CreditCard,
  Flag,
  FolderKanban,
  History,
  LayoutDashboard,
  ScrollText,
  Settings,
  Users,
} from "lucide-react"

import { NavMain, type NavMainItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useSession, logout } from "@/features/session/session"
import { env } from "@/lib/env"

const OWNER_NAV_ITEMS: NavMainItem[] = [
  { title: "Overview", href: "#overview", icon: LayoutDashboard },
  { title: "Projects", href: "#projects", icon: FolderKanban },
  { title: "Payments", href: "#payments", icon: CreditCard },
  { title: "Settings", href: "#settings", icon: Settings },
]

const ADMIN_NAV_ITEMS: NavMainItem[] = [
  { title: "Users", href: "#users", icon: Users },
  { title: "Reports", href: "#reports", icon: Flag },
  { title: "Projects", href: "#projects", icon: FolderKanban },
  { title: "Audit log", href: "#audit", icon: ScrollText },
  { title: "Admin actions", href: "#actions", icon: History },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const { setOpenMobile } = useSidebar()
  const [currentHash, setCurrentHash] = React.useState(
    () => (typeof window !== "undefined" ? window.location.hash : "") || "#overview"
  )

  const isAdmin = user?.role === "admin"
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : OWNER_NAV_ITEMS

  React.useEffect(() => {
    const handleHash = () => {
      setCurrentHash(window.location.hash || "#overview")
    }
    window.addEventListener("hashchange", handleHash)
    return () => window.removeEventListener("hashchange", handleHash)
  }, [])

  React.useEffect(() => {
    setCurrentHash(location.hash || "#overview")
  }, [location.hash])

  const handleNavClick = (e: React.MouseEvent, href: string) => {
    setOpenMobile(false)
    const basePath = isAdmin ? "/admin" : "/owner"
    if (location.pathname !== basePath && (isAdmin || location.pathname !== "/")) {
      e.preventDefault()
      navigate(`${basePath}${href}`)
    } else {
      window.location.hash = href
      setCurrentHash(href)
    }
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="pb-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="rounded-xl h-11 px-2.5 hover:bg-secondary/70"
            >
              <a
                href="#overview"
                onClick={(e) => handleNavClick(e, "#overview")}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-foreground" aria-hidden="true"><path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" /></svg>
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-bold tracking-tight text-foreground">
                    CodeBridge
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {isAdmin ? "Platform admin" : "Project owner"}
                  </span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <NavMain
          items={navItems}
          activeHref={isAdmin && !ADMIN_NAV_ITEMS.some((item) => item.href === currentHash) ? "#users" : currentHash}
          onSelectItem={handleNavClick}
        />
      </SidebarContent>

      <SidebarFooter className="pt-2 border-t border-border/60">
        <NavUser
          user={{
            name: user?.displayName || (isAdmin ? "Admin User" : "Project Owner"),
            email: user?.email || "owner@codebridge.dev",
            roleLabel: isAdmin ? "Administrator" : "Project Owner",
          }}
          onSettings={(e) => handleNavClick(e, "#settings")}
          accountUrl={env.VITE_ACCOUNT_URL}
          onLogout={logout}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
