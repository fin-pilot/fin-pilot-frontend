import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useBudgets, useCategories } from "@/lib/queries";
import { api } from "@/lib/api";
import type { Budget } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
import { Plus, Pencil, Trash2, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatMoney, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/budgets")({
  head: () => ({ meta: [{ title: "Budgets — FinPilot" }] }),
  component: BudgetsPage,
});

function BudgetsPage() {
  const { t } = useTranslation();
  const { data: budgets, isLoading } = useBudgets();
  const { data: cats } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const qc = useQueryClient();

  const del = useMutation({
    mutationFn: (id: string) => api(`/api/budgets/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const catName = (id: string) => cats?.find((c) => c.id === id)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("budgets.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("budgets.subtitle")}</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> {t("budgets.newBudget")}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-2 w-full rounded-full" />
            </Card>
          ))}
        </div>
      ) : !budgets || budgets.length === 0 ? (
        <Card className="p-10 text-center">
          <Target className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-muted-foreground">No budgets yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b) => {
            const pct = Math.min(100, (b.spent_amount / b.limit_amount) * 100);
            const tone =
              pct >= 100 ? "expense" : pct >= 80 ? "warning" : "success";
            return (
              <Card key={b.id} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium">{b.name || catName(b.category_id)}</div>
                    <div className="text-xs text-muted-foreground">
                      {catName(b.category_id)} · {formatDate(b.start_date)} – {formatDate(b.end_date)}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditing(b);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Delete this budget?")) del.mutate(b.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between font-mono tabular-nums">
                  <span
                    className={
                      tone === "expense"
                        ? "text-[color:var(--expense)]"
                        : tone === "warning"
                          ? "text-[color:var(--warning)]"
                          : "text-[color:var(--success)]"
                    }
                  >
                    {formatMoney(b.spent_amount)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    / {formatMoney(b.limit_amount)}
                  </span>
                </div>
                <Progress
                  value={pct}
                  className={cn(
                    "mt-3",
                    tone === "expense"
                      ? "[&>div]:bg-[color:var(--expense)]"
                      : tone === "warning"
                        ? "[&>div]:bg-[color:var(--warning)]"
                        : "[&>div]:bg-[color:var(--success)]",
                  )}
                />
                <div className="mt-1 text-right text-xs text-muted-foreground">
                  {pct.toFixed(0)}% used
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <BudgetDialog open={open} onOpenChange={setOpen} editing={editing} />
    </div>
  );
}

function BudgetDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Budget | null;
}) {
  const { data: cats } = useCategories();
  const qc = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);
  const monthEnd = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return d.toISOString().slice(0, 10);
  })();

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [limit, setLimit] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(monthEnd);

  const save = useMutation({
    mutationFn: () => {
      const start_date = new Date(start).toISOString();
      const end_date = new Date(end).toISOString();
      const limit_amount = parseFloat(limit);
      return editing
        ? api(`/api/budgets/${editing.id}`, {
            method: "PUT",
            body: { name, limit_amount, start_date, end_date },
          })
        : api("/api/budgets/", {
            method: "POST",
            body: {
              name,
              category_id: categoryId,
              limit_amount,
              start_date,
              end_date,
            },
          });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success(editing ? "Updated" : "Created");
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
          setCategoryId(editing?.category_id ?? "");
          setLimit(String(editing?.limit_amount ?? ""));
          setStart(editing?.start_date?.slice(0, 10) ?? today);
          setEnd(editing?.end_date?.slice(0, 10) ?? monthEnd);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit budget" : "New budget"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Groceries — May" />
          </div>
          {!editing && (
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {(cats ?? [])
                    .filter((c) => c.type === "expense")
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label>Limit</Label>
            <Input
              type="number"
              step="0.01"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Start</Label>
              <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div>
              <Label>End</Label>
              <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={!name || !limit || (!editing && !categoryId) || save.isPending}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
