"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";
import { Field, TextInput } from "@/components/settings/formControls";
import RegionalFields, { type Regional } from "@/components/settings/RegionalFields";
import { skipOnboarding, updateProfile, type ProfileUpdate } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { detectDefaults } from "@/lib/profileOptions";

// Shown once, right after a brand-new account is created. Every field starts
// with a sensible guess from the browser, so most people just press Continue.
// "Skip for now" is always available; everything can be changed in Settings.
export default function WelcomePage() {
  const { user, setUser } = useAuth();
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [name, setName] = useState(user?.name ?? "");
  const [regional, setRegional] = useState<Regional>(detectDefaults);
  const [busy, setBusy] = useState<"save" | "skip" | null>(null);
  const [error, setError] = useState("");

  const firstName = (user?.name ?? "").trim().split(/\s+/)[0];

  const finish = (updated: Awaited<ReturnType<typeof skipOnboarding>>) => {
    setUser(updated);
    router.replace("/home");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter the name you would like to use.");
      return;
    }

    // Only send what was chosen; the server completes the profile once all
    // three preferences exist.
    const changes: ProfileUpdate = { name: trimmed };
    if (regional.country) changes.country = regional.country;
    if (regional.currency) changes.currency = regional.currency;
    if (regional.timezone) changes.timezone = regional.timezone;

    setBusy("save");
    setError("");

    try {
      finish(await updateProfile(changes));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save your details. Please try again.");
      setBusy(null);
    }
  };

  const handleSkip = async () => {
    if (busy) return;

    setBusy("skip");
    setError("");

    try {
      const updated = await skipOnboarding();
      notify.info("You can finish setting up any time in Settings.");
      finish(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setBusy(null);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-base-200 p-4 text-base-content sm:p-6">
      {/* Background glow, like the sign-in page */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-600/15 blur-[120px]" />
      </div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="relative w-full max-w-xl rounded-3xl border border-base-300 bg-base-100 p-6 shadow-2xl sm:p-10"
      >
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 to-purple-700 shadow-lg shadow-violet-600/30">
            <Sparkles size={24} className="text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">Params</span>
        </div>

        <p className="mb-3 text-sm font-medium text-violet-500">LET&apos;S SET UP YOUR SPACE</p>

        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Welcome{firstName ? `, ${firstName}` : ""}!
        </h1>

        <p className="mt-3 text-sm leading-6 text-base-content/65">
          A few quick details so Params shows money and times the way you
          expect. We guessed them from your browser, so you can usually just
          continue. You can change everything later in Settings.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <Field label="Your name" htmlFor="welcome-name">
            <TextInput
              id="welcome-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              autoComplete="name"
              disabled={busy !== null}
            />
          </Field>

          <RegionalFields value={regional} onChange={setRegional} disabled={busy !== null} />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleSkip}
              disabled={busy !== null}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-base-content/65 transition hover:bg-base-content/5 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy === "skip" ? "Skipping..." : "Skip for now"}
            </button>

            <button
              type="submit"
              disabled={busy !== null}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-700 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === "save" ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </main>
  );
}
