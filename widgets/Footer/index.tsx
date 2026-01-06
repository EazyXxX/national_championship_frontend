import Link from "next/link";
import UnderlinedLink from "@/shared/ui/underlinedLink";
import Image from "next/image";

const Email = "pankration.rostovregion@gmail.com";

const Footer = () => {
  return (
    <footer className="bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] px-5 py-8 flex flex-col lg:flex-row items-center lg:items-start justify-center lg:justify-between gap-y-6 lg:gap-y-0 lg:gap-x-8 text-center lg:text-left" suppressHydrationWarning>
      <div className="flex flex-col lg:flex-row items-center gap-2 md:gap-4">
        <p className="text-white text-base font-normal mb-2 md:mb-0">Связаться с нами:</p>
        <UnderlinedLink
          className="text-white"
          href={`mailto:${Email}`}
          variant="light"
        >
          {Email}
        </UnderlinedLink>
      </div>
      <div className="flex gap-4 justify-center lg:justify-center">
        <Link
          href="https://vk.com/tgn2012"
          className="flex items-center hover:opacity-80 transition-opacity duration-300"
        >
          <Image
            width="150"
            height="150"
            alt="VK.com icon"
            src="/VK_Logo.svg"
            className="max-w-12 shadow rounded-md"
          />
        </Link>
        <Link
          href="https://rutube.ru/channel/28377765/videos/"
          className="flex items-center hover:opacity-80 transition-opacity duration-300"
        >
          <Image
            width="150"
            height="150"
            alt="RuTube icon"
            src="/Icon_RUTUBE_dark_color.svg"
            className="max-w-12 shadow rounded-2xl"
          />
        </Link>
        <Link
          href="https://m.youtube.com/channel/UC8C4QmLA1mYcud9x8Mbb35w"
          className="flex items-center hover:opacity-80 transition-opacity duration-300"
        >
          <Image
            width="150"
            height="150"
            alt="YouTube icon"
            src="/YouTube.svg"
            className="max-w-13 shadow rounded-md"
          />
        </Link>
      </div>
      <div className="flex justify-center lg:justify-center">
        <p className="text-xs max-w-100 text-[var(--common-white)]">
          © {new Date().getFullYear().toString()} Ростовская областная спортивная общественная организация
          &quot;Федерация Панкратиона&quot;. Все права защищены
        </p>
      </div>
    </footer>
  );
};

export default Footer;
