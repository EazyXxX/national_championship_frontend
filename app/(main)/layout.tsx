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
      <div className={`flex-1 ${PAGE_SHELL_CLASS} min-h-[80vh]`}>
        {children}
      </div>
      <Footer />
    </div>
  );
}
