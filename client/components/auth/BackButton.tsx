import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// Takes the visitor from login/register back to the landing page.
export default function BackButton({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="mb-6 inline-flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-gray-300 transition hover:border-violet-500/40 hover:bg-white/[0.07] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
    >
      <ArrowLeft size={16} />
      Back to home
    </Link>
  );
}
