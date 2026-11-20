"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { ApiError, apiRequest } from "@/lib/api";

// The free server sleeps after 15 idle minutes and takes up to about a minute
// to wake. While it does, the session check can time out or fail. That must
// NOT look like "signed out", so those failures are retried.
const SESSION_CHECK_TIMEOUT_MS = 15_000;
const SESSION_RETRY_DELAY_MS = 4_000;
const SESSION_MAX_ATTEMPTS = 7; // at most 7 x (15 s + 4 s), a little over two minutes

export type User = {
  _id: string;
  name: string;
  email: string;
  picture: string;
  // Profile preferences. Empty strings mean "not chosen yet".
  avatar: "photo" | "initials";
  country: string;
  currency: string;
  timezone: string;
  // True only for brand-new accounts until they continue or skip the welcome step.
  needsOnboarding: boolean;
  // Null until country, currency and timezone have all been saved.
  profileCompletedAt: string | null;
  // Product tours: the pages whose tour was finished or skipped, and whether
  // the user chose "Skip all tours". Missing on old cached data, so read with a default.
  toursSeen?: string[];
  toursOptOut?: boolean;
};

type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // True when the server could not be reached after many tries (not the same
  // as signed out: the user may well still have a valid session).
  serverUnreachable: boolean;
  // Replace the user in memory, e.g. with the answer of a profile update.
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

type MeResponse = {
  success: boolean;
  user: User;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [serverUnreachable, setServerUnreachable] = useState(false);
  // Only the newest check may change state (older loops stop quietly).
  const checkId = useRef(0);

  const router = useRouter();

  // Check whether a valid session already exists.
  //  - The server answers (any status below 500): trust the answer. 401 means
  //    signed out.
  //  - No answer, a timeout or a 5xx (the server is waking up): wait and try again.
  const refreshUser = async () => {
    const id = ++checkId.current;
    setServerUnreachable(false);

    for (let attempt = 1; attempt <= SESSION_MAX_ATTEMPTS; attempt++) {
      try {
        const data = await apiRequest<MeResponse>("/auth/me", {
          signal: AbortSignal.timeout(SESSION_CHECK_TIMEOUT_MS),
        });
        if (id !== checkId.current) return;
        setUser(data.user);
        setIsLoading(false);
        return;
      } catch (error) {
        if (id !== checkId.current) return;
        if (error instanceof ApiError && error.status < 500) {
          setUser(null);
          setIsLoading(false);
          return;
        }
        if (attempt < SESSION_MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, SESSION_RETRY_DELAY_MS));
        }
      }
    }

    if (id !== checkId.current) return;
    setServerUnreachable(true);
    setIsLoading(false);
  };

  // Check the session when the application first loads.
  useEffect(() => {
    refreshUser();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- the latest value is wanted
      checkId.current++; // stop a check still running after unmount
    };
  }, []);

  // Log out the current user.
  const logout = async () => {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
      router.replace("/login");
      router.refresh();
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    serverUnreachable,
    setUser,
    refreshUser,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for accessing authentication state.
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
