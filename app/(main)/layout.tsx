import Header from "@/widgets/Header";
import Footer from "@/widgets/Footer";
import { PAGE_SHELL_CLASS } from "@/shared/config/layout";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <Header />
      {/*
        Колонка, а не просто блок: содержимое страницы (скелетоны и
        `PageLoading`) растягивается на всё место между шапкой и подвалом, а
        подвал стоит внизу вьюпорта, а не подгоняется фиксированной высотой
        `min-h-[80vh]`, из-за которой он всегда уезжал под сгиб.
      */}
      <div className={`flex flex-1 flex-col ${PAGE_SHELL_CLASS}`}>
        {children}
      </div>
      <Footer />
    </div>
  );
}
