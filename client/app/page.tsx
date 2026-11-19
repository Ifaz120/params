
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Wallet,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  TrendingUp,
  Clock3,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
  LayoutDashboard,
  GraduationCap,
  ListTodo,
  Flame,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

const features = [
  {
    icon: Wallet,
    title: "Personal Finance",
    description:
      "Keep track of your income, expenses and balance. Understand where your money goes.",
    number: "01",
    color: "violet",
  },
  {
    icon: BookOpen,
    title: "Study Management",
    description:
      "Organize courses, academic routines, personal study sessions and assignments.",
    number: "02",
    color: "blue",
  },
  {
    icon: BriefcaseBusiness,
    title: "Work & Earnings",
    description:
      "Manage your work shifts, track working hours and keep your earnings organized.",
    number: "03",
    color: "emerald",
  },
  {
    icon: CalendarDays,
    title: "Your Calendar",
    description:
      "Bring your routines, tasks, work shifts and personal events together.",
    number: "04",
    color: "amber",
  },
];

const marqueeItems = [
  { icon: Wallet, label: "Income & expenses" },
  { icon: GraduationCap, label: "Courses" },
  { icon: BriefcaseBusiness, label: "Work shifts" },
  { icon: CalendarDays, label: "Calendar" },
  { icon: ListTodo, label: "Assignments" },
  { icon: Clock3, label: "Routines" },
  { icon: TrendingUp, label: "Earnings" },
  { icon: Flame, label: "Daily focus" },
];

const stats = [
  { value: "4", label: "tools, one workspace" },
  { value: "1", label: "unified calendar" },
  { value: "0", label: "tabs to juggle" },
];

