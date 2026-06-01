import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useAccounts,
  useCategories,
  useTransactions,
} from "@/lib/queries";
import { api, apiBlob } from "@/lib/api";
import type { Transaction, TransactionType, PredictCategoryResponse, TransactionImportResult } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Plus, Pencil, Trash2, Sparkles, Download, Upload } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { formatMoney, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/transactions")({
  head: () => ({ meta: [{ title: "Transactions — FinPilot" }] }),
  component: TransactionsPage,
});

function TransactionsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const limit = 50;
  const [fStart, setFStart] = useState("");
  const [fEnd, setFEnd] = useState("");
  const [fAccount, setFAccount] = useState("");
  const [fCategory, setFCategory] = useState("");
  const [fType, setFType] = useState<"" | TransactionType>("");
  const { data: txns, isLoading: txnsLoading } = useTransactions({
    limit,
    skip: page * limit,
    start_date: fStart ? new Date(fStart).toISOString() : undefined,
    end_date: fEnd ? new Date(fEnd).toISOString() : undefined,
    account_id: fAccount || undefined,
    category_id: fCategory || undefined,
    transaction_type: fType || undefined,
  });
  const { data: accounts } = useAccounts();
  const { data: cats } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const qc = useQueryClient();

  const exportCsv = async () => {
    try {
      const blob = await apiBlob("/api/transactions/export");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const accountMap = useMemo(
    () => Object.fromEntries((accounts ?? []).map((a) => [a.id, a])),
    [accounts],
  );
  const catMap = useMemo(
    () => Object.fromEntries((cats ?? []).map((c) => [c.id, c])),
    [cats],
  );

  const del = useMutation({
    mutationFn: (id: string) => api(`/api/transactions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t("transactions.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("transactions.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="mr-2 h-4 w-4" /> {t("transactions.export")}
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="mr-2 h-4 w-4" /> {t("transactions.import")}
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
            disabled={!accounts || accounts.length === 0}
          >
            <Plus className="mr-2 h-4 w-4" /> {t("transactions.newTransaction")}
          </Button>
        </div>
      </div>

      {(!accounts || accounts.length === 0) && (
        <Card className="p-6 text-sm text-muted-foreground">
          Create an account first before adding transactions.
        </Card>
      )}

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-5">
          <div>
            <Label className="text-xs">From</Label>
            <Input type="date" value={fStart} onChange={(e) => { setFStart(e.target.value); setPage(0); }} />
          </div>
          <div>
            <Label className="text-xs">To</Label>
            <Input type="date" value={fEnd} onChange={(e) => { setFEnd(e.target.value); setPage(0); }} />
          </div>
          <div>
            <Label className="text-xs">Account</Label>
            <Select value={fAccount || "__all"} onValueChange={(v) => { setFAccount(v === "__all" ? "" : v); setPage(0); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">All</SelectItem>
                {(accounts ?? []).map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Category</Label>
            <Select value={fCategory || "__all"} onValueChange={(v) => { setFCategory(v === "__all" ? "" : v); setPage(0); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">All</SelectItem>
                {(cats ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Type</Label>
            <Select value={fType || "__all"} onValueChange={(v) => { setFType(v === "__all" ? "" : (v as TransactionType)); setPage(0); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">All</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {txnsLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : !txns || txns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No transactions on this page.
                </TableCell>
              </TableRow>
            ) : (
              txns.map((t) => {
                const acc = accountMap[t.account_id];
                const cat = t.category_id ? catMap[t.category_id] : null;
                const sign =
                  t.transaction_type === "income"
                    ? "+"
                    : t.transaction_type === "expense"
                      ? "−"
                      : "";
                const cls =
                  t.transaction_type === "income"
                    ? "text-[color:var(--income)]"
                    : t.transaction_type === "expense"
                      ? "text-[color:var(--expense)]"
                      : "";
                return (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(t.transaction_date)}
                    </TableCell>
                    <TableCell>{t.description || "—"}</TableCell>
                    <TableCell>{acc?.name ?? "—"}</TableCell>
                    <TableCell>{cat?.name ?? "—"}</TableCell>
                    <TableCell className={`text-right font-mono tabular-nums ${cls}`}>
                      {sign}
                      {formatMoney(t.amount, acc?.currency ?? "UAH")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditing(t);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Delete this transaction?")) del.mutate(t.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="flex justify-between">
        <Button variant="outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page + 1}</span>
        <Button
          variant="outline"
          disabled={!txns || txns.length < limit}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>

      <TransactionDialog open={open} onOpenChange={setOpen} editing={editing} />
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}

function TransactionDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Transaction | null;
}) {
  const { data: accounts } = useAccounts();
  const { data: cats } = useCategories();
  const qc = useQueryClient();

  const [type, setType] = useState<TransactionType>(editing?.transaction_type ?? "expense");
  const [accountId, setAccountId] = useState(editing?.account_id ?? "");
  const [destId, setDestId] = useState(editing?.destination_account_id ?? "");
  const [categoryId, setCategoryId] = useState<string>(editing?.category_id ?? "");
  const [amount, setAmount] = useState(String(editing?.amount ?? ""));
  const [description, setDescription] = useState(editing?.description ?? "");
  const [predicting, setPredicting] = useState(false);

  const reset = () => {
    setType(editing?.transaction_type ?? "expense");
    setAccountId(editing?.account_id ?? accounts?.[0]?.id ?? "");
    setDestId(editing?.destination_account_id ?? "");
    setCategoryId(editing?.category_id ?? "");
    setAmount(String(editing?.amount ?? ""));
    setDescription(editing?.description ?? "");
  };

  const save = useMutation({
    mutationFn: () => {
      if (editing) {
        return api(`/api/transactions/${editing.id}`, {
          method: "PUT",
          body: {
            amount: parseFloat(amount),
            description,
            category_id: categoryId || null,
          },
        });
      }
      return api("/api/transactions/", {
        method: "POST",
        body: {
          account_id: accountId,
          destination_account_id: type === "transfer" ? destId : null,
          category_id: type === "transfer" ? null : categoryId || null,
          amount: parseFloat(amount),
          description,
          transaction_type: type,
          transaction_date: new Date().toISOString(),
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      qc.invalidateQueries({ queryKey: ["budgets"] });
      toast.success(editing ? "Updated" : "Created");
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const predict = async () => {
    if (!description) return;
    setPredicting(true);
    try {
      const res = await api<PredictCategoryResponse>("/api/ml/categorize", {
        method: "POST",
        body: { description },
      });
      if (res.predicted_category_id) {
        setCategoryId(res.predicted_category_id);
        if (res.is_fallback) {
          toast.warning(res.message);
        } else {
          toast.success(
            res.predicted_label
              ? `Suggested: ${res.predicted_label}`
              : "Category suggested",
          );
        }
      } else {
        toast.info(res.message || "No suggestion available");
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setPredicting(false);
    }
  };

  const filteredCats = (cats ?? []).filter((c) => c.type === type);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (v) reset();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit transaction" : "New transaction"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!editing && (
            <div>
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {!editing && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>{type === "transfer" ? "From" : "Account"}</Label>
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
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
              {type === "transfer" ? (
                <div>
                  <Label>To</Label>
                  <Select value={destId} onValueChange={setDestId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {(accounts ?? [])
                        .filter((a) => a.id !== accountId)
                        .map((a) => (
                          <SelectItem key={a.id} value={a.id}>
                            {a.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div>
                  <Label>Category</Label>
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
              )}
            </div>
          )}
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div>
            <Label>Description</Label>
            <div className="flex gap-2">
              <Textarea
                value={description ?? ""}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>
            {type !== "transfer" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 gap-2"
                onClick={predict}
                disabled={!description || predicting}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {predicting ? "Predicting…" : "Suggest category"}
              </Button>
            )}
          </div>
          {editing && (
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  {(cats ?? [])
                    .filter((c) => c.type === editing.transaction_type)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={
              !amount ||
              save.isPending ||
              (!editing && !accountId) ||
              (!editing && type === "transfer" && !destId) ||
              (!editing && type !== "transfer" && !categoryId)
            }
          >
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ImportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const qc = useQueryClient();
  const { data: accounts } = useAccounts();
  const [file, setFile] = useState<File | null>(null);
  const [defaultAccountId, setDefaultAccountId] = useState("");
  const [result, setResult] = useState<TransactionImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!file || !defaultAccountId) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("default_account_id", defaultAccountId);
      const res = await api<TransactionImportResult>("/api/transactions/import", {
        method: "POST",
        multipart: fd,
      });
      setResult(res);
      qc.invalidateQueries({ queryKey: ["transactions"] });
      qc.invalidateQueries({ queryKey: ["accounts"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
      toast.success(`Imported ${res.created} transaction(s)`);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (v) {
          setFile(null);
          setDefaultAccountId(accounts?.[0]?.id ?? "");
          setResult(null);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import transactions (CSV)</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Default account</Label>
            <Select value={defaultAccountId} onValueChange={setDefaultAccountId}>
              <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
              <SelectContent>
                {(accounts ?? []).map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1 text-xs text-muted-foreground">
              Used for rows that don't specify an account.
            </p>
          </div>
          <div>
            <Label>CSV file</Label>
            <Input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          {result && (
            <div className="rounded-md border border-border p-3 text-sm">
              <div>
                Created: <span className="font-mono">{result.created}</span>
              </div>
              <div>
                Skipped: <span className="font-mono">{result.skipped}</span>
              </div>
              {result.errors.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-muted-foreground">
                    {result.errors.length} error(s)
                  </summary>
                  <ul className="mt-1 max-h-40 overflow-auto text-xs text-muted-foreground">
                    {result.errors.map((er, i) => (
                      <li key={i}>{er}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={submit} disabled={!file || !defaultAccountId || busy}>
            {busy ? "Uploading…" : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
