
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "@/app/context/ThemeContext";
import { useAuth } from "@/app/context/AuthContext";
import Avatar from "@/components/Avatar";
import ProfileBanner from "@/components/ProfileBanner";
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
  Moon,
  Sparkles,
  X,
  ChevronRight,
  Ellipsis,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

const navigation = [
  { name: "Overview", href: "/home", icon: LayoutDashboard },
  { name: "Balance", href: "/balance", icon: Wallet },
  { name: "Work", href: "/work", icon: BriefcaseBusiness },
  { name: "Study", href: "/study", icon: BookOpen },
  { name: "Tasks", href: "/tasks", icon: ListTodo },
  { name: "Calendar", href: "/calendar", icon: CalendarDays },
];

// Phone tab bar: four pages plus "More", which opens the drawer with the rest.
// Change this list to change the bar.
const tabBar = [
  { name: "Home", href: "/home", icon: LayoutDashboard },
  { name: "Tasks", href: "/tasks", icon: ListTodo },
  { name: "Study", href: "/study", icon: BookOpen },
  { name: "Balance", href: "/balance", icon: Wallet },
];

const secondaryNavigation = [
  { name: "Settings", href: "/settings", icon: Settings },
  { name: "Help & Support", href: "/help", icon: CircleHelp },
];

