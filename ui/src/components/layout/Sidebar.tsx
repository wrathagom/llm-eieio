"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: "~" },
  { href: "/runs", label: "Runs", icon: ">" },
  { href: "/mentions", label: "Mentions", icon: "@" },
  { href: "/compare", label: "Compare", icon: "=" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 border-r bg-muted/30 min-h-screen p-4 flex flex-col gap-1">
      <div className="px-3 py-4 mb-4">
        <h1 className="text-lg font-bold tracking-tight">LLM EIEIO</h1>
        <p className="text-xs text-muted-foreground">LLM visibility tracker</p>
      </div>
      <nav className="flex flex-col gap-1">
        {navItems.map(({ href, label, icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="font-mono text-xs w-4">{icon}</span>
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
