import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCategories } from "@/lib/queries";
import { api } from "@/lib/api";
import type { Category, TransactionType } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/categories")({
  head: () => ({ meta: [{ title: "Categories — FinPilot" }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { t } = useTranslation();
  const { data: cats, isLoading } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const qc = useQueryClient();

  const del = useMutation({
    mutationFn: (id: string) => api(`/api/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      toast.success(t("categories.deleted"));
    },
    onError: (e: any) => toast.error(e.message),
  });

  const list = (type: TransactionType) =>
    (cats ?? []).filter((c) => c.type === type);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("categories.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("categories.subtitle")}</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> {t("categories.newCategory")}
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <ul className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center justify-between p-4">
                <Skeleton className="h-4 w-40" />
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
      <Tabs defaultValue="expense">
        <TabsList>
          <TabsTrigger value="expense">{t("categories.expense")}</TabsTrigger>
          <TabsTrigger value="income">{t("categories.income")}</TabsTrigger>
          <TabsTrigger value="transfer">{t("categories.transfer")}</TabsTrigger>
        </TabsList>
        {(["expense", "income", "transfer"] as const).map((tp) => (
          <TabsContent key={tp} value={tp} className="mt-4">
            <Card>
              <ul className="divide-y divide-border">
                {list(tp).length === 0 && (
                  <li className="p-6 text-sm text-muted-foreground">{t("categories.empty")}</li>
                )}
                {list(tp).map((c) => {
                  const system = !c.user_id;
                  return (
                    <li key={c.id} className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{c.name}</span>
                        {system && (
                          <Badge variant="secondary" className="gap-1">
                            <Lock className="h-3 w-3" />
                            {t("categories.system")}
                          </Badge>
                        )}
                      </div>
                      {!system && (
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              setEditing(c);
                              setOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (confirm(t("categories.deleteConfirm", { name: c.name }))) del.mutate(c.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      )}
      <CategoryDialog open={open} onOpenChange={setOpen} editing={editing} />
    </div>
  );
}

function CategoryDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Category | null;
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>("expense");

  const save = useMutation({
    mutationFn: () =>
      editing
        ? api(`/api/categories/${editing.id}`, { method: "PUT", body: { name, type } })
        : api("/api/categories/", { method: "POST", body: { name, type } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      toast.success(editing ? t("categories.updated") : t("categories.created"));
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (v) {
          setName(editing?.name ?? "");
          setType(editing?.type ?? "expense");
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? t("categories.editCategory") : t("categories.newCategory")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>{t("common.name")}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label>{t("common.type")}</Label>
            <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">{t("categories.expense")}</SelectItem>
                <SelectItem value="income">{t("categories.income")}</SelectItem>
                <SelectItem value="transfer">{t("categories.transfer")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => save.mutate()} disabled={!name || save.isPending}>
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
