import { createClient } from "@/lib/supabase/server";
import { ShoppingListOverview } from "@/components/shopping-list-overview";

export default async function ListsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: lists } = await supabase
    .from("shopping_lists")
    .select("*, shopping_list_items(id, checked)")
    .order("created_at", { ascending: false });

  const enrichedLists = (lists ?? []).map((list) => ({
    id: list.id,
    title: list.title,
    status: list.status as "open" | "closed",
    created_at: list.created_at,
    itemCount: list.shopping_list_items?.length ?? 0,
    checkedCount: list.shopping_list_items?.filter((i: { checked: boolean }) => i.checked).length ?? 0,
  }));

  return (
    <ShoppingListOverview lists={enrichedLists} userId={user!.id} />
  );
}
