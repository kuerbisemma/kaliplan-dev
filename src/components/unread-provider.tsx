"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

interface UnreadContextType {
  unreadCount: number;
  decrementUnread: (count?: number) => void;
  resetUnread: () => void;
}

const UnreadContext = createContext<UnreadContextType>({
  unreadCount: 0,
  decrementUnread: () => {},
  resetUnread: () => {},
});

export function useUnread() {
  return useContext(UnreadContext);
}

export function UnreadProvider({
  children,
  initialCount,
  userId,
}: {
  children: React.ReactNode;
  initialCount: number;
  userId: string;
}) {
  const [unreadCount, setUnreadCount] = useState(initialCount);

  useEffect(() => {
    const supabase = createClient();

    // Listen for new messages from the other user
    const channel = supabase
      .channel("unread-messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          if (payload.new.sender_id !== userId) {
            setUnreadCount((prev) => prev + 1);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          // When a message is marked as read
          if (payload.new.read && !payload.old?.read && payload.new.sender_id !== userId) {
            setUnreadCount((prev) => Math.max(0, prev - 1));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const decrementUnread = useCallback((count = 1) => {
    setUnreadCount((prev) => Math.max(0, prev - count));
  }, []);

  const resetUnread = useCallback(() => {
    setUnreadCount(0);
  }, []);

  return (
    <UnreadContext.Provider value={{ unreadCount, decrementUnread, resetUnread }}>
      {children}
    </UnreadContext.Provider>
  );
}
