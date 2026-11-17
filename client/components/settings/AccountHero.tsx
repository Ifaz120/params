import type { User } from "@/app/context/AuthContext";
import Avatar from "@/components/Avatar";

// The one bold element on Settings: who is signed in. Shows the saved values,
// so it updates after a successful save.
export default function AccountHero({ user }: { user: User }) {
  return (
    <section
      aria-label="Your account"
      className="flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
    >
      <Avatar
        user={user}
        sizeClass="h-16 w-16 ring-2 ring-white/60"
        textClass="text-xl"
      />

      <div className="min-w-0">
        <p className="text-xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">
          {user.name}
        </p>
        <p className="mt-0.5 text-sm text-primary-content/90 [overflow-wrap:anywhere]">
          {user.email}
        </p>
        <p className="mt-1.5 text-xs text-primary-content/90">
          Signed in with Google
        </p>
      </div>
    </section>
  );
}
