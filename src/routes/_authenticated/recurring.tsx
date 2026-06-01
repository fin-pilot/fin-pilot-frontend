import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAccounts, useCategories, useRecurring } from "@/lib/queries";
import { api } from "@/lib/api";
import type { Recurring, RecurringInterval, TransactionType } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Repeat, Play } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatMoney, formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/recurring")({
  head: () => ({ meta: [{ title: "Recurring — FinPilot" }] }),
  component: RecurringPage,
});

const INTERVALS: RecurringInterval[] = ["daily", "weekly", "monthly", "yearly"];

function RecurringPage() {
  const { t } = useTranslation();
  const { data: items, isLoading } = useRecurring();
  const { data: accounts } = useAccounts();
  const { data: cats } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Recurring | null>(null);
  const qc = useQueryClient();

  const accountName = (id: string) =>
    accounts?.find((a) => a.id === id)?.name ?? "—";
  const catName = (id: string | null) =>
    id ? cats?.find((c) => c.id === id)?.name ?? "—" : "—";

  const del = useMutation({
    mutationFn: (id: string) =>
      api(`/api/recurring/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recurring"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      api(`/api/recurring/${id}`, {
        method: "PUT",
        body: { is_active },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["recurring"] }),
    onError: (e: any) => toast.error(e.message),
  });

  const runNow = useMutation({
    mutationFn: () =>
      api("/api/recurring/process-manual", { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recurring"] });
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      toast.success("Recurring transactions processed");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("recurring.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("recurring.subtitle")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => runNow.mutate()}
            disabled={runNow.isPending}
          >
            <Play className="mr-2 h-4 w-4" /> {t("recurring.runNow")}
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            disabled={!accounts || accounts.length === 0}
          >
            <Plus className="mr-2 h-4 w-4" /> {t("recurring.newRecurring")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead>Next run</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-10 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : !items || items.length === 0 ? (
        <Card className="p-10 text-center">
          <Repeat className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-muted-foreground">No recurring transactions yet.</p>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Account</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead>Next run</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.description}</TableCell>
                  <TableCell>{accountName(r.account_id)}</TableCell>
                  <TableCell>{catName(r.category_id)}</TableCell>
                  <TableCell className="capitalize">{r.interval}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(r.next_date)}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatMoney(r.amount)}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={r.is_active}
                      onCheckedChange={(v) =>
                        toggle.mutate({ id: r.id, is_active: v })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditing(r);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        if (confirm("Delete this recurring transaction?"))
                          del.mutate(r.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <RecurringDialog
        open={open}
        onOpenChange={setOpen}
        editing={editing}
      />
    </div>
  );
}

function RecurringDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Recurring | null;
}) {
  const { data: accounts } = useAccounts();
  const { data: cats } = useCategories();
  const qc = useQueryClient();

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [type, setType] = useState<TransactionType>("expense");
  const [interval, setInterval] = useState<RecurringInterval>("monthly");
  const [startDate, setStartDate] = useState("");

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        // Backend RecurringUpdate only supports description/amount/is_active/next_date
        return api(`/api/recurring/${editing.id}`, {
          method: "PUT",
          body: {
            description,
            amount: parseFloat(amount),
          },
        });
      }
      return api("/api/recurring/", {
        method: "POST",
        body: {
          description,
          amount: parseFloat(amount),
          account_id: accountId,
          category_id: categoryId || null,
          type,
          interval,
          start_date: startDate || null,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["recurring"] });
      toast.success(editing ? "Updated" : "Created");
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const filteredCats = (cats ?? []).filter((c) => c.type === type);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (v) {
          setDescription(editing?.description ?? "");
          setAmount(String(editing?.amount ?? ""));
          setAccountId(editing?.account_id ?? accounts?.[0]?.id ?? "");
          setCategoryId(editing?.category_id ?? "");
          setType((editing?.type as TransactionType) ?? "expense");
          setInterval(editing?.interval ?? "monthly");
          setStartDate(editing?.start_date?.slice(0, 10) ?? "");
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit recurring" : "New recurring"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {!editing && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Type</Label>
                  <Select
                    value={type}
                    onValueChange={(v) => setType(v as TransactionType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Interval</Label>
                  <Select
                    value={interval}
                    onValueChange={(v) =>
                      setInterval(v as RecurringInterval)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INTERVALS.map((i) => (
                        <SelectItem key={i} value={i} className="capitalize">
                          {i}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Account</Label>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {(accounts ?? []).map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Category (optional)</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Optional" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCats.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Start date (optional)</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
            </>
          )}
          {editing && (
            <p className="text-xs text-muted-foreground">
              Account, category, type and interval can't be changed after
              creation. Use the toggle on the list to pause this schedule.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={
              !description ||
              !amount ||
              save.isPending ||
              (!editing && !accountId)
            }
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
