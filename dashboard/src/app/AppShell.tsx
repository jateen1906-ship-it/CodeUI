import React from "react"
import { useLocation } from "react-router-dom"
import { TopNav } from "@/components/top-nav"

interface AppShellProps {
  children: React.ReactNode
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { pathname } = useLocation()
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:font-semibold focus:rounded-xl focus:outline-none"
      >
        Skip to main content
      </a>

      <TopNav />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-w-0 flex-col gap-6 pb-12 pl-[104px] pr-4 pt-6 sm:pl-[136px] sm:pr-8 lg:pr-10 focus:outline-none"
      >
        <div key={pathname} className="cb-enter flex flex-col gap-6">
          {children}
        </div>
      </main>
    </div>
  )
}

export default AppShell
