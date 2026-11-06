
import type { ReactNode } from "react";
import SideNav from "@/components/SideNav";
import AuthGuard from "@/components/AuthGuard";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGuard>
      <SideNav>{children}</SideNav>
    </AuthGuard>
  );
}
