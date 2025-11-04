import Header from "@/widgets/Header";
import Footer from "@/widgets/Footer";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <div className="min-h-screen" suppressHydrationWarning>{children}</div>
      <Footer />
    </>
  );
}
