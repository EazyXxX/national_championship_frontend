"use client";

import MobileMenu from "./MobileMenu";
import {
  headerNavHasExtras,
  type HeaderNavItem,
} from "../lib/headerNavItems";

type MainNavigationProps = {
  items: HeaderNavItem[];
};

const MainNavigation = ({ items }: MainNavigationProps) => {
  if (!headerNavHasExtras(items)) return null;

  return (
    <div className="xl:hidden">
      <MobileMenu routes={items} />
    </div>
  );
};

export default MainNavigation;
