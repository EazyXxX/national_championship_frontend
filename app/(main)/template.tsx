import type { ReactNode } from "react";
import { PageTransition } from "@/shared/ui/page-transition";

export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
