import Image from "next/image";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import Link from "next/link";
import AuthButton from "@/entities/event/ui/AuthButton";

const Header = () => {
  return (
    <header 
      className="h-40 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-5 flex items-center justify-between"
      suppressHydrationWarning
    >
      <div className="flex items-center gap-6 text-lg" suppressHydrationWarning>
        <Link href="/" className="shrink-0" suppressHydrationWarning>
          <Image
            width="140"
            height="140"
            alt="logo"
            src="/pankr_logo.png"
            className="max-w-[120px] lg:max-w-[140px] transition-opacity duration-200 hover:opacity-88"
            priority
            suppressHydrationWarning
          />
        </Link>
        <div
          className="pb-2 hidden sm:block"
          style={{
            textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)",
          }}
          suppressHydrationWarning
        >
          <span className="text-sm text-[var(--common-white-80)] italic" suppressHydrationWarning>
            Ростовская областная спортивная общественная организация
          </span>
          <h1 className="max-w-[420px] text-md sm:text-xl md:text-2xl lg:text-[32px] font-extrabold leading-tight tracking-tight text-[var(--common-white)] bg-clip-text" suppressHydrationWarning>
            Федерация Панкратиона
          </h1>
        </div>
      </div>
      {/* <MainNavigation /> */}
      <div className="flex gap-5" suppressHydrationWarning>
        <AuthButton />
        <ThemeToggle />
      </div>
    </header>
  );
};

export default Header;