export default function SideNav({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, resolvedTheme, setTheme } = useTheme();

  const isDark = resolvedTheme === "dark";

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  // The signed-in user comes from the shared AuthContext, so a change made
  // in Settings (name, picture style) shows up here immediately.
  const { user } = useAuth();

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

  const sidebarTheme = isDark
    ? "border-violet-400/15 bg-gradient-to-b from-[#211044] via-[#160d2e] to-[#0c0a19] text-white"
    : "border-violet-200 bg-gradient-to-b from-white via-violet-50 to-purple-50 text-gray-900";

  const mutedText = isDark
    ? "text-violet-200/50"
    : "text-gray-500";

  const inactiveLink = isDark
    ? "text-violet-100/65 hover:bg-white/[0.07] hover:text-white"
    : "text-gray-600 hover:bg-violet-100 hover:text-violet-900";

  const topbarTheme = isDark
    ? "border-white/[0.07] bg-[#080711]/85"
    : "border-gray-200 bg-white/90";

  const mainTheme = isDark
    ? "bg-[#080711] text-white"
    : "bg-gray-50 text-gray-900";

  return (
    <div className={`min-h-dvh transition-colors duration-200 ${mainTheme}`}>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[260px] flex-col
          border-r
          transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${sidebarTheme}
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
              <p className={`text-[11px] tracking-wide ${mutedText}`}>
                Plan. Track. Achieve.
              </p>
            </div>
          </Link>

          <button
            onClick={closeMobileMenu}
            className={`rounded-lg p-2 transition lg:hidden ${
              isDark
                ? "text-white/60 hover:bg-white/10"
                : "text-gray-500 hover:bg-violet-100"
            }`}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main navigation */}
        <div className="flex-1 overflow-y-auto px-4 pt-4">

          <p className={`mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] ${mutedText}`}>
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
                        ? "bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-900/20"
                        : inactiveLink
                    }
                  `}
                >
                  <Icon
                    size={20}
                    strokeWidth={active ? 2.3 : 1.8}
                    className={
                      active
                        ? "text-white"
                        : isDark
                          ? "text-violet-200/70 group-hover:text-white"
                          : "text-violet-500 group-hover:text-violet-800"
                    }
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
          <div
            className={`my-7 border-t ${
              isDark ? "border-white/10" : "border-violet-200"
            }`}
          />

          <p className={`mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] ${mutedText}`}>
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
                        ? isDark
                          ? "bg-violet-600/25 text-white"
                          : "bg-violet-100 text-violet-900"
                        : inactiveLink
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
        <div
          className={`border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] ${
            isDark ? "border-white/10" : "border-violet-200"
          }`}
        >
          <Link
            href="/settings"
            onClick={closeMobileMenu}
            aria-label="Open your profile and settings"
            className={`mb-3 flex items-center gap-3 rounded-xl border p-3 transition ${
              isDark
                ? "border-violet-300/15 bg-white/[0.05] hover:bg-white/[0.09]"
                : "border-violet-200 bg-white hover:bg-violet-50"
            }`}
          >
            <Avatar user={user} />

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {user?.name || "Loading profile..."}
              </p>

              <p className={`truncate text-xs ${mutedText}`}>
                {user?.email || " "}
              </p>
            </div>

            <ChevronRight size={17} className={mutedText} />
          </Link>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className={`
              flex w-full items-center justify-center gap-2
              rounded-xl border px-4 py-3 text-sm font-medium
              transition disabled:cursor-not-allowed disabled:opacity-50
              ${
                isDark
                  ? "border-violet-400/20 bg-violet-500/10 text-violet-200 hover:border-violet-400/40 hover:bg-violet-500/20"
                  : "border-violet-200 bg-violet-50 text-violet-800 hover:border-violet-300 hover:bg-violet-100"
              }
            `}
          >
            <LogOut size={17} />
            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      </aside>

      {/* Main area */}
      <main className="min-h-dvh lg:pl-[260px]">

        {/* Topbar */}
        <header
          className={`
            sticky top-0 z-30 flex h-14 items-center justify-between sm:h-[76px]
            border-b px-5 backdrop-blur-xl transition-colors duration-200
            sm:px-8 ${topbarTheme}
          `}
        >
          <div className="flex min-w-0 items-center gap-4">

            <Link
              href="/home"
              aria-label="Params home"
              className="flex items-center gap-2.5 lg:hidden"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-purple-700 shadow-md shadow-violet-600/30">
                <Sparkles size={18} className="text-white" aria-hidden />
              </span>
              <span className="text-lg font-bold tracking-tight">Params</span>
            </Link>

            <div
              className={`
                hidden w-full max-w-[420px] items-center gap-3
                rounded-xl border px-4 py-3 sm:flex
                ${
                  isDark
                    ? "border-violet-400/20 bg-white/[0.04]"
                    : "border-violet-200 bg-gray-50"
                }
              `}
            >
              <Search
                size={18}
                className={`shrink-0 ${
                  isDark ? "text-violet-300/60" : "text-violet-500"
                }`}
              />

              <input
                type="text"
                placeholder="Search anything..."
                className={`
                  w-full bg-transparent text-sm outline-none
                  ${
                    isDark
                      ? "text-white placeholder:text-white/30"
                      : "text-gray-900 placeholder:text-gray-400"
                  }
                `}
              />

              <span
                className={`
                  hidden whitespace-nowrap rounded-md border px-2 py-1
                  text-[10px] md:block
                  ${
                    isDark
                      ? "border-white/10 text-white/40"
                      : "border-gray-200 text-gray-400"
                  }
                `}
              >
                Ctrl + K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">

            <button
              aria-label="Notifications"
              className={`
                relative rounded-xl p-2.5 transition
                ${
                  isDark
                    ? "text-white/60 hover:bg-white/[0.06] hover:text-white"
                    : "text-gray-500 hover:bg-violet-100 hover:text-violet-800"
                }
              `}
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-400" />
            </button>

            <div
              className={`h-7 w-px ${
                isDark ? "bg-white/10" : "bg-gray-200"
              }`}
            />

            {/* Theme toggle */}
            <button
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
              title={`Current theme: ${theme}`}
              className={`
                rounded-xl p-2.5 transition
                ${
                  isDark
                    ? "text-white/60 hover:bg-white/[0.06] hover:text-white"
                    : "text-gray-600 hover:bg-violet-100 hover:text-violet-800"
                }
              `}
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="min-h-[calc(100dvh-56px)] p-5 sm:min-h-[calc(100dvh-76px)] sm:p-8">
          <ProfileBanner />
          {children}
        </div>

        {/* Keeps the last item from hiding behind the tab bar on phones. */}
        <div
          className="h-[calc(4.5rem+env(safe-area-inset-bottom))] lg:hidden"
          aria-hidden
        />
      </main>

      {/* Bottom tab bar (phones and tablets; desktop uses the sidebar) */}
      <nav
        aria-label="Main"
        className={`fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-xl lg:hidden ${topbarTheme}`}
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {tabBar.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`press flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium outline-none focus-visible:bg-violet-500/10 ${
                  active
                    ? isDark
                      ? "text-violet-200"
                      : "text-violet-700"
                    : mutedText
                }`}
              >
                <span
                  className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? "bg-violet-500/20" : "bg-transparent"
                  }`}
                >
                  <Icon size={22} strokeWidth={active ? 2.3 : 1.8} aria-hidden />
                </span>
                {item.name}
              </Link>
            );
          })}

          <button
            onClick={() => setMobileOpen(true)}
            aria-label="More: open the full menu"
            className={`press flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium outline-none focus-visible:bg-violet-500/10 ${
              tabBar.some((t) => isActive(t.href))
                ? mutedText
                : isDark
                  ? "text-violet-200"
                  : "text-violet-700"
            }`}
          >
            <span
              className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                tabBar.some((t) => isActive(t.href))
                  ? "bg-transparent"
                  : "bg-violet-500/20"
              }`}
            >
              <Ellipsis size={22} aria-hidden />
            </span>
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
