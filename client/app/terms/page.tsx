import Link from "next/link";

import { LegalList, LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Terms of Service · Params" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="19 November 2026"
      intro="These are the simple rules for using Params. By signing in you agree to them. If you do not agree, please do not use Params."
    >
      <LegalSection title="Using Params">
        <p>
          Params is a free personal workspace. You need a Google account to sign
          in, and you should be at least 13 years old. One account is for one
          person: please do not share yours.
        </p>
      </LegalSection>

      <LegalSection title="Your account and your content">
        <p>
          What you add to Params (your courses, tasks, money records, shifts and
          events) is yours. We do not claim any ownership of it. You allow us
          to store and process it only so that Params can work for you, as
          described in our{" "}
          <Link className="link link-primary" href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
        <p>
          You are responsible for keeping your Google account secure and for
          what you add to Params.
        </p>
      </LegalSection>

      <LegalSection title="Please do not">
        <LegalList>
          <li>try to see, change or delete another person&apos;s data</li>
          <li>attack, overload or try to break Params or the services it runs on</li>
          <li>use scripts or bots to create accounts or send large numbers of requests</li>
          <li>use Params for anything illegal</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Not professional advice">
        <p>
          Params is a note-keeping tool. The balance, earnings and totals it
          shows are calculated from what you enter, and the currency is only a
          label, nothing is converted. Do not rely on Params as financial, tax,
          legal or academic advice, and double-check anything important.
        </p>
      </LegalSection>

      <LegalSection title="Availability and your data">
        <p>
          Params runs on free hosting. It can be slow to start after a quiet
          period, it can be unavailable at times, and it can change or end. We
          keep private backups and look after your data, but we cannot promise
          that nothing will ever be lost. Please download a copy of your data
          from Settings now and then.
        </p>
      </LegalSection>

      <LegalSection title="Ending your use of Params">
        <p>
          You can delete your account at any time in Settings. We may suspend or
          remove an account that breaks these terms or puts the service or
          other people at risk.
        </p>
      </LegalSection>

      <LegalSection title="No guarantees, and limits on responsibility">
        <p>
          Params is provided &quot;as is&quot;, without promises that it will be
          error-free or always available. As far as the law allows, we are not
          responsible for losses that come from using Params or not being able
          to use it, such as lost data or lost time. Nothing here limits any
          rights you have under the law that cannot be limited.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          We may update these terms. When we do, we will change the date at the
          top. If you keep using Params after a change, it means you accept the
          new terms.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms? Email{" "}
          <a className="link link-primary" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
