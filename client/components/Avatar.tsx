"use client";

import { useState } from "react";
import type { User } from "@/app/context/AuthContext";

export function getInitials(name: string | undefined): string {
  const initials = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "U";
}

type AvatarProps = {
  user: Pick<User, "name" | "picture" | "avatar"> | null;
  // Tailwind size classes, e.g. "h-10 w-10".
  sizeClass?: string;
  textClass?: string;
};

// Shows the Google photo, or the user's initials when they chose initials
// (or the photo is missing or fails to load). Pictures cannot be uploaded.
export default function Avatar({
  user,
  sizeClass = "h-10 w-10",
  textClass = "text-sm",
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showPhoto =
    Boolean(user?.picture) &&
    user?.avatar !== "initials" &&
    failedSrc !== user?.picture;

  if (showPhoto && user) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.picture}
        alt={user.name}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(user.picture)}
        className={`${sizeClass} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      aria-label={user?.name}
      className={`${sizeClass} ${textClass} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-purple-700 font-bold text-white`}
    >
      {getInitials(user?.name)}
    </div>
  );
}
