"use client";

import { useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { useAuth, type User } from "@/app/context/AuthContext";
import Avatar from "@/components/Avatar";
import { Field, TextInput } from "@/components/settings/formControls";
import SettingsCard, { SaveButton } from "@/components/settings/SettingsCard";
import SegmentedControl from "@/components/ui/segmented-control";
import { updateProfile, type ProfileUpdate } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notifications";

const avatarChoices: { value: User["avatar"]; label: string }[] = [
  { value: "photo", label: "Google photo" },
  { value: "initials", label: "Initials" },
];

// Name and picture style. The email belongs to the Google account, so it is
// not editable here (the account card at the top shows it). Photos cannot be uploaded.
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

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-base-content/80">Picture</span>

          <div className="flex items-center gap-4">
            <Avatar
              user={{ name: trimmed || user.name, picture: user.picture, avatar }}
              sizeClass="h-12 w-12"
              textClass="text-base"
            />
            <div className="min-w-0 flex-1 sm:max-w-xs">
              <SegmentedControl
                label="Picture style"
                options={avatarChoices}
                value={avatar}
                onChange={setAvatar}
              />
            </div>
          </div>

          <p className="text-xs text-base-content/70">
            Params uses your Google photo or your initials. Your email is
            managed by Google. Uploading your own picture is not supported.
          </p>
        </div>

        <div className="flex justify-end">
          <SaveButton disabled={!changed} isLoading={saving} />
        </div>
      </form>
    </SettingsCard>
  );
}
