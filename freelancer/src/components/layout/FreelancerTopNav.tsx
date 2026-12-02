import React from "react";
import {
  CreditCard,
  Compass,
  FolderGit2,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Settings,
  TerminalSquare,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NotificationBell } from "@/components/layout/NotificationBell";
import type { User } from "@/session/session";
import type { ProjectScope } from "@/services/project/types";
import type { NavKey } from "./FreelancerSidebar";

interface FreelancerTopNavProps {
  user: User;
  activeNavKey: NavKey;
  projects: ProjectScope[];
  selectedProjectId: string | null;
  onSelectNav: (key: NavKey) => void;
  onOpenWorkspace: (projectId: string) => void;
  onOpenShortcuts: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "projects", label: "Tasks radar", icon: Compass },
  { key: "activity", label: "Workspace", icon: TerminalSquare },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "settings", label: "Settings", icon: Settings },
];

/** Slim dark sidebar plus top-right utilities for the freelancer portal. */
export const FreelancerTopNav: React.FC<FreelancerTopNavProps> = ({
  user,
  activeNavKey,
  projects,
  selectedProjectId,
  onSelectNav,
  onOpenWorkspace,
  onOpenShortcuts,
  onLogout,
}) => {
  const initials = (user.displayName || "FL")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const quickProjects = projects.filter((p) => !["open", "draft"].includes(p.projectState)).slice(0, 4);

  return (
    <>
      <aside
        aria-label="Main"
        className="cb-sidebar fixed inset-y-0 left-0 z-40 flex w-[80px] flex-col items-center py-3 sm:w-[88px]"
      >
        <button
          type="button"
          onClick={() => onSelectNav("overview")}
          aria-label="CodeBridge home"
          className="cb-side-item flex flex-col items-center gap-1.5 rounded-2xl px-2 py-1"
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
            <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
          </svg>
          <span className="text-[11px] font-semibold tracking-tight sm:text-xs">CodeBridge</span>
        </button>

        <ul className="mt-8 flex w-full flex-1 flex-col items-center gap-1.5 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNavKey === item.key;
            return (
              <li key={item.key} className="w-full">
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelectNav(item.key)}
                  className="cb-side-item flex w-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center"
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span className="text-[10px] leading-tight sm:text-[11px]">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Account menu"
              className="cb-sage flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold transition-opacity hover:opacity-85"
            >
              {initials}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" sideOffset={12} className="min-w-64 rounded-2xl border-border bg-card p-1.5">
            <DropdownMenuLabel className="px-2.5 py-2 font-normal">
              <p className="truncate text-sm font-semibold text-foreground">{user.displayName}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </DropdownMenuLabel>
            {quickProjects.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted">Active scopes</DropdownMenuLabel>
                <DropdownMenuGroup>
                  {quickProjects.map((proj) => (
                    <DropdownMenuItem
                      key={proj.id}
                      className={`cursor-pointer rounded-xl ${
                        activeNavKey === "activity" && selectedProjectId === proj.id ? "font-semibold" : ""
                      }`}
                      onClick={() => onOpenWorkspace(proj.id)}
                    >
                      <FolderGit2 className="mr-2 size-4" aria-hidden="true" />
                      <span className="truncate">{proj.title}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem className="cursor-pointer rounded-xl" onClick={() => onSelectNav("payments")}>
                <CreditCard className="mr-2 size-4" aria-hidden="true" />
                <span>Payments</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer rounded-xl" onClick={onOpenShortcuts}>
                <Keyboard className="mr-2 size-4" aria-hidden="true" />
                <span>Keyboard shortcuts</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer rounded-xl text-danger focus:text-danger" onClick={onLogout}>
              <LogOut className="mr-2 size-4" aria-hidden="true" />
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
  );
};
