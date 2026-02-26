"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft,
  Plus,
  X,
  Archive,
  Copy,
  RotateCcw,
  Trash2,
} from "lucide-react";

interface ShoppingList {
  id: string;
  title: string;
  status: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface ShoppingListItem {
  id: string;
  list_id: string;
  name: string;
  checked: boolean;
  added_by: string;
  position: number;
  created_at: string;
}

interface ShoppingListDetailProps {
  list: ShoppingList;
  initialItems: ShoppingListItem[];
  userId: string;
}

export function ShoppingListDetail({
  list: initialList,
  initialItems,
  userId,
}: ShoppingListDetailProps) {
  const router = useRouter();
  const [list, setList] = useState(initialList);
  const [items, setItems] = useState(initialItems);
  const [newItemName, setNewItemName] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(initialList.title);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const isClosed = list.status === "closed";

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient();

    const itemsChannel = supabase
      .channel(`list-items-${list.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shopping_list_items",
          filter: `list_id=eq.${list.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setItems((prev) => {
              if (prev.find((i) => i.id === (payload.new as ShoppingListItem).id)) return prev;
              return [...prev, payload.new as ShoppingListItem];
            });
          } else if (payload.eventType === "UPDATE") {
            setItems((prev) =>
              prev.map((i) =>
                i.id === (payload.new as ShoppingListItem).id
                  ? (payload.new as ShoppingListItem)
                  : i
              )
            );
          } else if (payload.eventType === "DELETE") {
            setItems((prev) =>
              prev.filter((i) => i.id !== (payload.old as { id: string }).id)
            );
          }
        }
      )
      .subscribe();

