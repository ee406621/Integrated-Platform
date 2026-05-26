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
import { Plus, Bike, Phone, MapPin, ChevronRight, Clock, Package, CheckCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch(url: string, token: string, opts?: RequestInit) {
  const r = await fetch(`${BASE}${url}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error((e as any).error || r.statusText); }
  return r.status === 204 ? null : r.json();
}

const STATUS_PIPELINE = [
  { key: "received", label: "استلام", icon: Clock, color: "bg-gray-100 text-gray-700" },
  { key: "preparing", label: "تجهيز", icon: Package, color: "bg-blue-100 text-blue-700" },
  { key: "reviewing", label: "مراجعة", icon: CheckCircle, color: "bg-yellow-100 text-yellow-700" },
  { key: "dispatched", label: "في الطريق", icon: Bike, color: "bg-orange-100 text-orange-700" },
  { key: "delivered", label: "تم التسليم", icon: CheckCircle, color: "bg-green-100 text-green-700" },
];

const NEXT_STATUS: Record<string, string> = {
  received: "preparing", preparing: "reviewing", reviewing: "dispatched", dispatched: "delivered",
};
const NEXT_LABEL: Record<string, string> = {
  received: "بدء التجهيز", preparing: "إرسال للمراجعة", reviewing: "إرسال مع الدليفري", dispatched: "تأكيد التسليم",
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_PIPELINE.find(x => x.key === status) ?? STATUS_PIPELINE[0];
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.color}`}>{s.label}</span>;
}

function NewOrderForm({ onClose }: { onClose: () => void }) {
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

  const deliveryBranches = (branches as any[]).filter(b => b.hasDelivery || b.type === "sales");

  const [form, setForm] = useState({
    branchId: "", customerName: "", customerPhone: "", deliveryAddress: "", notes: "",
  });
  const [items, setItems] = useState<Array<{ productId: string; productName: string; quantity: number; unitPrice: number }>>([
    { productId: "", productName: "", quantity: 1, unitPrice: 0 },
  ]);

  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  const mutation = useMutation({
    mutationFn: () => apiFetch("/api/delivery-orders", token!, {
      method: "POST",
      body: JSON.stringify({
        branchId: Number(form.branchId),
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        deliveryAddress: form.deliveryAddress,
        notes: form.notes,
        items: items.filter(i => i.productName).map(i => ({
          productId: i.productId ? Number(i.productId) : undefined,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      }),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["delivery-orders"] });
      toast({ title: "تم استلام الطلب" });
      onClose();
    },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const handleProductChange = (idx: number, productId: string) => {
    const prod = (products as any[]).find(p => String(p.id) === productId);
    setItems(p => p.map((x, i) => i === idx ? {
      ...x, productId,
      productName: prod?.name ?? x.productName,
      unitPrice: prod ? Number(prod.salePrice ?? prod.price ?? 0) : x.unitPrice,
    } : x));
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div className="space-y-1">
        <Label>الفرع *</Label>
        <Select value={form.branchId} onValueChange={v => setForm(f => ({ ...f, branchId: v }))}>
          <SelectTrigger><SelectValue placeholder="اختر الفرع المستلم للطلب" /></SelectTrigger>
          <SelectContent>
            {deliveryBranches.map((b: any) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>اسم العميل *</Label>
          <Input value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} />
        </div>
        <div className="space-y-1">
          <Label>رقم الهاتف</Label>
          <Input value={form.customerPhone} onChange={e => setForm(f => ({ ...f, customerPhone: e.target.value }))} />
        </div>
      </div>
      <div className="space-y-1">
        <Label>عنوان التوصيل *</Label>
        <Input value={form.deliveryAddress} onChange={e => setForm(f => ({ ...f, deliveryAddress: e.target.value }))} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>المنتجات *</Label>
          <Button size="sm" variant="outline" onClick={() => setItems(p => [...p, { productId: "", productName: "", quantity: 1, unitPrice: 0 }])}>
            <Plus className="h-3 w-3 ml-1" />إضافة
          </Button>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {items.map((item, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-5">
                <Select value={item.productId} onValueChange={v => handleProductChange(i, v)}>
                  <SelectTrigger className="h-8"><SelectValue placeholder="منتج" /></SelectTrigger>
                  <SelectContent>
                    {(products as any[]).map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-3">
                <Input value={item.productName} onChange={e => setItems(p => p.map((x, j) => j === i ? { ...x, productName: e.target.value } : x))}
                  placeholder="أو اكتب اسم" className="h-8 text-sm" />
              </div>
              <Input type="number" min={1} value={item.quantity} className="col-span-2 h-8"
                onChange={e => setItems(p => p.map((x, j) => j === i ? { ...x, quantity: Number(e.target.value) } : x))} />
              <Input type="number" min={0} value={item.unitPrice} className="col-span-2 h-8"
                onChange={e => setItems(p => p.map((x, j) => j === i ? { ...x, unitPrice: Number(e.target.value) } : x))}
                placeholder="سعر" />
            </div>
          ))}
        </div>
        <div className="text-left text-sm font-bold mt-2">الإجمالي: {total.toFixed(2)} ر.س</div>
      </div>

      <div className="space-y-1">
        <Label>ملاحظات</Label>
        <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
      </div>

      <div className="flex gap-2 justify-end pt-2">
        <Button variant="outline" onClick={onClose}>إلغاء</Button>
        <Button onClick={() => mutation.mutate()}
          disabled={mutation.isPending || !form.branchId || !form.customerName || !form.deliveryAddress || items.every(i => !i.productName)}>
          {mutation.isPending ? "جاري الحفظ..." : "تسجيل الطلب"}
        </Button>
      </div>
    </div>
  );
}

function UpdateStatusDialog({ order, token, onRefresh }: { order: any; token: string; onRefresh: () => void }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [deliveryName, setDeliveryName] = useState("");
  const [deliveryPhone, setDeliveryPhone] = useState("");
  const nextStatus = NEXT_STATUS[order.status];
  if (!nextStatus) return null;

  const mutation = useMutation({
    mutationFn: () => apiFetch(`/api/delivery-orders/${order.id}/status`, token, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus, deliveryPersonName: deliveryName || undefined, deliveryPersonPhone: deliveryPhone || undefined }),
    }),
    onSuccess: () => { toast({ title: "تم تحديث الحالة" }); onRefresh(); setOpen(false); },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-7">{NEXT_LABEL[order.status]}</Button>
      </DialogTrigger>
      <DialogContent dir="rtl">
        <DialogHeader><DialogTitle>{NEXT_LABEL[order.status]}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <p className="text-sm">طلب رقم: <strong>{order.orderNumber}</strong> | عميل: <strong>{order.customerName}</strong></p>
          {nextStatus === "dispatched" && (
            <>
              <div className="space-y-1">
                <Label>اسم موظف الدليفري *</Label>
                <Input value={deliveryName} onChange={e => setDeliveryName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>هاتف الدليفري</Label>
                <Input value={deliveryPhone} onChange={e => setDeliveryPhone(e.target.value)} />
              </div>
            </>
          )}
          <Button className="w-full" onClick={() => mutation.mutate()}
            disabled={mutation.isPending || (nextStatus === "dispatched" && !deliveryName)}>
            {mutation.isPending ? "جاري التحديث..." : "تأكيد"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function DeliveryOrdersPage() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expanded, setExpanded] = useState<number | null>(null);
  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<any[]>({
    queryKey: ["delivery-orders"],
    queryFn: () => apiFetch("/api/delivery-orders", token!),
    enabled: !!token,
  });

  const filtered = filterStatus === "all" ? orders : orders.filter(o => o.status === filterStatus);

  const counts = STATUS_PIPELINE.reduce((acc, s) => {
    acc[s.key] = orders.filter(o => o.status === s.key).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">طلبات الدليفري</h1>
          <p className="text-muted-foreground text-sm mt-1">تتبع الطلبات من الاستلام حتى التسليم</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 ml-2" />طلب جديد</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>استلام طلب دليفري جديد</DialogTitle></DialogHeader>
            <NewOrderForm onClose={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1">
        <button onClick={() => setFilterStatus("all")}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${filterStatus === "all" ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}>
          الكل ({orders.length})
        </button>
        {STATUS_PIPELINE.map(s => (
          <button key={s.key} onClick={() => setFilterStatus(s.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${filterStatus === s.key ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"}`}>
            {s.label} ({counts[s.key] ?? 0})
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">جاري التحميل...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Bike className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p>لا توجد طلبات دليفري</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => (
            <Card key={order.id} className={`transition-shadow ${expanded === order.id ? "shadow-md" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <button onClick={() => setExpanded(e => e === order.id ? null : order.id)}
                      className="text-muted-foreground hover:text-foreground transition-colors">
                      <ChevronRight className={`h-4 w-4 transition-transform ${expanded === order.id ? "rotate-90" : ""}`} />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-bold">{order.orderNumber}</span>
                        <StatusBadge status={order.status} />
                        {order.branchName && <Badge variant="outline" className="text-xs">{order.branchName}</Badge>}
                      </div>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 flex-wrap">
                        <span className="font-medium text-foreground">{order.customerName}</span>
                        {order.customerPhone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{order.customerPhone}</span>}
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{order.deliveryAddress}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="font-bold">{Number(order.total).toFixed(2)} ر.س</p>
                      <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("ar-SA")}</p>
                    </div>
                    <UpdateStatusDialog order={order} token={token!}
                      onRefresh={() => qc.invalidateQueries({ queryKey: ["delivery-orders"] })} />
                  </div>
                </div>

                {expanded === order.id && (
                  <div className="mt-4 border-t pt-4 space-y-3">
                    <div className="flex gap-2 flex-wrap">
                      {STATUS_PIPELINE.map((s, idx) => {
                        const current = STATUS_PIPELINE.findIndex(x => x.key === order.status);
                        const done = idx <= current;
                        return (
                          <div key={s.key} className="flex items-center gap-1">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                              {idx + 1}
                            </div>
                            <span className={`text-xs ${done ? "font-medium" : "text-muted-foreground"}`}>{s.label}</span>
                            {idx < STATUS_PIPELINE.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                          </div>
                        );
                      })}
                    </div>
                    {order.deliveryPersonName && (
                      <div className="text-sm bg-orange-50 p-2 rounded-lg border border-orange-200">
                        <span className="font-medium">موظف الدليفري: </span>{order.deliveryPersonName}
                        {order.deliveryPersonPhone && <span className="mr-3 text-muted-foreground">{order.deliveryPersonPhone}</span>}
                      </div>
                    )}
                    {order.notes && <p className="text-sm text-muted-foreground">ملاحظة: {order.notes}</p>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
