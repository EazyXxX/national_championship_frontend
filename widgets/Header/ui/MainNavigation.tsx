"use client";

import MobileMenu from "./MobileMenu";
import {
  headerNavHasExtras,
  type HeaderNavItem,
} from "../lib/headerNavItems";

type MainNavigationProps = {
  items: HeaderNavItem[];
  extraSections?: { label: string; routes: HeaderNavItem[] }[];
};

const MainNavigation = ({ items, extraSections }: MainNavigationProps) => {
  const hasMenu =
    headerNavHasExtras(items) ||
    Boolean(extraSections?.some((section) => section.routes.length > 0));
  if (!hasMenu) return null;

  return (
    <div className="lg:hidden">
      <MobileMenu routes={items} extraSections={extraSections} />
    </div>
  );
};

export default MainNavigation;