    const listChannel = supabase
      .channel(`list-${list.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "shopping_lists",
          filter: `id=eq.${list.id}`,
        },
        (payload) => {
          setList(payload.new as ShoppingList);
          setTitle((payload.new as ShoppingList).title);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(itemsChannel);
      supabase.removeChannel(listChannel);
    };
  }, [list.id]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newItemName.trim() || isClosed) return;

    const supabase = createClient();
    const name = newItemName.trim();
    setNewItemName("");

    // Optimistic: sofort anzeigen
    const optimisticItem: ShoppingListItem = {
      id: `temp-${Date.now()}`,
      list_id: list.id,
      name,
      checked: false,
      added_by: userId,
      position: items.length,
      created_at: new Date().toISOString(),
    };
    setItems((prev) => [...prev, optimisticItem]);

    const { data } = await supabase
      .from("shopping_list_items")
      .insert({
        list_id: list.id,
        name,
        added_by: userId,
        position: items.length,
      })
      .select()
      .single();

    if (data) {
      setItems((prev) =>
        prev.map((i) => (i.id === optimisticItem.id ? data : i))
      );
    }

    addInputRef.current?.focus();
  }

  async function toggleItem(itemId: string, checked: boolean) {
    // Optimistic update
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, checked } : i))
    );

    const supabase = createClient();
    await supabase
      .from("shopping_list_items")
      .update({ checked })
      .eq("id", itemId);
  }

  async function deleteItem(itemId: string) {
    setItems((prev) => prev.filter((i) => i.id !== itemId));

    const supabase = createClient();
    await supabase.from("shopping_list_items").delete().eq("id", itemId);
  }

  async function updateTitle() {
    setEditingTitle(false);
    if (title.trim() === list.title) return;
    if (!title.trim()) {
      setTitle(list.title);
      return;
    }

    const supabase = createClient();
    await supabase
      .from("shopping_lists")
      .update({ title: title.trim() })
      .eq("id", list.id);
  }

  async function closeList() {
    const supabase = createClient();
    await supabase
      .from("shopping_lists")
      .update({ status: "closed" })
      .eq("id", list.id);
    setList((prev) => ({ ...prev, status: "closed" }));
  }

  async function reopenList() {
    const supabase = createClient();
    await supabase
      .from("shopping_lists")
      .update({ status: "open" })
      .eq("id", list.id);
    setList((prev) => ({ ...prev, status: "open" }));
  }

  async function copyList() {
    const supabase = createClient();

    // Create new list
    const { data: newList } = await supabase
      .from("shopping_lists")
      .insert({
        title: `${list.title} (Kopie)`,
        created_by: userId,
      })
      .select("id")
      .single();

    if (!newList) return;

    // Copy items (unchecked)
    const itemsToCopy = items.map((item, idx) => ({
      list_id: newList.id,
      name: item.name,
      added_by: userId,
      position: idx,
      checked: false,
    }));

    if (itemsToCopy.length > 0) {
      await supabase.from("shopping_list_items").insert(itemsToCopy);
    }

    router.push(`/lists/${newList.id}`);
  }

  async function deleteList() {
    const supabase = createClient();
    await supabase.from("shopping_lists").delete().eq("id", list.id);
    router.push("/lists");
  }

  const uncheckedItems = items.filter((i) => !i.checked);
  const checkedItems = items.filter((i) => i.checked);

  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/lists")}
          className="shrink-0"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        {editingTitle ? (
          <Input
            ref={titleInputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={updateTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") updateTitle();
              if (e.key === "Escape") {
                setTitle(list.title);
                setEditingTitle(false);
              }
            }}
            className="text-xl font-bold h-auto py-1"
            autoFocus
          />
        ) : (
          <h1
            className="text-xl font-bold truncate cursor-pointer hover:text-primary/80 transition-colors"
            onClick={() => {
              if (!isClosed) setEditingTitle(true);
            }}
          >
            {title}
          </h1>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {isClosed ? (
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={reopenList}>
              <RotateCcw className="h-3.5 w-3.5" />
              Wieder öffnen
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={copyList}>
              <Copy className="h-3.5 w-3.5" />
              Kopieren
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-destructive hover:text-destructive"
              onClick={deleteList}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Löschen
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={closeList}>
            <Archive className="h-3.5 w-3.5" />
            Liste schließen
          </Button>
        )}
      </div>

      {/* Add item */}
      {!isClosed && (
        <form onSubmit={addItem} className="flex gap-2 mb-6">
          <Input
            ref={addInputRef}
            placeholder="Artikel hinzufügen..."
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="h-11"
          />
          <Button
            type="submit"
            size="icon"
            className="h-11 w-11 shrink-0"
            disabled={!newItemName.trim()}
          >
            <Plus className="h-5 w-5" />
          </Button>
        </form>
      )}

      {/* Items */}
      {items.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">
          Noch keine Artikel. Füge den ersten hinzu!
        </p>
      ) : (
        <div className="space-y-4">
          {/* Unchecked items */}
          {uncheckedItems.length > 0 && (
            <div className="space-y-1">
              {uncheckedItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onToggle={toggleItem}
                  onDelete={deleteItem}
                  disabled={isClosed}
                />
              ))}
            </div>
          )}

          {/* Checked items */}
          {checkedItems.length > 0 && (
            <div className="space-y-1">
              {uncheckedItems.length > 0 && (
                <p className="text-xs text-muted-foreground uppercase tracking-wide pt-2 pb-1">
                  Erledigt ({checkedItems.length})
                </p>
              )}
              {checkedItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onToggle={toggleItem}
                  onDelete={deleteItem}
                  disabled={isClosed}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  onToggle,
  onDelete,
  disabled,
}: {
  item: ShoppingListItem;
  onToggle: (id: string, checked: boolean) => void;
  onDelete: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 group transition-colors">
      <Checkbox
        checked={item.checked}
        onCheckedChange={(checked) => onToggle(item.id, !!checked)}
        disabled={disabled}
        className="h-5 w-5"
      />
      <span
        className={`flex-1 text-base ${
          item.checked ? "line-through text-muted-foreground" : ""
        }`}
      >
        {item.name}
      </span>
      {!disabled && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item.id);
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
