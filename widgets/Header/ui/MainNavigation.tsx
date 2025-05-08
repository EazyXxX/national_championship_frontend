import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@radix-ui/react-navigation-menu";
import Link from "next/link";
import React from "react";
import { Button } from "@/shared/ui/button";
import MobileMenu from "./MobileMenu";

const routes = [
  {
    name: "Соревнования",
    href: "/",
  },
  {
    name: "Контакты",
    href: "/",
  },
  {
    name: "Прочее",
    href: "/",
  },
];

const MainNavigation = () => {
  return (
    <>
      <NavigationMenu className="hidden min-[1152px]:block">
        <NavigationMenuList className="flex gap-10 max-w-[540px] overflow-auto">
          {routes.map((route, index) => (
            <React.Fragment key={route.name}>
              {index !== 0 && (
                <div className="w-[2px] h-10 bg-[var(--grey-white)]" />
              )}
              <NavigationMenuItem className="flex">
                <Link href={route.href} legacyBehavior passHref>
                  <NavigationMenuLink className="flex items-center justify-center transition-opacity duration-200 hover:opacity-90">
                    <Button
                      variant="link"
                      className="text-lg text-[var(--common-white)]"
                    >
                      {route.name}
                    </Button>
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
            </React.Fragment>
          ))}
        </NavigationMenuList>
      </NavigationMenu>

      <div className="min-[1152px]:hidden">
        <MobileMenu routes={routes} />
      </div>
    </>
  );
};

export default MainNavigation;
