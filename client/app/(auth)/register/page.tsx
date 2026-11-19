"use client";

import { useState } from "react";
import Link from "next/link";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";
import BackButton from "@/components/auth/BackButton";
import { Wallet, Sparkles, Check } from "lucide-react";

export default function RegisterPage() {
  const [googleError, setGoogleError] = useState("");

  return (
    <main className="min-h-screen bg-[#09090f] text-white flex items-center justify-center p-4 sm:p-6">
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/15 blur-[120px] rounded-full" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/15 blur-[120px] rounded-full" />
      </div>

      <div className="relative w-full max-w-6xl grid lg:grid-cols-2 bg-[#111119] border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl">
        {/* Left branding panel */}
        <section className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-[#191529] via-[#171525] to-[#10101a] relative overflow-hidden">
          <div className="absolute w-80 h-80 bg-violet-600/20 blur-[100px] rounded-full top-1/3 -left-20" />

          <Link href="/" className="relative flex items-center gap-3 w-fit">
            <div className="w-11 h-11 rounded-xl bg-violet-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
              <Wallet size={23} />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              params<span className="text-violet-400">.</span>
            </span>
          </Link>

          <div className="relative max-w-md">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-violet-400/20 bg-violet-400/10 text-violet-300 text-xs mb-7">
              <Sparkles size={14} />
              Your personal space, reimagined
            </div>

            <h1 className="text-5xl font-semibold leading-[1.15] tracking-tight">
              Take control of
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                your everyday.
              </span>
            </h1>

            <p className="mt-6 text-gray-400 leading-7 text-base">
              One place for your finances, work, routines and everything that
              keeps your life moving.
            </p>

            <div className="mt-12 space-y-5">
              {[
                "Keep track of your finances",
                "Organize work and daily routines",
                "See everything in one dashboard",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-gray-300 text-sm"
                >
                  <div className="w-6 h-6 rounded-full bg-violet-500/15 flex items-center justify-center text-violet-400">
                    <Check size={14} />
                  </div>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="relative text-xs text-gray-600">
            © 2026 Params. Built for better everyday management.
          </p>
        </section>

        {/* Registration form */}
        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14">
          <div className="w-full max-w-md">
            <BackButton />

            {/* Mobile logo */}
            <Link
              href="/"
              className="lg:hidden flex items-center gap-2 mb-10 w-fit"
            >
              <div className="w-9 h-9 rounded-lg bg-violet-500 flex items-center justify-center">
                <Wallet size={20} />
              </div>
              <span className="text-xl font-bold">
                params<span className="text-violet-400">.</span>
              </span>
            </Link>

            <div className="mb-9">
              <p className="text-sm text-violet-400 font-medium mb-3">
                GET STARTED
              </p>

              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                Create your account
              </h2>

              <p className="text-gray-400 mt-3 text-sm leading-6">
                Start organizing your everyday life with Params. All you need
                is a Google account.
              </p>
            </div>

            <GoogleAuthButton text="signup_with" onError={setGoogleError} />

            {googleError && (
              <p role="alert" className="mt-3 text-center text-sm text-red-400">
                {googleError}
              </p>
            )}

            <p className="mt-6 text-center text-xs leading-5 text-gray-500">
              We only use your Google account to confirm who you are. We never
              post anything and never see your Google password.
            </p>

            <p className="mt-4 text-center text-xs leading-5 text-gray-500">
              By continuing, you agree to the{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-violet-300">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-violet-300">
                Privacy Policy
              </Link>
              .
            </p>

            <p className="text-center text-sm text-gray-400 mt-8">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-violet-400 hover:text-violet-300 font-medium transition"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
