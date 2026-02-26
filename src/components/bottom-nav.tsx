"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUnread } from "@/components/unread-provider";

export function BottomNav() {
  const pathname = usePathname();
  const { unreadCount } = useUnread();

  const tabs = [
    {
      label: "Listen",
      href: "/lists",
      icon: ShoppingCart,
      active: pathname.startsWith("/lists"),
    },
    {
      label: "Nachrichten",
      href: "/messages",
      icon: MessageCircle,
      active: pathname.startsWith("/messages"),
      badge: unreadCount,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-16 max-w-lg mx-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 transition-colors relative",
              tab.active
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div className="relative">
              <tab.icon className="h-5 w-5" />
              {tab.badge && tab.badge > 0 ? (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {tab.badge > 99 ? "99+" : tab.badge}
                </span>
              ) : null}
            </div>
            <span className="text-xs font-medium">{tab.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
