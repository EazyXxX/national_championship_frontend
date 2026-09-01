"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/shared/ui/button";
import { Menu } from "lucide-react";
import Link from "next/link";

type Route = {
 name: string;
 href: string;
};

type MobileMenuProps = {
 routes: Route[];
};

const MobileMenu = ({ routes }: MobileMenuProps) => {
 const [isOpen, setIsOpen] = useState(false);
 const menuRef = useRef<HTMLDivElement>(null);

 useEffect(() => {
  const handleClickOutside = (event: MouseEvent) => {
   if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
    setIsOpen(false);
   }
  };

  document.addEventListener("mousedown", handleClickOutside);
  return () => {
   document.removeEventListener("mousedown", handleClickOutside);
  };
 }, []);

 return (
  <div className="min-[1152px]:hidden" ref={menuRef}>
   <Button
    variant="ghost"
    className="text-[var(--common-white)] size-16"
    onClick={() => setIsOpen(!isOpen)}
   >
    {<Menu size={46} />}
   </Button>

   {isOpen && (
    <div className="absolute top-full left-0 right-0 bg-gradient-to-br from-[var(--main-red)]/85 to-[var(--secondary-red)]/85 backdrop-blur-sm px-4 z-50">
     <nav className="flex flex-col">
      {routes.map((route, index) => (
       <React.Fragment key={route.name}>
        {index !== 0 && <div className="h-[1px] bg-white/10 -mx-4" />}
        <Link
         href={route.href}
         className="text-[var(--common-white)] text-lg transition-all hover:bg-white/5 active:bg-white/15 p-4 -mx-4"
         onClick={() => setIsOpen(false)}
        >
         {route.name}
        </Link>
       </React.Fragment>
      ))}
     </nav>
    </div>
   )}
  </div>
 );
};

export default MobileMenu; 