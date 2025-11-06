"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlusSquare, Search, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/upload", label: "Upload", icon: PlusSquare },
  { href: "/profile/me", label: "Profile", icon: User },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-t-black/10 bg-white/50 backdrop-blur-lg dark:border-t-white/10 dark:bg-black/50 md:hidden">
      <div className="container mx-auto grid grid-cols-4 items-center justify-items-center px-2">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className="w-full">
            <Button
              variant="ghost"
              className={cn(
                "flex w-full flex-col items-center justify-center gap-1 h-16 rounded-none text-xs text-neutral-500 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/5 dark:hover:text-white",
                (pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/')) && "text-primary dark:text-primary"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Button>
          </Link>
        ))}
      </div>
    </nav>
  );
}
