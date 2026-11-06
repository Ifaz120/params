"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  BriefcaseBusiness,
  BookOpen,
  ListTodo,
  CalendarDays,
  Settings,
  CircleHelp,
  LogOut,
  Search,
  Bell,
  Sun,
  Sparkles,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

const navigation = [
  {
    name: "Overview",
    href: "/home",
    icon: LayoutDashboard,
  },
  {
    name: "Balance",
    href: "/balance",
    icon: Wallet,
  },
  {
    name: "Work",
    href: "/work",
    icon: BriefcaseBusiness,
  },
  {
    name: "Study",
    href: "/study",
    icon: BookOpen,
  },
  {
    name: "Tasks",
    href: "/tasks",
    icon: ListTodo,
  },
  {
    name: "Calendar",
    href: "/calendar",
    icon: CalendarDays,
  },
];

const secondaryNavigation = [
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
  {
    name: "Help & Support",
    href: "/help",
    icon: CircleHelp,
  },
];

export default function SideNav({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  type User = {
  name: string;
  email: string;
  picture?: string;
};

const [user, setUser] = useState<User | null>(null);

useEffect(() => {
  const fetchUser = async () => {
    try {
      const response = await apiRequest<{
        success: boolean;
        user: User;
      }>("/auth/me");

      setUser(response.user);
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
    }
  };

  fetchUser();
}, []);

const userInitials = user?.name
  ? user.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()
  : "U";

  const handleLogout = async () => {
    try {
      setLoggingOut(true);

      await apiRequest("/auth/logout", {
        method: "POST",
      });

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  };

  const isActive = (href: string) => pathname === href;

  const closeMobileMenu = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-[#080711] text-white">

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[260px] flex-col
          border-r border-violet-400/15
          bg-gradient-to-b from-[#211044] via-[#160d2e] to-[#0c0a19]
          transition-transform duration-300
          lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >

        {/* Brand */}
        <div className="flex h-[105px] items-center justify-between px-7">
          <Link
            href="/home"
            className="flex items-center gap-3"
            onClick={closeMobileMenu}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 to-purple-700 shadow-lg shadow-violet-600/30">
              <Sparkles size={24} className="text-white" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Params
              </h1>
              <p className="text-[11px] tracking-wide text-violet-200/60">
                Plan. Track. Achieve.
              </p>
            </div>
          </Link>

          <button
            onClick={closeMobileMenu}
            className="rounded-lg p-2 text-white/60 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main navigation */}
        <div className="flex-1 overflow-y-auto px-4 pt-4">

          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-violet-200/40">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileMenu}
                  className={`
                    group flex items-center gap-3
                    rounded-xl px-4 py-3.5
                    transition-all duration-200
                    ${
                      active
                        ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-900/40"
                        : "text-violet-100/65 hover:bg-white/[0.07] hover:text-white"
                    }
                  `}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.3 : 1.8}
                    className={active ? "text-white" : "text-violet-200/70 group-hover:text-white"}
                  />

                  <span className="flex-1 text-sm font-medium">
                    {item.name}
                  </span>

                  {active && (
                    <ChevronRight size={16} className="text-white/80" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Secondary navigation */}
          <div className="my-7 border-t border-white/10" />

          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-violet-200/40">
            Preferences
          </p>

          <nav className="space-y-2">
            {secondaryNavigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileMenu}
                  className={`
                    flex items-center gap-3 rounded-xl px-4 py-3.5
                    transition-all duration-200
                    ${
                      active
                        ? "bg-violet-600/25 text-white"
                        : "text-violet-100/60 hover:bg-white/[0.07] hover:text-white"
                    }
                  `}
                >
                  <Icon size={20} strokeWidth={1.8} />
                  <span className="text-sm font-medium">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Profile section */}
<div className="border-t border-white/10 p-4">

  <div className="mb-3 flex items-center gap-3 rounded-xl border border-violet-300/15 bg-white/[0.05] p-3">

    {user?.picture ? (
      <img
        src={user.picture}
        alt={user.name}
        className="h-10 w-10 shrink-0 rounded-full object-cover"
      />
    ) : (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-purple-700 text-sm font-bold">
        {userInitials}
      </div>
    )}

    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-semibold">
        {user?.name || "Loading profile..."}
      </p>

      <p className="truncate text-xs text-violet-200/50">
        {user?.email || " "}
      </p>
    </div>

    <ChevronRight size={17} className="text-violet-200/50" />
  </div>

  <button
    onClick={handleLogout}
    disabled={loggingOut}
    className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-200 transition hover:border-violet-400/40 hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
  >
    <LogOut size={17} />
    {loggingOut ? "Logging out..." : "Log out"}
  </button>
</div>
      </aside>

      {/* Main area */}
      <main className="min-h-screen lg:pl-[260px]">

        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/[0.07] bg-[#080711]/85 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex min-w-0 items-center gap-4">

            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-white/70 hover:bg-white/10 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div className="hidden w-full max-w-[420px] items-center gap-3 rounded-xl border border-violet-400/20 bg-white/[0.04] px-4 py-3 sm:flex">
              <Search size={18} className="shrink-0 text-violet-300/60" />
              <input
                type="text"
                placeholder="Search anything..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
              <span className="hidden whitespace-nowrap rounded-md border border-white/10 px-2 py-1 text-[10px] text-white/40 md:block">
                Ctrl + K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              aria-label="Notifications"
              className="relative rounded-xl p-2.5 text-white/60 transition hover:bg-white/[0.06] hover:text-white"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-400" />
            </button>

            <div className="h-7 w-px bg-white/10" />

            <button
              aria-label="Appearance"
              className="rounded-xl p-2.5 text-white/60 transition hover:bg-white/[0.06] hover:text-white"
            >
              <Sun size={20} />
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="min-h-[calc(100vh-76px)] p-5 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}