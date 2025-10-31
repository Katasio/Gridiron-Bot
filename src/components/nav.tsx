"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href;

  return (
    <Link
      href={href}
      className={cn(
        "px-3 py-2 text-sm font-medium rounded-md transition-colors",
        active
          ? "bg-neutral-900 text-white"
          : "text-neutral-700 hover:bg-neutral-200 hover:text-neutral-900"
      )}
    >
      {label}
    </Link>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-50 w-full bg-white/70 backdrop-blur-md border-b border-neutral-200">
      <div className="mx-auto flex items-center justify-between h-14 max-w-[1280px] px-6">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold tracking-tight text-neutral-900">
             Gridiron Coach
          </span>
        </div>

        <nav className="flex gap-1 sm:gap-2">
          <NavLink href="/" label="Chat" />
          <NavLink href="/learn" label="Fast Knowledge" />
          <NavLink href="/schedule" label="Schedule" />
        </nav>
      </div>
    </header>
  );
}