const steps = [
  {
    number: "01",
    title: "Set up your space",
    description:
      "Create your account and make Params your own personal workspace.",
  },
  {
    number: "02",
    title: "Bring everything together",
    description:
      "Add your finances, routines, work shifts and everyday tasks.",
  },
  {
    number: "03",
    title: "Stay on top of things",
    description:
      "See what's happening, understand your progress and plan ahead.",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 34, filter: "blur(8px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

const smoothEase = [0.22, 1, 0.36, 1] as const;

function Reveal({
  children,
  className = "",
  delay = 0,
  once = true,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  once?: boolean;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 0.18 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.75, delay, ease: smoothEase }
      }
    >
      {children}
    </motion.div>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    // Date is read after mount so the prerendered HTML stays static.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentYear(new Date().getFullYear());
  }, []);

  const shouldReduceMotion = useReducedMotion();

  const heroTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.85, ease: smoothEase };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <main className="relative min-h-screen overflow-hidden bg-base-200 text-base-content transition-colors duration-300">
      {/* Ambient background lighting */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="bg-grid absolute inset-x-0 top-0 h-[720px]" />
        <div className="absolute -left-64 top-[-250px] h-[550px] w-[550px] rounded-full bg-violet-600/20 blur-[130px] dark:bg-violet-600/[0.14]" />
        <div className="absolute -right-64 top-[420px] h-[500px] w-[500px] rounded-full bg-fuchsia-500/15 blur-[130px] dark:bg-purple-600/[0.10]" />
        <div className="absolute bottom-[-250px] left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-500/15 blur-[130px] dark:bg-indigo-600/[0.08]" />
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-base-300/70 bg-base-200/80 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <Link
            href="/"
            className="flex items-center gap-3"
            onClick={closeMobileMenu}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-600/20">
              <Wallet size={21} className="text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              params<span className="text-violet-500">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            <a
              href="#features"
              className="text-sm text-base-content/60 transition-colors hover:text-base-content"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-base-content/60 transition-colors hover:text-base-content"
            >
              How it works
            </a>
            <a
              href="#about"
              className="text-sm text-base-content/60 transition-colors hover:text-base-content"
            >
              About
            </a>
          </div>

          <div className="hidden items-center gap-3 sm:flex">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-base-content/70 transition-colors hover:text-base-content"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition duration-300 hover:-translate-y-0.5 hover:bg-violet-500 hover:shadow-violet-600/30"
            >
              Get started
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle className="sm:hidden" />
            <button
              type="button"
              aria-label={
                mobileMenuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/80 transition hover:border-violet-500/30"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
            className="border-t border-base-300 bg-base-100 px-6 py-5 md:hidden"
          >
            <div className="flex flex-col gap-4">
              <a
                href="#features"
                onClick={closeMobileMenu}
                className="py-1 text-sm text-base-content/80"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={closeMobileMenu}
                className="py-1 text-sm text-base-content/80"
              >
                How it works
              </a>
              <a
                href="#about"
                onClick={closeMobileMenu}
                className="py-1 text-sm text-base-content/80"
              >
                About
              </a>

              <div className="flex gap-3 border-t border-base-300 pt-4 sm:hidden">
                <Link
                  href="/login"
                  onClick={closeMobileMenu}
                  className="flex-1 rounded-xl border border-base-300 px-4 py-3 text-center text-sm text-base-content/80"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={closeMobileMenu}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Get started
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-20 pt-12 lg:px-10 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_1.05fr]">
          <motion.div
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            variants={stagger}
            className="landing-hero-content"
          >
            <motion.div
              variants={fadeUp}
              transition={heroTransition}
              className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.08] px-4 py-2"
            >
              <Sparkles size={14} className="text-violet-500" />
              <span className="text-xs font-medium tracking-wide text-violet-600 dark:text-violet-300">
                YOUR LIFE, ORGANIZED
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              transition={heroTransition}
              className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]"
            >
              Everything you need.
              <span className="mt-2 block animate-gradient bg-gradient-to-r from-violet-500 via-fuchsia-500 to-indigo-500 bg-clip-text text-transparent">
                All in one place.
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              transition={heroTransition}
              className="mt-7 max-w-xl text-base leading-8 text-base-content/65 sm:text-lg"
            >
              Your finances, work, study and everyday activities deserve a
              better way to stay organized. Bring everything together with
              Params.
            </motion.p>

            <motion.div
              variants={fadeUp}
              transition={heroTransition}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/register"
                className="group flex items-center gap-3 rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/20 transition duration-300 hover:-translate-y-1 hover:bg-violet-500"
              >
                Get started for free
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
              <a
                href="#features"
                className="rounded-xl border border-base-300 bg-base-100 px-6 py-3.5 text-sm font-medium text-base-content/80 transition duration-300 hover:border-violet-500/30 hover:bg-base-200 hover:text-base-content"
              >
                Explore features
              </a>
            </motion.div>

            <motion.div
              variants={fadeUp}
              transition={heroTransition}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-base-content/50"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-violet-500" />
                Your personal workspace
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-violet-500" />
                Everything connected
              </span>
            </motion.div>

            <motion.dl
              variants={fadeUp}
              transition={heroTransition}
              className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-base-300 pt-8"
            >
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="order-2 mt-1 text-[11px] leading-4 text-base-content/55">
                    {stat.label}
                  </dt>
                  <dd className="text-3xl font-bold tracking-tight">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>

          {/* Dashboard preview */}
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: 35, scale: 0.97, filter: "blur(10px)" }
            }
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 1, delay: 0.18, ease: smoothEase }
            }
            className="landing-hero-preview relative mx-auto w-full max-w-[600px]"
          >
            <div className="absolute -inset-8 rounded-[40px] bg-violet-600/[0.12] blur-[70px]" />

            <motion.div
              whileHover={shouldReduceMotion ? undefined : { y: -5 }}
              transition={{ duration: 0.35 }}
              className="relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl shadow-base-content/10"
            >
              <div className="flex items-center justify-between border-b border-base-300 px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
                    <Wallet size={16} className="text-white" />
                  </div>
                  <span className="text-sm font-semibold">params.</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-[10px] text-base-content/50">
                    Personal overview
                  </span>
                </div>
              </div>

              <div className="space-y-5 p-5 sm:p-7">
                <div>
                  <p className="text-xs text-base-content/50">
                    YOUR PERSONAL SPACE
                  </p>
                  <h3 className="mt-2 text-xl font-bold">Good morning!</h3>
                  <p className="mt-1 text-xs text-base-content/50">
                    Here&apos;s what&apos;s happening with your day.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: "Balance",
                      value: "৳ 24,500",
                      icon: Wallet,
                      color: "text-violet-500",
                      bg: "bg-violet-500/10",
                    },
                    {
                      label: "Pending tasks",
                      value: "06",
                      icon: CheckCircle2,
                      color: "text-amber-500",
                      bg: "bg-amber-500/10",
                    },
                    {
                      label: "Study sessions",
                      value: "03",
                      icon: BookOpen,
                      color: "text-emerald-500",
                      bg: "bg-emerald-500/10",
                    },
                    {
                      label: "Work shifts",
                      value: "01",
                      icon: BriefcaseBusiness,
                      color: "text-blue-500",
                      bg: "bg-blue-500/10",
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-base-300 bg-base-200/70 p-4 transition-colors hover:border-violet-500/20"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-base-content/55 sm:text-xs">
                            {item.label}
                          </span>
                          <div className={`rounded-lg p-2 ${item.bg}`}>
                            <Icon size={15} className={item.color} />
                          </div>
                        </div>
                        <p className="mt-3 text-lg font-bold sm:text-xl">
                          {item.value}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-base-300 bg-base-200/50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Spending</span>
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      ▲ 12% this week
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 300 70"
                    className="mt-3 h-16 w-full"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 52 C25 48 40 20 70 28 S115 58 145 40 S195 10 225 24 S275 36 300 12 L300 70 L0 70 Z"
                      fill="url(#spark)"
                    />
                    <motion.path
                      d="M0 52 C25 48 40 20 70 28 S115 58 145 40 S195 10 225 24 S275 36 300 12"
                      fill="none"
                      stroke="#8b5cf6"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      initial={shouldReduceMotion ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.8, delay: 0.7, ease: "easeOut" }}
                    />
                  </svg>
                </div>

                <div className="rounded-xl border border-base-300 bg-base-200/50 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Today&apos;s schedule
                    </span>
                    <CalendarDays size={16} className="text-violet-500" />
                  </div>

                  {[
                    {
                      time: "09:00",
                      title: "Morning study session",
                      color: "bg-emerald-400",
                    },
                    {
                      time: "12:30",
                      title: "Project work",
                      color: "bg-blue-400",
                    },
                    {
                      time: "16:00",
                      title: "Personal tasks",
                      color: "bg-violet-400",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="mb-3 flex items-center gap-3 last:mb-0"
                    >
                      <span className="w-12 text-[10px] text-base-content/50">
                        {item.time}
                      </span>
                      <div className={`h-7 w-1 rounded-full ${item.color}`} />
                      <span className="text-xs text-base-content/80">
                        {item.title}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-violet-500/15 bg-violet-500/[0.06] p-4">
                  <div>
                    <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
                      Everything in one place
                    </p>
                    <p className="mt-1 text-[10px] text-base-content/50">
                      Your day, at a glance.
                    </p>
                  </div>
                  <LayoutDashboard size={22} className="text-violet-500" />
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, -7, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 5, repeat: Infinity, ease: "easeInOut" }
              }
              className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-4 shadow-xl sm:flex"
            >
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <TrendingUp size={18} className="text-emerald-500" />
              </div>
              <div>
                <p className="text-xs font-semibold">Stay organized</p>
                <p className="mt-1 text-[10px] text-base-content/50">
                  One workspace. Less clutter.
                </p>
              </div>
            </motion.div>

            <motion.div
              animate={shouldReduceMotion ? undefined : { y: [0, 8, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 6, repeat: Infinity, ease: "easeInOut" }
              }
              className="absolute -right-4 top-24 hidden items-center gap-3 rounded-xl border border-base-300 bg-base-100/90 p-3.5 shadow-xl backdrop-blur lg:flex"
            >
              <div className="rounded-lg bg-violet-500/10 p-2">
                <CheckCircle2 size={18} className="text-violet-500" />
              </div>
              <div>
                <p className="text-xs font-semibold">Assignment done</p>
                <p className="mt-0.5 text-[10px] text-base-content/50">
                  3 more due this week
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>

        <div className="mt-20 flex flex-col items-center gap-3 text-base-content/40 sm:mt-24">
          <span className="text-[10px] font-medium tracking-[0.25em]">
            DISCOVER PARAMS
          </span>
          <motion.div
            animate={
              shouldReduceMotion
                ? undefined
                : { scaleY: [0.65, 1, 0.65], opacity: [0.45, 1, 0.45] }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
            }
            className="h-10 w-px origin-top bg-gradient-to-b from-violet-500/70 to-transparent"
          />
        </div>
      </section>

      {/* Marquee */}
      <div
        className="relative z-10 overflow-hidden border-y border-base-300 bg-base-100/50 py-5 backdrop-blur-sm [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]"
        aria-hidden="true"
      >
        <div className="animate-marquee flex w-max gap-12 pr-12">
          {[...marqueeItems, ...marqueeItems].map((item, i) => {
            const Icon = item.icon;
            return (
              <span
                key={i}
                className="flex items-center gap-2.5 text-sm font-medium text-base-content/55"
              >
                <Icon size={16} className="text-violet-500" />
                {item.label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 scroll-mt-24 border-t border-base-300 bg-base-100/60 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto mb-16 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-500">
              EVERYTHING CONNECTED
            </p>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">
              One space for your
              <span className="block text-violet-500">everyday life.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-base-content/60 sm:text-base">
              Different parts of life, one organized workspace. Params brings
              your everyday management tools together.
            </p>
          </Reveal>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.12 }}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {features.map((feature) => {
              const Icon = feature.icon;

              const colorClasses: Record<string, string> = {
                violet:
                  "bg-violet-500/10 text-violet-500 ring-violet-500/10",
                blue: "bg-blue-500/10 text-blue-500 ring-blue-500/10",
                emerald:
                  "bg-emerald-500/10 text-emerald-500 ring-emerald-500/10",
                amber: "bg-amber-500/10 text-amber-500 ring-amber-500/10",
              };

              return (
                <motion.div
                  key={feature.title}
                  variants={fadeUp}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.7, ease: smoothEase }
                  }
                  whileHover={
                    shouldReduceMotion
                      ? undefined
                      : { y: -8, transition: { duration: 0.22 } }
                  }
                  className="group relative overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-6 transition-colors duration-300 hover:border-violet-500/30 hover:shadow-xl hover:shadow-violet-500/10"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/0 to-transparent transition-all duration-500 group-hover:via-violet-500/70" />
                  <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-violet-500/0 blur-3xl transition-colors duration-500 group-hover:bg-violet-500/15" />

                  <div className="relative flex items-center justify-between">
                    <div
                      className={`rounded-xl p-3 ring-1 transition-transform duration-300 group-hover:scale-110 ${colorClasses[feature.color]}`}
                    >
                      <Icon size={22} />
                    </div>
                    <span className="text-xs font-medium tracking-wider text-base-content/30">
                      {feature.number}
                    </span>
                  </div>

                  <h3 className="relative mt-8 text-lg font-semibold">
                    {feature.title}
                  </h3>

                  <p className="relative mt-3 min-h-[5.25rem] text-sm leading-7 text-base-content/60">
                    {feature.description}
                  </p>

                  <div className="relative mt-7 h-px w-full bg-base-300 transition-colors duration-300 group-hover:bg-violet-500/30" />

                  <div className="relative mt-4 flex items-center gap-2 text-xs font-medium text-violet-500 transition-all duration-300 group-hover:gap-3">
                    Built into Params <ArrowRight size={14} />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* About / philosophy */}
      <section
        id="about"
        className="relative z-10 scroll-mt-24 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-500">
              LESS CHAOS, MORE CLARITY
            </p>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Your life is already busy.
              <span className="mt-2 block text-violet-500">
                Staying organized shouldn&apos;t be.
              </span>
            </h2>
            <p className="mt-6 max-w-xl text-sm leading-8 text-base-content/60 sm:text-base">
              Between responsibilities, goals, work and studies, it is easy to
              lose track of the little things. Params gives you a single place
              to manage them, so you can spend less time organizing and more
              time doing.
            </p>
            <Link
              href="/register"
              className="group mt-8 inline-flex items-center gap-3 text-sm font-semibold text-violet-500 transition-colors hover:text-violet-400"
            >
              Make room for what matters
              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </Reveal>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="relative"
          >
            <div className="pointer-events-none absolute inset-8 rounded-full bg-violet-600/[0.10] blur-[85px]" />

            <div className="relative space-y-4">
              {[
                {
                  icon: Wallet,
                  title: "Know where your money goes",
                  description: "Keep your finances within reach.",
                },
                {
                  icon: Clock3,
                  title: "Make your time count",
                  description: "Keep your routines and schedule organized.",
                },
                {
                  icon: CheckCircle2,
                  title: "Keep moving forward",
                  description: "Know what needs your attention next.",
                },
              ].map((item, index) => {
                const Icon = item.icon;

                return (
                  <motion.div
                    key={item.title}
                    variants={fadeUp}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { duration: 0.7, ease: smoothEase }
                    }
                    whileHover={
                      shouldReduceMotion ? undefined : { x: 6 }
                    }
                    className="group flex items-center gap-5 rounded-2xl border border-base-300 bg-base-100/90 p-5 transition-colors duration-300 hover:border-violet-500/30 hover:bg-base-200"
                  >
                    <div className="rounded-xl bg-violet-500/10 p-3 ring-1 ring-violet-500/10 transition-transform duration-300 group-hover:scale-105">
                      <Icon size={21} className="text-violet-500" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-base-content/55">
                        {item.description}
                      </p>
                    </div>

                    <span className="ml-auto text-xs text-base-content/30">
                      0{index + 1}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative z-10 scroll-mt-24 overflow-hidden border-y border-base-300 bg-base-100/60 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto mb-16 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-500">
              GET STARTED
            </p>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">
              Simple from the start.
            </h2>
            <p className="mt-5 text-sm leading-7 text-base-content/60 sm:text-base">
              Getting your everyday life organized doesn&apos;t need to be
              complicated.
            </p>
          </Reveal>

          <div className="relative">
            <div className="absolute left-[16.66%] right-[16.66%] top-7 hidden h-px bg-gradient-to-r from-violet-500/10 via-violet-500/50 to-violet-500/10 md:block" />

            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="grid gap-12 md:grid-cols-3 md:gap-10"
            >
              {steps.map((step) => (
                <motion.div
                  key={step.number}
                  variants={fadeUp}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.75, ease: smoothEase }
                  }
                  className="relative text-center md:text-left"
                >
                  <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-500/25 bg-base-200 text-lg font-bold text-violet-500 shadow-lg shadow-violet-500/5 md:mx-0">
                    {step.number}
                  </div>
                  <h3 className="mt-7 text-lg font-semibold">{step.title}</h3>
                  <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-base-content/60 md:mx-0">
                    {step.description}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 px-6 py-24 lg:px-10 lg:py-32">
        <Reveal className="mx-auto max-w-5xl">
          <div className="group relative isolate overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-500/10 via-base-100 to-base-200 px-7 py-16 text-center shadow-2xl shadow-violet-500/5 sm:px-12 sm:py-20">
            <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-80 w-80 rounded-full bg-violet-600/15 blur-[90px] transition-opacity duration-700 group-hover:opacity-150" />
            <div className="pointer-events-none absolute -bottom-40 -left-20 -z-10 h-80 w-80 rounded-full bg-indigo-600/10 blur-[90px]" />

            <div className="relative">
              <motion.div
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : { rotate: 8, scale: 1.06 }
                }
                className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10"
              >
                <Sparkles size={22} className="text-violet-500" />
              </motion.div>

              <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
                Ready to bring everything together?
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-base-content/60 sm:text-base">
                Start organizing your finances, work, study and everyday
                activities in one place.
              </p>

              <Link
                href="/register"
                className="group/button mt-9 inline-flex items-center gap-3 rounded-xl bg-violet-600 px-7 py-4 text-sm font-semibold text-white shadow-xl shadow-violet-600/20 transition duration-300 hover:-translate-y-1 hover:bg-violet-500 hover:shadow-violet-600/30"
              >
                Get started with Params
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover/button:translate-x-1"
                />
              </Link>

              <p className="mt-5 text-xs text-base-content/55">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-medium text-violet-500 transition-colors hover:text-violet-400"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-base-300 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
              <Wallet size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold">
              params<span className="text-violet-500">.</span>
            </span>
          </Link>

          <p className="text-center text-xs text-base-content/45">
            © {currentYear ?? "2026"} Params. Built for better everyday
            management.
          </p>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-base-content/55"
          >
            <Link href="/privacy" className="transition-colors hover:text-violet-500">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-violet-500">
              Terms
            </Link>
            <Link href="/login" className="transition-colors hover:text-violet-500">
              Sign in to your account
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
