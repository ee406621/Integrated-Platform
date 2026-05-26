import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, ArrowLeftRight, CheckCircle, XCircle, Truck, Package } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch(url: string, token: string, opts?: RequestInit) {
  const r = await fetch(`${BASE}${url}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error((e as any).error || r.statusText); }
  return r.status === 204 ? null : r.json();
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: "⏳ انتظار الموافقة", color: "bg-yellow-100 text-yellow-800" },
  approved: { label: "✅ تمت الموافقة", color: "bg-blue-100 text-blue-800" },
  completed: { label: "✔ مكتمل", color: "bg-green-100 text-green-800" },
  rejected: { label: "❌ مرفوض", color: "bg-red-100 text-red-800" },
};

function NewTransferForm({ onClose }: { onClose: () => void }) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: branches = [] } = useQuery<any[]>({
    queryKey: ["branches"],
    queryFn: () => apiFetch("/api/branches", token!),
    enabled: !!token,
  });
  const { data: products = [] } = useQuery<any[]>({
    queryKey: ["products"],
    queryFn: () => apiFetch("/api/products", token!),
    enabled: !!token,
  });

  const [fromBranchId, setFromBranchId] = useState<string>("");
  const [toBranchId, setToBranchId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<Array<{ productId: string; requestedQty: number }>>([
    { productId: "", requestedQty: 1 },
  ]);

  const mutation = useMutation({
    mutationFn: () => apiFetch("/api/stock-transfers", token!, {
      method: "POST",
      body: JSON.stringify({
        fromBranchId: fromBranchId ? Number(fromBranchId) : null,
        toBranchId: Number(toBranchId),
        notes,
        items: items.filter(i => i.productId).map(i => ({ productId: Number(i.productId), requestedQty: i.requestedQty })),
      }),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["stock-transfers"] });
      toast({ title: "تم إرسال طلب النقل" });
      onClose();
    },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4" dir="rtl">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>من (المصدر)</Label>
          <Select value={fromBranchId} onValueChange={setFromBranchId}>
            <SelectTrigger><SelectValue placeholder="المخزن الرئيسي (افتراضي)" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">المخزن الرئيسي</SelectItem>
              {branches.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.name} ({b.code})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>إلى (الوجهة) *</Label>
          <Select value={toBranchId} onValueChange={setToBranchId}>
            <SelectTrigger><SelectValue placeholder="اختر الفرع المستلم" /></SelectTrigger>
            <SelectContent>
              {branches.map(b => <SelectItem key={b.id} value={String(b.id)}>{b.name} ({b.code})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>المنتجات المطلوبة *</Label>
          <Button size="sm" variant="outline" onClick={() => setItems(p => [...p, { productId: "", requestedQty: 1 }])}>
            <Plus className="h-3 w-3 ml-1" />إضافة
          </Button>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {items.map((item, i) => (
            <div key={i} className="flex gap-2 items-center">
              <Select value={item.productId} onValueChange={v => setItems(p => p.map((x, j) => j === i ? { ...x, productId: v } : x))}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="اختر منتج" /></SelectTrigger>
                <SelectContent>
                  {products.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input
                type="number" min={1} value={item.requestedQty} className="w-24"
                onChange={e => setItems(p => p.map((x, j) => j === i ? { ...x, requestedQty: Number(e.target.value) } : x))}
              />
              {items.length > 1 && (
                <Button size="sm" variant="ghost" className="text-destructive px-2" onClick={() => setItems(p => p.filter((_, j) => j !== i))}>×</Button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <Label>ملاحظات</Label>
        <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="سبب الطلب أو ملاحظات إضافية..." rows={2} />
      </div>

      <div className="flex gap-2 justify-end pt-2">
        <Button variant="outline" onClick={onClose}>إلغاء</Button>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !toBranchId || items.every(i => !i.productId)}>
          {mutation.isPending ? "جاري الإرسال..." : "إرسال طلب النقل"}
        </Button>
      </div>
    </div>
  );
}

function TransferRow({ transfer, token, onRefresh }: { transfer: any; token: string; onRefresh: () => void }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);

  const approve = useMutation({
    mutationFn: () => apiFetch(`/api/stock-transfers/${transfer.id}/approve`, token, { method: "PATCH", body: JSON.stringify({}) }),
    onSuccess: () => { toast({ title: "تمت الموافقة" }); onRefresh(); },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });
  const complete = useMutation({
    mutationFn: () => apiFetch(`/api/stock-transfers/${transfer.id}/complete`, token, { method: "PATCH", body: JSON.stringify({}) }),
    onSuccess: () => { toast({ title: "اكتمل النقل وتم تحديث المخزون" }); onRefresh(); },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });
  const reject = useMutation({
    mutationFn: () => apiFetch(`/api/stock-transfers/${transfer.id}/reject`, token, { method: "PATCH", body: JSON.stringify({}) }),
    onSuccess: () => { toast({ title: "تم الرفض" }); onRefresh(); },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const cfg = STATUS_CONFIG[transfer.status] ?? STATUS_CONFIG["pending"];
  const canApprove = user?.isAdmin || user?.permissions?.manageInventory;

  return (
    <>
      <TableRow className="cursor-pointer hover:bg-muted/30" onClick={() => setExpanded(e => !e)}>
        <TableCell className="font-mono text-sm font-bold">{transfer.transferNumber}</TableCell>
        <TableCell className="text-sm">{transfer.fromBranchName ?? "المخزن الرئيسي"}</TableCell>
        <TableCell className="text-sm">{transfer.toBranchName ?? "—"}</TableCell>
        <TableCell>{transfer.items?.length ?? 0} منتج</TableCell>
        <TableCell>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
        </TableCell>
        <TableCell className="text-sm text-muted-foreground">{transfer.requestedByName}</TableCell>
        <TableCell className="text-sm">{new Date(transfer.createdAt).toLocaleDateString("ar-SA")}</TableCell>
        <TableCell>
          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
            {transfer.status === "pending" && canApprove && (
              <>
                <Button size="sm" variant="outline" className="text-green-600 border-green-300 h-7"
                  onClick={() => approve.mutate()} disabled={approve.isPending}>
                  <CheckCircle className="h-3 w-3 ml-1" />موافقة
                </Button>
                <Button size="sm" variant="outline" className="text-red-600 border-red-300 h-7"
                  onClick={() => reject.mutate()} disabled={reject.isPending}>
                  <XCircle className="h-3 w-3" />
                </Button>
              </>
            )}
            {transfer.status === "approved" && (
              <Button size="sm" className="h-7 bg-blue-600 hover:bg-blue-700"
                onClick={() => complete.mutate()} disabled={complete.isPending}>
                <Truck className="h-3 w-3 ml-1" />اكتمل النقل
              </Button>
            )}
          </div>
        </TableCell>
      </TableRow>
      {expanded && transfer.items?.length > 0 && (
        <TableRow>
          <TableCell colSpan={8} className="bg-muted/20 p-0">
            <div className="p-4">
              <p className="text-xs font-semibold mb-2 text-muted-foreground">تفاصيل المنتجات</p>
              <div className="grid gap-1">
                {transfer.items.map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between text-sm bg-white rounded p-2 border">
                    <span className="font-medium">{item.productName}</span>
                    <div className="flex gap-4 text-muted-foreground">
                      <span>مطلوب: <strong className="text-foreground">{item.requestedQty}</strong></span>
                      {item.approvedQty != null && <span>موافق عليه: <strong className="text-green-600">{item.approvedQty}</strong></span>}
                    </div>
                  </div>
                ))}
              </div>
              {transfer.notes && <p className="text-xs text-muted-foreground mt-2">ملاحظة: {transfer.notes}</p>}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function StockTransfersPage() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data: transfers = [], isLoading } = useQuery<any[]>({
    queryKey: ["stock-transfers"],
    queryFn: () => apiFetch("/api/stock-transfers", token!),
    enabled: !!token,
  });

  const pending = transfers.filter(t => t.status === "pending").length;
  const approved = transfers.filter(t => t.status === "approved").length;
  const completed = transfers.filter(t => t.status === "completed").length;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">أذونات نقل البضاعة</h1>
          <p className="text-muted-foreground text-sm mt-1">إدارة طلبات نقل البضاعة بين المخازن والفروع</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 ml-2" />طلب نقل جديد</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>طلب نقل بضاعة</DialogTitle></DialogHeader>
            <NewTransferForm onClose={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-yellow-700">في الانتظار</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-yellow-600">{pending}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-blue-700">تمت الموافقة</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-blue-600">{approved}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-green-700">مكتملة</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-green-600">{completed}</p></CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">جاري التحميل...</div>
      ) : transfers.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ArrowLeftRight className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p>لا توجد طلبات نقل بعد</p>
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">رقم الطلب</TableHead>
                <TableHead className="text-right">من</TableHead>
                <TableHead className="text-right">إلى</TableHead>
                <TableHead className="text-right">المنتجات</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">طلب بواسطة</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.map(t => (
                <TransferRow key={t.id} transfer={t} token={token!} onRefresh={() => qc.invalidateQueries({ queryKey: ["stock-transfers"] })} />
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
