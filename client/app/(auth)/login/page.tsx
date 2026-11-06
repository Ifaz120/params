
"use client";
import { useAuth } from "@/app/context/AuthContext";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Wallet,
  Sparkles,
  Check,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

type LoginResponse = {
  success: boolean;
  message: string;
  user: {
    id: string;
    name: string;
    email: string;
    picture: string;
  };
};

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError("");
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);

    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    try {
      const response = await apiRequest<LoginResponse>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      await refreshUser();
      console.log("Logged in user:", response.user);


      router.replace("/home");
      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#09090f] text-white flex items-center justify-center p-4 sm:p-6">

      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-violet-600/15 blur-[120px] rounded-full" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/15 blur-[120px] rounded-full" />
      </div>

      <div className="relative w-full max-w-6xl grid lg:grid-cols-2 bg-[#111119] border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl">

        {/* Branding panel */}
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
              Welcome back to Params
            </div>

            <h1 className="text-5xl font-semibold leading-[1.15] tracking-tight">
              Everything you need,
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">
                in one place.
              </span>
            </h1>

            <p className="mt-6 text-gray-400 leading-7 text-base">
              Your finances, work, routines and everyday
              activities are waiting for you.
            </p>

            <div className="mt-12 space-y-5">
              {[
                "Your personal finances, organized",
                "Keep your work and routines on track",
                "Pick up right where you left off",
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

        {/* Login form */}
        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14">

          <div className="w-full max-w-md">

            {/* Mobile logo */}
            <Link href="/" className="lg:hidden flex items-center gap-2 mb-10 w-fit">
              <div className="w-9 h-9 rounded-lg bg-violet-500 flex items-center justify-center">
                <Wallet size={20} />
              </div>

              <span className="text-xl font-bold">
                params<span className="text-violet-400">.</span>
              </span>
            </Link>

            <div className="mb-9">
              <p className="text-sm text-violet-400 font-medium mb-3">
                WELCOME BACK
              </p>

              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                Sign in to Params
              </h2>

              <p className="text-gray-400 mt-3 text-sm leading-6">
                Enter your credentials to access your account.
              </p>
            </div>

            {/* Google sign-in integration comes next */}
            <button
              type="button"
              disabled
              className="w-full h-12 rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center gap-3 text-sm font-medium opacity-60 cursor-not-allowed"
            >
              <span className="w-6 h-6 rounded-full bg-white text-gray-900 flex items-center justify-center font-bold text-sm">
                G
              </span>
              Continue with Google
              <span className="text-xs text-gray-500">(Coming soon)</span>
            </button>

            <div className="flex items-center gap-4 my-7">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-gray-500">
                OR CONTINUE WITH EMAIL
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form
              className="space-y-5"
              onSubmit={handleLogin}
            >
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium mb-2 text-gray-300"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className="w-full h-12 px-4 rounded-xl bg-white/[0.03] border border-white/10 outline-none placeholder:text-gray-600 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 transition"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Password
                  </label>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    className="w-full h-12 px-4 pr-12 rounded-xl bg-white/[0.03] border border-white/10 outline-none placeholder:text-gray-600 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-3"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition flex items-center justify-center gap-2 font-medium shadow-lg shadow-violet-600/20"
              >
                {isSubmitting ? "Signing in..." : "Sign in"}
                {!isSubmitting && <ArrowRight size={18} />}
              </button>
            </form>

            <p className="text-center text-sm text-gray-400 mt-8">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="text-violet-400 hover:text-violet-300 font-medium transition"
              >
                Create account
              </Link>
            </p>

          </div>
        </section>
      </div>
    </main>
  );
}
