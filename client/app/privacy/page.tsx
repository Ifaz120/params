import Link from "next/link";

import { LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/support";

// Public, server-rendered page. Keep it true: if the app starts collecting
// something new (analytics, a new provider, a new kind of data), update it.
export const metadata = { title: "Privacy Policy · Params" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="19 November 2026"
      intro="Params is a personal workspace for study, tasks, money, calendar and work. This page explains, in plain language, what information Params keeps about you, why, and what you can do about it."
    >
      <LegalSection title="Who runs Params">
        <p>
          Params is run by the Params team. You can reach us at{" "}
          <a className="link link-primary" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="What we collect">
        <p>
          <strong>From your Google account, when you sign in:</strong>
        </p>
        <LegalList>
          <li>your name and email address</li>
          <li>a link to your Google profile picture</li>
          <li>your Google account ID, so we can recognise you next time</li>
        </LegalList>
        <p>
          We never see your Google password, and we do not read your Google
          contacts, files, mail or anything else in your Google account.
        </p>
        <p>
          <strong>What you choose to set:</strong> your picture style, country,
          currency and timezone.
        </p>
        <p>
          <strong>What you add to Params:</strong> your courses, assignments and
          tasks, weekly routines, income and expense records, work shifts and
          earnings, and calendar events. This is your content, and only you can
          see it when you are signed in.
        </p>
        <p>
          <strong>Technical data:</strong> like any website, the services that
          deliver Params (listed below) may process technical information such
          as your IP address and browser type to send pages to you and keep the
          service secure.
        </p>
      </LegalSection>

      <LegalSection title="What we do not do">
        <LegalList>
          <li>We do not sell your information.</li>
          <li>We do not show ads.</li>
          <li>
            We do not use analytics or tracking tools, and we do not build
            profiles about you.
          </li>
          <li>We do not post anything on your behalf.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="How we use your information">
        <p>
          Only to run Params: to sign you in, to show you your own data, to keep
          the service secure and to fix problems. We may email you only if you
          write to us first or if something important about your account needs
          saying.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and browser storage">
        <LegalList>
          <li>
            <strong>Login cookie.</strong> One cookie keeps you signed in. It
            lasts up to 7 days and is removed when you log out. It cannot be
            read by scripts on the page.
          </li>
          <li>
            <strong>Theme setting.</strong> Your light or dark choice is saved
            in your browser so the page looks the same next time. It never
            leaves your device.
          </li>
        </LegalList>
        <p>
          The Google sign-in button loads a script from Google. Google&apos;s own
          privacy policy applies to that.
        </p>
      </LegalSection>

      <LegalSection title="Who handles your information">
        <p>
          We use a few services to run Params. They process your information
          for us and only to provide their service:
        </p>
        <LegalList>
          <li>Google, for signing in</li>
          <li>Vercel, which hosts the website</li>
          <li>Render, which hosts the server</li>
          <li>MongoDB Atlas, which stores the data</li>
        </LegalList>
        <p>
          These services may run in data centres outside your country, so your
          information can be stored and processed there.
        </p>
      </LegalSection>

      <LegalSection title="Your choices">
        <p>In Settings you can:</p>
        <LegalList>
          <li>change your name, picture style, country, currency and timezone</li>
          <li>download a copy of your data</li>
          <li>log out of every device</li>
          <li>permanently delete your account and everything you added</li>
        </LegalList>
        <p>
          If you cannot sign in, or you want help with any of this, email us
          and we will help.
        </p>
      </LegalSection>

      <LegalSection title="Backups and deletion">
        <p>
          When you delete your account, your data is removed from Params right
          away. We also keep private backup copies in case something goes
          wrong. A copy of your data can stay in those backups for up to about
          two months after you delete it, and then it is removed as old backups
          are replaced. We keep the backups private and do not use them for
          anything else.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          Every person can only see their own data. The connection to Params is
          encrypted, the login cookie is protected, and the server limits
          repeated requests. No online service can promise perfect security,
          but we take care of your information and fix problems when we find
          them.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>Params is not meant for children under 13. If you think a child has an account, tell us and we will delete it.</p>
      </LegalSection>

      <LegalSection title="Changes to this page">
        <p>
          If we change how Params handles information, we will update this
          page and the date at the top. Please look at it from time to time.
          Our{" "}
          <Link className="link link-primary" href="/terms">
            Terms of Service
          </Link>{" "}
          explain the rules for using Params.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions, or a request about your data? Email{" "}
          <a className="link link-primary" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
