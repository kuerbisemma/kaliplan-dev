import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BottomNav } from "@/components/bottom-nav";
import { UnreadProvider } from "@/components/unread-provider";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch unread message count
  const { count } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("read", false)
    .neq("sender_id", user.id);

  return (
    <UnreadProvider initialCount={count ?? 0} userId={user.id}>
      <div className="min-h-dvh pb-20">
        {children}
      </div>
      <BottomNav />
    </UnreadProvider>
  );
}
