import { Suspense } from "react";
import { AccountProfile } from "@/widgets/AccountProfile";
import { PageLoading } from "@/shared/ui/page-loading";

export default function AccountPage() {
  return (
    // Без fallback граница отдавала пустую область: шапка и подвал были на
    // месте, а середина выглядела сломанной. Вид загрузки — общий для всего
    // приложения.
    <Suspense fallback={<PageLoading />}>
      <AccountProfile />
    </Suspense>
  );
}
