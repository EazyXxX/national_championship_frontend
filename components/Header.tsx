import Image from "next/image";
import { ThemeToggle } from "./ThemeToggle";
import MainNavigation from "./MainNavigation";
import Link from "next/link";
import { Button } from "./ui/button";

const Header = () => {
  return (
    <header className="h-40 bg-gradient-to-br from-[var(--main-red)] to-[var(--secondary-red)] px-5 flex items-center justify-between">
      <div className="flex items-center gap-6 text-lg">
        <Link href="/">
          <Image
            width="140"
            height="140"
            alt="logo"
            src="/pankr_logo.png"
            className="max-w-full"
          />
        </Link>
        <h1
          className="max-w-[390px] text-md sm:text-xl md:text-2xl lg:text-3xl font-extrabold leading-tight tracking-tight text-[var(--common-white)] bg-clip-text"
          style={{
            textShadow: "2px 2px 4px rgba(0, 0, 0, 0.3)",
          }}
        >
          Федерация Панкратиона Ростовской области
        </h1>
      </div>
      <MainNavigation />
      <div className="flex gap-5">
        <Link href="/" legacyBehavior passHref>
          <Button className="text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]">
            Личный кабинет
          </Button>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
};

export default Header;
