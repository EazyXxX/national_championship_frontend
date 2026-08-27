import type { ReactNode } from "react";
import { AdminChrome } from "@/widgets/AdminChrome";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AdminChrome>{children}</AdminChrome>;
}
