"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/app/context/AuthContext";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GSI_SRC = "https://accounts.google.com/gsi/client";

// Minimal typing for the parts of Google Identity Services we use.
type CredentialResponse = { credential?: string };

type GoogleId = {
  initialize: (config: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
  }) => void;
  renderButton: (
    element: HTMLElement,
    options: Record<string, string | number>
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

// Load Google's script once, even if several buttons mount.
let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // allow a retry later
      reject(new Error("Failed to load Google sign-in."));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

type Props = {
  text?: "continue_with" | "signin_with" | "signup_with";
  onError?: (message: string) => void;
};

export default function GoogleAuthButton({
  text = "continue_with",
  onError,
}: Props) {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  // Keep latest callbacks without re-initialising Google on every render.
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      onErrorRef.current?.("Google sign-in is not configured.");
      return;
    }

    let cancelled = false;

    const handleCredential = async (response: CredentialResponse) => {
      if (!response.credential) {
        onErrorRef.current?.("Google sign-in was cancelled.");
        return;
      }

      setBusy(true);
      try {
        // The server verifies this ID token with Google and sets our cookie.
        await apiRequest("/auth/google", {
          method: "POST",
          body: JSON.stringify({ credential: response.credential }),
        });
        await refreshUser();
        router.replace("/home");
        router.refresh();
      } catch (err) {
        onErrorRef.current?.(
          err instanceof Error ? err.message : "Google sign-in failed."
        );
        setBusy(false);
      }
    };

    const render = () => {
      const google = window.google?.accounts.id;
      if (cancelled || !google || !buttonRef.current || !wrapperRef.current) {
        return;
      }

      google.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredential,
      });

      // Google only accepts a pixel width (200-400), so fit it to the card.
      const width = Math.min(
        400,
        Math.max(200, Math.floor(wrapperRef.current.offsetWidth))
      );

      buttonRef.current.innerHTML = "";
      google.renderButton(buttonRef.current, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        shape: "pill",
        text,
        logo_alignment: "center",
        width,
      });
    };

    loadGoogleScript()
      .then(render)
      .catch((err: Error) => onErrorRef.current?.(err.message));

    // Re-render at the new width when the screen is resized/rotated.
    window.addEventListener("resize", render);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", render);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div
        ref={buttonRef}
        // Google draws the button in an iframe. If the page says "dark" and the
        // iframe says "light", the browser paints an opaque white box behind it.
        // Matching the scheme keeps the iframe transparent.
        style={{ colorScheme: "light" }}
        className={`flex min-h-[44px] w-full justify-center transition ${
          busy ? "pointer-events-none opacity-50" : ""
        }`}
      />
      {busy && (
        <p className="mt-2 text-center text-xs text-gray-400">
          Signing you in...
        </p>
      )}
    </div>
  );
}
