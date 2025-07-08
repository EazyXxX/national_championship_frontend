import Image from "next/image";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import MainNavigation from "@/widgets/Header/ui/MainNavigation";
import Link from "next/link";
import AuthButton from "@/entities/event/ui/AuthButton";

const Header = () => {
  return (
    <header className="h-40 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-5 flex items-center justify-between">
      <div className="flex items-center gap-6 text-lg">
        <Link href="/" className="shrink-0">
          <Image
            width="140"
            height="140"
            alt="logo"
            src="/pankr_logo.png"
            className="max-w-[120px] lg:max-w-[140px] transition-opacity duration-200 hover:opacity-88"
          />
        </Link>
        <div
          className="pb-2 hidden sm:block"
          style={{
            textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)",
          }}
        >
          <span className="text-sm text-[var(--common-white-80)] italic">
            Ростовская областная спортивная общественная организация
          </span>
          <h1 className="max-w-[420px] text-md sm:text-xl md:text-2xl lg:text-[32px] font-extrabold leading-tight tracking-tight text-[var(--common-white)] bg-clip-text">
            Федерация Панкратиона
          </h1>
        </div>
      </div>
      {/* <MainNavigation /> */}
      <div className="flex gap-5">
        <AuthButton />
        <ThemeToggle />
      </div>
    </header>
  );
};

export default Header;
