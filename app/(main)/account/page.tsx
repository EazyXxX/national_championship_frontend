import { Suspense } from "react";
import { AccountProfile } from "@/widgets/AccountProfile";

export default function AccountPage() {
  return (
    <Suspense>
      <AccountProfile />
    </Suspense>
  );
}
