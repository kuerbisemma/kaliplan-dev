import { createClient } from "@/lib/supabase/server";
import { ChatView } from "@/components/chat-view";

export default async function MessagesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: true });

  // Mark unread messages from the other person as read
  await supabase
    .from("messages")
    .update({ read: true })
    .eq("read", false)
    .neq("sender_id", user!.id);

  return (
    <ChatView
      initialMessages={messages ?? []}
      userId={user!.id}
    />
  );
}
