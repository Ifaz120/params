"use client";

import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { useAuth, type User } from "@/app/context/AuthContext";
import Avatar from "@/components/Avatar";
import { Field, TextInput } from "@/components/settings/formControls";
import SettingsCard, { SaveButton } from "@/components/settings/SettingsCard";
import { updateProfile, type ProfileUpdate } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";

const avatarChoices: { value: User["avatar"]; label: string }[] = [
  { value: "photo", label: "Google photo" },
  { value: "initials", label: "Initials" },
];

// Name and picture style. The email belongs to the Google account, so it is
// shown but cannot be edited here. Photos cannot be uploaded.
export default function ProfileSection({ user }: { user: User }) {
  const { setUser } = useAuth();

  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState<User["avatar"]>(user.avatar);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const trimmed = name.trim();
  const changed = trimmed !== user.name || avatar !== user.avatar;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !changed) return;

    if (!trimmed) {
      setError("Name cannot be empty.");
      return;
    }

    const changes: ProfileUpdate = {};
    if (trimmed !== user.name) changes.name = trimmed;
    if (avatar !== user.avatar) changes.avatar = avatar;

    setSaving(true);
    setError("");

    try {
      setUser(await updateProfile(changes));
      setName(trimmed);
      notify.success("Profile updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsCard
      icon={UserRound}
      title="Profile"
      description="How you appear in Params."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar
            user={{ name: trimmed || user.name, picture: user.picture, avatar }}
            sizeClass="h-16 w-16"
            textClass="text-xl"
          />

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-base-content">{user.email}</p>
            <p className="mt-0.5 text-xs text-base-content/55">
              Signed in with Google. Your email is managed there.
            </p>
          </div>
        </div>

        <Field label="Name" htmlFor="settings-name" error={error}>
          <TextInput
            id="settings-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            maxLength={60}
            autoComplete="name"
          />
        </Field>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-base-content/80">Picture</legend>
          <div className="inline-flex rounded-xl border border-base-300 bg-base-200 p-1">
            {avatarChoices.map((choice) => (
              <label
                key={choice.value}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-violet-500 ${
                  avatar === choice.value
                    ? "bg-violet-600 text-white shadow"
                    : "text-base-content/65 hover:text-base-content"
                }`}
              >
                <input
                  type="radio"
                  name="avatar"
                  value={choice.value}
                  checked={avatar === choice.value}
                  onChange={() => setAvatar(choice.value)}
                  className="sr-only"
                />
                {choice.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-base-content/55">
            Params uses your Google photo or your initials. Uploading your own picture is not supported.
          </p>
        </fieldset>

        <div className="flex justify-end">
          <SaveButton disabled={!changed} isLoading={saving} />
        </div>
      </form>
    </SettingsCard>
  );
}
