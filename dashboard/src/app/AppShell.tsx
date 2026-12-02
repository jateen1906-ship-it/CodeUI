import React from "react"
import { useLocation } from "react-router-dom"
import { TopNav } from "@/components/top-nav"

interface AppShellProps {
  children: React.ReactNode
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen bg-background text-foreground">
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
        className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 lg:pt-10 focus:outline-none"
      >
        <div key={pathname} className="cb-enter flex flex-col gap-8">
          {children}
        </div>
      </main>
    </div>
  )
}

export default AppShell
