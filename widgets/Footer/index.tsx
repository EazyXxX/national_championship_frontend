import Image from "next/image";
import Link from "next/link";
import {
  ORG_ADDRESS_LINES,
  ORG_EMAIL,
  ORG_INN,
  ORG_KPP,
  ORG_LEGAL_FORM,
  ORG_OGRN,
  ORG_RIGHTS_RESERVED,
  ORG_SHORT_NAME,
} from "@/shared/config/org";

const socials = [
  {
    href: "https://vk.com/tgn2012",
    alt: "VK",
    src: "/VK_Logo.svg",
    width: 101,
    height: 100,
    className: "h-8 w-auto max-w-none rounded-md shadow sm:h-9 lg:h-12",
  },
  {
    href: "https://rutube.ru/channel/28377765/videos/",
    alt: "RuTube",
    src: "/Icon_RUTUBE_dark_color.svg",
    width: 132,
    height: 132,
    className: "h-8 w-auto max-w-none rounded-2xl shadow sm:h-9 lg:h-12",
  },
  {
    href: "https://www.youtube.com/channel/UC8C4QmLA1mYcud9x8Mbb35w",
    alt: "YouTube",
    src: "/YouTube.svg",
    width: 235,
    height: 165,
    className:
      "h-[1.4rem] w-auto max-w-none rounded-md shadow sm:h-[1.6rem] lg:h-[2.15rem]",
  },
] as const;

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] px-5 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="grid grid-cols-1 items-start gap-6 text-center lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-10 lg:text-left">
        <div className="contents lg:flex lg:max-w-[22rem] lg:flex-col lg:items-start lg:gap-4 lg:justify-self-start">
          <address className="order-1 m-0 not-italic">
            <p className="text-sm text-[var(--common-white)]">
              Связаться с нами:
            </p>
            <a
              href={`mailto:${ORG_EMAIL}`}
              className="mt-1 inline-block text-sm text-[var(--common-white)] underline [overflow-wrap:anywhere] transition-colors duration-200 hover:text-gray-300 hover:no-underline"
            >
              {ORG_EMAIL}
            </a>
          </address>

          <div className="order-4 text-xs leading-5 text-[var(--common-white-80)] lg:order-2">
            <p>
              © {year} {ORG_LEGAL_FORM}{" "}
              <span className="whitespace-nowrap">«{ORG_SHORT_NAME}».</span>
            </p>
            <p>{ORG_RIGHTS_RESERVED}</p>
            <Link
              href="/legal"
              className="mt-1 inline-block text-xs leading-5 text-[var(--common-white-80)] underline transition-colors hover:text-[var(--common-white)] hover:no-underline"
            >
              Обработка персональных данных (152-ФЗ)
            </Link>
          </div>
        </div>

        <div className="order-2 flex h-8 items-center justify-center gap-3 sm:h-9 lg:order-none lg:h-12 lg:gap-4 lg:self-center">
          {socials.map((social) => (
            <a
              key={social.href}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.alt}
              className="inline-flex items-center transition-opacity duration-200 hover:opacity-80"
            >
              <Image
                width={social.width}
                height={social.height}
                alt=""
                src={social.src}
                className={social.className}
              />
            </a>
          ))}
        </div>

        <div className="order-3 min-w-0 text-sm text-[var(--common-white)] lg:order-none lg:max-w-[22rem] lg:justify-self-end lg:text-right">
          <p>Юридический адрес:</p>
          <p className="mt-1 text-xs leading-5 text-[var(--common-white-80)]">
            {ORG_ADDRESS_LINES[0]}
            <br />
            {ORG_ADDRESS_LINES[1]}
          </p>
          <p className="mt-2 text-xs leading-5 text-[var(--common-white-80)]">
            ОГРН {ORG_OGRN}
            <br />
            ИНН {ORG_INN}
            <br />
            КПП {ORG_KPP}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
