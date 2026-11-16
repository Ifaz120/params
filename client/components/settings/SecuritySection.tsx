"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, ShieldCheck } from "lucide-react";
import { useAuth } from "@/app/context/AuthContext";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import SettingsCard from "@/components/settings/SettingsCard";
import { downloadJson, exportMyData, logoutEverywhere } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";

const rowButton =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-base-300 px-4 py-2.5 text-sm font-medium text-base-content transition hover:border-violet-500/40 hover:text-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-not-allowed disabled:opacity-50";

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-sm font-medium text-base-content">{title}</p>
        <p className="mt-0.5 text-sm text-base-content/60">{description}</p>
      </div>
      {children}
    </div>
  );
}

// Download your data, and sign out of every device.
export default function SecuritySection() {
  const { setUser } = useAuth();
  const router = useRouter();

  const [exporting, setExporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);

    try {
      const data = await exportMyData();
      downloadJson(`params-export-${new Date().toISOString().slice(0, 10)}.json`, data);
      notify.success("Your data has been downloaded.");
    } catch (err) {
      notify.error(err instanceof ApiError ? err.message : "Could not download your data.");
    } finally {
      setExporting(false);
    }
  };

  const handleLogoutEverywhere = async () => {
    setLoggingOut(true);

    try {
      await logoutEverywhere();
      setUser(null);
      router.replace("/login");
      router.refresh();
    } catch (err) {
      notify.error(err instanceof ApiError ? err.message : "Could not log you out everywhere.");
      setLoggingOut(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <SettingsCard
        icon={ShieldCheck}
        title="Your data and security"
        description="Take your data with you, or end every session."
      >
        <div className="divide-y divide-base-300">
          <Row
            title="Download my data"
            description="A JSON file with everything you have saved in Params: courses, tasks, routines, events, shifts and transactions."
          >
            <button type="button" onClick={handleExport} disabled={exporting} className={rowButton}>
              <Download size={16} />
              {exporting ? "Preparing..." : "Download"}
            </button>
          </Row>

          <Row
            title="Log out of all devices"
            description="Ends your session everywhere, including this device. Use it if you signed in on a shared or lost device."
          >
            <button type="button" onClick={() => setConfirmOpen(true)} className={rowButton}>
              <LogOut size={16} />
              Log out everywhere
            </button>
          </Row>
        </div>
      </SettingsCard>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Log out of all devices?"
        description="You will be signed out on every device, including this one, and will need to sign in with Google again."
        confirmText="Log out everywhere"
        onConfirm={handleLogoutEverywhere}
        isLoading={loggingOut}
        variant="default"
      />
    </>
  );
}
