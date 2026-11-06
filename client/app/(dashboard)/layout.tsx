import type { ReactNode } from "react";
import SideNav from "@/components/SideNav";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <SideNav>{children}</SideNav>;
}