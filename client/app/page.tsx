"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  Sparkles,
  ShieldCheck,
  LayoutDashboard,
} from "lucide-react";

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

export default function LandingPage() {
  const [currentYear, setCurrentYear] = useState<number | null>(null);

useEffect(() => {
  setCurrentYear(new Date().getFullYear());
}, []);
  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#09090f] text-white">
      {/* Background effects */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-64 top-[-250px] h-[550px] w-[550px] rounded-full bg-violet-700/[0.12] blur-[130px]" />
        <div className="absolute -right-64 top-[500px] h-[500px] w-[500px] rounded-full bg-purple-700/[0.08] blur-[130px]" />
        <div className="absolute bottom-[-250px] left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-700/[0.07] blur-[130px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-20 border-b border-white/[0.06] bg-[#09090f]/75 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 shadow-lg shadow-violet-600/20">
              <Wallet size={21} className="text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              params<span className="text-violet-400">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            <a
              href="#features"
              className="text-sm text-gray-400 transition hover:text-white"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-gray-400 transition hover:text-white"
            >
              How it works
            </a>
            <a
              href="#about"
              className="text-sm text-gray-400 transition hover:text-white"
            >
              About
            </a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:text-white sm:block"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:-translate-y-0.5 hover:bg-violet-500 hover:shadow-violet-600/30"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-20 pt-12 lg:px-10 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_1.05fr]">
          <div className="landing-hero-content">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.08] px-4 py-2">
              <Sparkles size={14} className="text-violet-400" />
              <span className="text-xs font-medium tracking-wide text-violet-300">
                YOUR LIFE, ORGANIZED
              </span>
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]">
              Everything you need.
              <span className="mt-2 block bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
                All in one place.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
              Your finances, work, study and everyday activities deserve
              a better way to stay organized. Bring everything together
              with Params.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="group flex items-center gap-3 rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/20 transition hover:-translate-y-1 hover:bg-violet-500"
              >
                Get started for free
                <ArrowRight
                  size={17}
                  className="transition group-hover:translate-x-1"
                />
              </Link>

              <a
                href="#features"
                className="rounded-xl border border-white/10 bg-white/[0.03] px-6 py-3.5 text-sm font-medium text-gray-300 transition hover:border-violet-500/30 hover:bg-white/[0.06] hover:text-white"
              >
                Explore features
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-gray-500">
              <span className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-violet-400" />
                Your personal workspace
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-violet-400" />
                Everything connected
              </span>
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="landing-hero-preview relative mx-auto w-full max-w-[600px]">
            <div className="absolute -inset-8 rounded-[40px] bg-violet-600/[0.12] blur-[70px]" />

            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111119] shadow-2xl shadow-black/50">
              {/* Preview top bar */}
              <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
                    <Wallet size={16} />
                  </div>
                  <span className="text-sm font-semibold">params.</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-[10px] text-gray-500">
                    Personal overview
                  </span>
                </div>
              </div>

              <div className="space-y-5 p-5 sm:p-7">
                <div>
                  <p className="text-xs text-gray-500">
                    YOUR PERSONAL SPACE
                  </p>
                  <h3 className="mt-2 text-xl font-bold">
                    Good morning!
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">
                    Here's what's happening with your day.
                  </p>
                </div>

                {/* Preview stats */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      label: "Balance",
                      value: "৳ 24,500",
                      icon: Wallet,
                      color: "text-violet-400",
                      bg: "bg-violet-500/10",
                    },
                    {
                      label: "Pending tasks",
                      value: "06",
                      icon: CheckCircle2,
                      color: "text-amber-400",
                      bg: "bg-amber-500/10",
                    },
                    {
                      label: "Study sessions",
                      value: "03",
                      icon: BookOpen,
                      color: "text-emerald-400",
                      bg: "bg-emerald-500/10",
                    },
                    {
                      label: "Work shifts",
                      value: "01",
                      icon: BriefcaseBusiness,
                      color: "text-blue-400",
                      bg: "bg-blue-500/10",
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-gray-500 sm:text-xs">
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

                {/* Preview schedule */}
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Today's schedule
                    </span>
                    <CalendarDays
                      size={16}
                      className="text-violet-400"
                    />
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
                      <span className="w-12 text-[10px] text-gray-500">
                        {item.time}
                      </span>
                      <div className={`h-7 w-1 rounded-full ${item.color}`} />
                      <span className="text-xs text-gray-300">
                        {item.title}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-violet-500/15 bg-violet-500/[0.06] p-4">
                  <div>
                    <p className="text-xs font-medium text-violet-300">
                      Everything in one place
                    </p>
                    <p className="mt-1 text-[10px] text-gray-500">
                      Your day, at a glance.
                    </p>
                  </div>
                  <LayoutDashboard
                    size={22}
                    className="text-violet-400"
                  />
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-xl border border-white/10 bg-[#191722] p-4 shadow-xl sm:flex">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <TrendingUp size={18} className="text-emerald-400" />
              </div>
              <div>
                <p className="text-xs font-semibold">Stay organized</p>
                <p className="mt-1 text-[10px] text-gray-500">
                  One workspace. Less clutter.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-24 flex flex-col items-center gap-3 text-gray-600">
          <span className="text-[10px] font-medium tracking-[0.25em]">
            DISCOVER PARAMS
          </span>
          <div className="h-10 w-px bg-gradient-to-b from-violet-500/60 to-transparent" />
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="relative z-10 border-t border-white/[0.06] bg-[#0d0c14]/70 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <div className="reveal mx-auto mb-16 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-400">
              EVERYTHING CONNECTED
            </p>
            <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">
              One space for your
              <span className="block text-violet-400">
                everyday life.
              </span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
              Different parts of life, one organized workspace.
              Params brings your everyday management tools together.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              const colorClasses: Record<string, string> = {
                violet: "bg-violet-500/10 text-violet-400",
                blue: "bg-blue-500/10 text-blue-400",
                emerald: "bg-emerald-500/10 text-emerald-400",
                amber: "bg-amber-500/10 text-amber-400",
              };

              return (
                <div
                  key={feature.title}
                  className="reveal group rounded-2xl border border-white/[0.07] bg-[#111119] p-6 transition duration-300 hover:-translate-y-2 hover:border-violet-500/30 hover:bg-[#15141f]"
                  style={{ transitionDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`rounded-xl p-3 ${colorClasses[feature.color]}`}
                    >
                      <Icon size={22} />
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      {feature.number}
                    </span>
                  </div>

                  <h3 className="mt-8 text-lg font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {feature.description}
                  </p>

                  <div className="mt-7 h-px w-full bg-white/[0.06] transition group-hover:bg-violet-500/30" />
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-violet-400 opacity-70 transition group-hover:opacity-100">
                    Built into Params
                    <ArrowRight size={14} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About / philosophy */}
      <section
        id="about"
        className="relative z-10 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="reveal mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-400">
              LESS CHAOS, MORE CLARITY
            </p>

            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Your life is already busy.
              <span className="mt-2 block text-violet-400">
                Staying organized shouldn't be.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-sm leading-8 text-gray-400 sm:text-base">
              Between responsibilities, goals, work and studies, it is
              easy to lose track of the little things. Params gives you
              a single place to manage them, so you can spend less time
              organizing and more time doing.
            </p>

            <Link
              href="/register"
              className="group mt-8 inline-flex items-center gap-3 text-sm font-semibold text-violet-400 transition hover:text-violet-300"
            >
              Make room for what matters
              <ArrowRight
                size={17}
                className="transition group-hover:translate-x-1"
              />
            </Link>
          </div>

          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-violet-600/[0.10] blur-[80px]" />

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
                  <div
                    key={item.title}
                    className="flex items-center gap-5 rounded-2xl border border-white/[0.07] bg-[#111119]/90 p-5 transition hover:border-violet-500/25"
                    style={{ transitionDelay: `${index * 100}ms` }}
                  >
                    <div className="rounded-xl bg-violet-500/10 p-3">
                      <Icon size={21} className="text-violet-400" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative z-10 border-y border-white/[0.06] bg-[#0d0c14]/70 px-6 py-24 lg:px-10 lg:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <div className="reveal mx-auto mb-16 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-400">
              GET STARTED
            </p>
            <h2 className="mt-5 text-3xl font-bold sm:text-5xl">
              Simple from the start.
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-400">
              Getting your everyday life organized doesn't need to
              be complicated.
            </p>
          </div>

          <div className="grid gap-10 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="reveal relative"
                style={{ transitionDelay: `${index * 130}ms` }}
              >
                <span className="text-5xl font-bold tracking-tight text-violet-500/30">
                  {step.number}
                </span>
                <h3 className="mt-6 text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-sm text-sm leading-7 text-gray-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 px-6 py-24 lg:px-10 lg:py-32">
        <div className="reveal relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-violet-500/20 bg-gradient-to-br from-[#211638] via-[#171323] to-[#111119] px-7 py-16 text-center sm:px-12 sm:py-20">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-violet-600/20 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-indigo-600/15 blur-[90px]" />

          <div className="relative">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-500/15">
              <Sparkles size={22} className="text-violet-300" />
            </div>

            <h2 className="mx-auto mt-7 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
              Ready to bring everything together?
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
              Start organizing your finances, work, study and everyday
              activities in one place.
            </p>

            <Link
              href="/register"
              className="group mt-9 inline-flex items-center gap-3 rounded-xl bg-violet-600 px-7 py-4 text-sm font-semibold text-white shadow-xl shadow-violet-600/20 transition hover:-translate-y-1 hover:bg-violet-500"
            >
              Get started with Params
              <ArrowRight
                size={17}
                className="transition group-hover:translate-x-1"
              />
            </Link>

            <p className="mt-5 text-xs text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-violet-400 hover:text-violet-300"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
              <Wallet size={16} />
            </div>
            <span className="text-lg font-bold">
              params<span className="text-violet-400">.</span>
            </span>
          </Link>

          <p className="text-center text-xs text-gray-600">
           © {currentYear ?? "2026"} Params. Built for better everyday management.
          </p>

          <Link
            href="/login"
            className="text-xs text-gray-500 transition hover:text-violet-400"
          >
            Sign in to your account
          </Link>
        </div>
      </footer>

      {/* Scroll reveal and entrance animations */}
      <style jsx global>{`
        .reveal {
          opacity: 0;
          filter: blur(8px);
          transform: translateY(35px);
          transition:
            opacity 800ms ease,
            transform 800ms cubic-bezier(0.2, 0.65, 0.3, 1),
            filter 800ms ease;
        }

        .reveal.is-visible {
          opacity: 1;
          filter: blur(0);
          transform: translateY(0);
        }

        .landing-hero-content {
          animation: hero-enter 900ms ease both;
        }

        .landing-hero-preview {
          animation: preview-enter 1100ms 150ms ease both;
        }

        @keyframes hero-enter {
          from {
            opacity: 0;
            filter: blur(10px);
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            filter: blur(0);
            transform: translateY(0);
          }
        }

        @keyframes preview-enter {
          from {
            opacity: 0;
            filter: blur(12px);
            transform: translateY(35px) scale(0.97);
          }
          to {
            opacity: 1;
            filter: blur(0);
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .reveal,
          .reveal.is-visible,
          .hero-content,
          .hero-preview {
            animation: none;
            opacity: 1;
            filter: none;
            transform: none;
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
