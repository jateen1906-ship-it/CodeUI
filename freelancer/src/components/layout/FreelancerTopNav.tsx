import React from "react";
import { motion } from "framer-motion";
import {
  Award,
  Compass,
  FolderGit2,
  Keyboard,
  LayoutDashboard,
  LogOut,
  Settings,
  TerminalSquare,
  User as UserIcon,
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
  { key: "portfolio", label: "Verified profile", icon: Award },
  { key: "settings", label: "Settings", icon: Settings },
];

/** Floating top navigation for the freelancer portal. */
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
  const quickProjects = projects.slice(0, 4);

  return (
    <div className="sticky top-0 z-40 mx-auto w-full max-w-7xl px-3 pt-3 sm:px-6 sm:pt-4">
      <nav
        aria-label="Main"
        className="cb-floating-nav flex h-16 items-center gap-2 pl-4 pr-2 sm:pl-5"
      >
        <button
          type="button"
          onClick={() => onSelectNav("overview")}
          className="flex shrink-0 items-center gap-2.5 pr-2"
          aria-label="CodeBridge home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path d="M2 19v-5a10 10 0 0 1 20 0v5h-5v-5a5 5 0 0 0-10 0v5z" fill="currentColor" />
            </svg>
          </span>
          <span className="hidden flex-col text-left leading-tight lg:flex">
            <span className="text-sm font-semibold tracking-tight text-foreground">CodeBridge</span>
            <span className="text-[11px] text-muted">Developer</span>
          </span>
        </button>

        <ul className="mx-auto flex min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-raised p-1 [scrollbar-width:none]">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNavKey === item.key;
            const Icon = item.icon;
            return (
              <li key={item.key} className="shrink-0">
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSelectNav(item.key)}
                  className={`relative flex h-10 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors sm:px-4 ${
                    isActive ? "text-primary-foreground" : "text-muted hover:text-foreground"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="freelancer-top-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10 hidden md:inline">{item.label}</span>
                </button>
              </li>
            );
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
                className="cb-sage ml-1 flex h-11 w-11 items-center justify-center rounded-full text-xs font-semibold transition-opacity hover:opacity-85"
              >
                {initials}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={10} className="min-w-64 rounded-2xl border-border bg-card p-1.5">
              <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                <p className="truncate text-sm font-semibold text-foreground">{user.displayName}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </DropdownMenuLabel>
              {quickProjects.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted">
                    Active scopes
                  </DropdownMenuLabel>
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
                <DropdownMenuItem className="cursor-pointer rounded-xl" onClick={() => onSelectNav("portfolio")}>
                  <UserIcon className="mr-2 size-4" aria-hidden="true" />
                  <span>Verified profile</span>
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
        </div>
      </nav>
    </div>
  );
};
