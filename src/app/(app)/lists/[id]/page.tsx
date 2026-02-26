import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ShoppingListDetail } from "@/components/shopping-list-detail";

export default async function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: list } = await supabase
    .from("shopping_lists")
    .select("*")
    .eq("id", id)
    .single();

  if (!list) {
    notFound();
  }

  const { data: items } = await supabase
    .from("shopping_list_items")
    .select("*")
    .eq("list_id", id)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  return (
    <ShoppingListDetail
      list={list}
      initialItems={items ?? []}
      userId={user!.id}
    />
  );
}
