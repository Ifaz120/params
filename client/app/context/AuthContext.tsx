"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";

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

  const router = useRouter();

  // Check whether a valid session already exists.
  const refreshUser = async () => {
    try {
      const data = await apiRequest<MeResponse>("/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Check the session when the application first loads.
  useEffect(() => {
    refreshUser();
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
