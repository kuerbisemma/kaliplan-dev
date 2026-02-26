"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, ShoppingCart, Check } from "lucide-react";

interface ListSummary {
  id: string;
  title: string;
  status: "open" | "closed";
  created_at: string;
  itemCount: number;
  checkedCount: number;
}

interface ShoppingListOverviewProps {
  lists: ListSummary[];
  userId: string;
}

export function ShoppingListOverview({ lists, userId }: ShoppingListOverviewProps) {
  const router = useRouter();
  const [newTitle, setNewTitle] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const openLists = lists.filter((l) => l.status === "open");
  const closedLists = lists.filter((l) => l.status === "closed");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreating(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("shopping_lists")
      .insert({ title: newTitle.trim(), created_by: userId })
      .select("id")
      .single();

    if (!error && data) {
      setNewTitle("");
      setDialogOpen(false);
      router.push(`/lists/${data.id}`);
    }
    setCreating(false);
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Einkaufslisten</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="h-4 w-4" />
              Neue Liste
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Neue Einkaufsliste</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                placeholder="z.B. Wocheneinkauf"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                autoFocus
                className="h-11"
              />
              <Button
                type="submit"
                className="w-full"
                disabled={creating || !newTitle.trim()}
              >
                {creating ? "Erstelle..." : "Erstellen"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {lists.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Noch keine Listen</p>
          <p className="text-sm mt-1">Erstelle eure erste Einkaufsliste!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {openLists.length > 0 && (
            <div className="space-y-3">
              {openLists.map((list) => (
                <ListCard key={list.id} list={list} formatDate={formatDate} />
              ))}
            </div>
          )}

          {closedLists.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Abgeschlossen
              </h2>
              {closedLists.map((list) => (
                <ListCard key={list.id} list={list} formatDate={formatDate} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ListCard({
  list,
  formatDate,
}: {
  list: ListSummary;
  formatDate: (d: string) => string;
}) {
  const router = useRouter();

  return (
    <Card
      className="cursor-pointer transition-shadow hover:shadow-md active:scale-[0.98] transition-transform"
      onClick={() => router.push(`/lists/${list.id}`)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold truncate">{list.title}</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              {list.itemCount === 0
                ? "Keine Artikel"
                : `${list.checkedCount}/${list.itemCount} erledigt`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground">
              {formatDate(list.created_at)}
            </span>
            {list.status === "closed" ? (
              <Badge variant="secondary" className="text-xs gap-1">
                <Check className="h-3 w-3" />
                Erledigt
              </Badge>
            ) : list.itemCount > 0 && list.checkedCount === list.itemCount ? (
              <Badge variant="default" className="text-xs">
                Fertig!
              </Badge>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
