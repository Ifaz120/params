// API calls for the account features (profile, onboarding, log out
// everywhere, data export, account deletion). The server routes are in
// params-server/src/routes/accountRoutes.js.
import { apiRequest } from "@/lib/api";
import type { User } from "@/app/context/AuthContext";

type UserResponse = { success: boolean; user: User };

export type ProfileUpdate = Partial<{
  name: string;
  country: string;
  currency: string;
  timezone: string;
  avatar: "photo" | "initials";
}>;

export async function updateProfile(changes: ProfileUpdate): Promise<User> {
  const data = await apiRequest<UserResponse>("/account/profile", {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  return data.user;
}

export async function skipOnboarding(): Promise<User> {
  const data = await apiRequest<UserResponse>("/account/onboarding/skip", {
    method: "POST",
  });
  return data.user;
}

/** Remembers on the account that this page's tour was finished or skipped. */
export async function markTourSeen(tour: string): Promise<User> {
  const data = await apiRequest<UserResponse>("/account/tours", {
    method: "POST",
    body: JSON.stringify({ tour }),
  });
  return data.user;
}

/** "Skip all tours": no tour starts by itself any more (the ? buttons still work). */
export async function skipAllTours(): Promise<User> {
  const data = await apiRequest<UserResponse>("/account/tours", {
    method: "POST",
    body: JSON.stringify({ all: true }),
  });
  return data.user;
}

export async function logoutEverywhere(): Promise<void> {
  await apiRequest("/account/logout-all", { method: "POST" });
}

export async function exportMyData(): Promise<unknown> {
  return apiRequest<unknown>("/account/export");
}

export async function deleteMyAccount(confirmEmail: string): Promise<void> {
  await apiRequest("/account", {
    method: "DELETE",
    body: JSON.stringify({ confirmEmail }),
  });
}

/** Saves a JSON value as a file in the user's Downloads. */
export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
