"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { useAuth, type User } from "@/app/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SettingsCard from "@/components/settings/SettingsCard";
import { deleteMyAccount } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";

// Permanent deletion. The person must type their own email address first,
// so it cannot happen by a stray click. The server deletes the account and
// all of its data in one all-or-nothing step.
export default function DeleteAccountSection({ user }: { user: User }) {
  const { setUser } = useAuth();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const matches = typed.trim().toLowerCase() === user.email.toLowerCase();

  const handleOpenChange = (next: boolean) => {
    if (deleting) return;
    setOpen(next);
    if (!next) {
      setTyped("");
      setError("");
    }
  };

  const handleDelete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!matches || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await deleteMyAccount(typed.trim());
      setUser(null);
      notify.success("Your account and data have been deleted.");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete your account. Nothing was deleted.");
      setDeleting(false);
    }
  };

  return (
    <>
      <SettingsCard
        icon={TriangleAlert}
        tone="danger"
        title="Delete account"
        description="Permanently remove your account and everything in it."
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="min-w-0 flex-1 basis-64 text-sm text-base-content/65">
            This deletes your profile and all your courses, tasks, routines,
            events, shifts and transactions. It cannot be undone. Download your
            data first if you want a copy.
          </p>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-error/40 px-4 py-2.5 text-sm font-medium text-error transition hover:bg-error/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
          >
            Delete my account
          </button>
        </div>
      </SettingsCard>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={!deleting}
          className="max-w-md"
          onEscapeKeyDown={(event) => deleting && event.preventDefault()}
          onPointerDownOutside={(event) => deleting && event.preventDefault()}
        >
          <form onSubmit={handleDelete}>
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>
                This permanently deletes your account and all of your data. It
                cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <label htmlFor="delete-confirm" className="text-sm text-gray-300">
              Type <span className="font-semibold text-white">{user.email}</span> to confirm
            </label>

            <input
              id="delete-confirm"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              disabled={deleting}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-500/30 disabled:opacity-60"
            />

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <DialogFooter>
              <button
                type="button"
                onClick={() => handleOpenChange(false)}
                disabled={deleting}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-gray-300 transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={!matches || deleting}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {deleting ? "Deleting..." : "Delete everything"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
