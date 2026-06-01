import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useGoals } from "@/lib/queries";
import { api } from "@/lib/api";
import type { Goal } from "@/lib/types";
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
import { Plus, Pencil, Trash2, Flag, PiggyBank } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatMoney, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/goals")({
  head: () => ({ meta: [{ title: "Goals — FinPilot" }] }),
  component: GoalsPage,
});

function GoalsPage() {
  const { t } = useTranslation();
  const { data: goals, isLoading } = useGoals();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [contributing, setContributing] = useState<Goal | null>(null);
  const qc = useQueryClient();

  const del = useMutation({
    mutationFn: (id: string) => api(`/api/goals/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("goals.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("goals.subtitle")}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" /> {t("goals.newGoal")}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-2 w-full rounded-full" />
            </Card>
          ))}
        </div>
      ) : !goals || goals.length === 0 ? (
        <Card className="p-10 text-center">
          <Flag className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-muted-foreground">No goals yet.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const pct = Math.min(
              100,
              g.target_amount > 0
                ? (g.current_amount / g.target_amount) * 100
                : 0,
            );
            return (
              <Card key={g.id} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium">{g.name}</div>
                    {g.deadline && (
                      <div className="text-xs text-muted-foreground">
                        Due {formatDate(g.deadline)}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setContributing(g)}
                      title="Contribute"
                    >
                      <PiggyBank className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditing(g);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Delete goal "${g.name}"?`))
                          del.mutate(g.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-[color:var(--success)]">
                    {formatMoney(g.current_amount)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    / {formatMoney(g.target_amount)}
                  </span>
                </div>
                <Progress value={pct} className="mt-3" />
                <div className="mt-1 text-right text-xs text-muted-foreground">
                  {pct.toFixed(0)}% reached
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <GoalDialog open={open} onOpenChange={setOpen} editing={editing} />
      <ContributeDialog
        goal={contributing}
        onClose={() => setContributing(null)}
      />
    </div>
  );
}

function GoalDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Goal | null;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [current, setCurrent] = useState("");
  const [deadline, setDeadline] = useState("");

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        return api(`/api/goals/${editing.id}`, {
          method: "PUT",
          body: {
            name,
            target_amount: parseFloat(target),
            deadline: deadline || null,
          },
        });
      }
      return api("/api/goals/", {
        method: "POST",
        body: {
          name,
          target_amount: parseFloat(target),
          current_amount: current ? parseFloat(current) : 0,
          deadline: deadline || null,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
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
          setTarget(String(editing?.target_amount ?? ""));
          setCurrent(String(editing?.current_amount ?? ""));
          setDeadline(editing?.deadline?.slice(0, 10) ?? "");
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit goal" : "New goal"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Target amount</Label>
              <Input
                type="number"
                step="0.01"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </div>
            {!editing && (
              <div>
                <Label>Starting amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              </div>
            )}
          </div>
          <div>
            <Label>Deadline (optional)</Label>
            <Input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={!name || !target || save.isPending}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ContributeDialog({
  goal,
  onClose,
}: {
  goal: Goal | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");

  const contribute = useMutation({
    mutationFn: () =>
      api(`/api/goals/${goal!.id}/contribute`, {
        method: "POST",
        body: { amount: parseFloat(amount) },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["goals"] });
      toast.success("Contribution added");
      onClose();
      setAmount("");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <Dialog open={!!goal} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Contribute to "{goal?.name}"</DialogTitle>
        </DialogHeader>
        <div>
          <Label>Amount</Label>
          <Input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => contribute.mutate()}
            disabled={!amount || contribute.isPending}
          >
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
