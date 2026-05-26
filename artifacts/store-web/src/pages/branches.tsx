import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Store, Warehouse, Bike, MapPin, Phone, Package, Pencil } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiFetch(url: string, token: string, opts?: RequestInit) {
  const r = await fetch(`${BASE}${url}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error((e as any).error || r.statusText); }
  return r.status === 204 ? null : r.json();
}

const TYPE_LABELS: Record<string, string> = {
  warehouse: "مخزن", sales: "فرع مبيعات", delivery: "فرع دليفري",
};
const TYPE_ICONS: Record<string, any> = {
  warehouse: Warehouse, sales: Store, delivery: Bike,
};
const TYPE_COLORS: Record<string, string> = {
  warehouse: "bg-blue-100 text-blue-800", sales: "bg-green-100 text-green-800", delivery: "bg-orange-100 text-orange-800",
};

function BranchForm({ branch, onClose }: { branch?: any; onClose: () => void }) {
  const { token } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: branch?.name ?? "",
    code: branch?.code ?? "",
    type: branch?.type ?? "sales",
    hasDelivery: branch?.hasDelivery ?? false,
    address: branch?.address ?? "",
    phone: branch?.phone ?? "",
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (branch) {
        return apiFetch(`/api/branches/${branch.id}`, token!, { method: "PATCH", body: JSON.stringify(form) });
      }
      return apiFetch("/api/branches", token!, { method: "POST", body: JSON.stringify(form) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["branches"] });
      toast({ title: branch ? "تم التحديث" : "تم إضافة الفرع" });
      onClose();
    },
    onError: (e: Error) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>اسم الفرع / المخزن</Label>
          <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="مثال: فرع المدينة الجديدة" />
        </div>
        <div className="space-y-1">
          <Label>كود مختصر</Label>
          <Input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} placeholder="مثال: BR01" disabled={!!branch} />
        </div>
      </div>
      <div className="space-y-1">
        <Label>النوع</Label>
        <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="warehouse">🏭 مخزن</SelectItem>
            <SelectItem value="sales">🏪 فرع مبيعات</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {form.type === "sales" && (
        <div className="flex items-center gap-3 p-3 rounded-lg border bg-orange-50">
          <Switch checked={form.hasDelivery} onCheckedChange={v => setForm(f => ({ ...f, hasDelivery: v }))} />
          <div>
            <p className="font-medium text-sm">تفعيل الدليفري لهذا الفرع</p>
            <p className="text-xs text-muted-foreground">سيتمكن الفرع من استقبال وتتبع طلبات الدليفري</p>
          </div>
        </div>
      )}
      <div className="space-y-1">
        <Label>العنوان</Label>
        <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="عنوان الفرع" />
      </div>
      <div className="space-y-1">
        <Label>رقم الهاتف</Label>
        <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="0501234567" />
      </div>
      <div className="flex gap-2 justify-end pt-2">
        <Button variant="outline" onClick={onClose}>إلغاء</Button>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.name || !form.code}>
          {mutation.isPending ? "جاري الحفظ..." : branch ? "تحديث" : "إضافة"}
        </Button>
      </div>
    </div>
  );
}

export default function BranchesPage() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: branches = [], isLoading } = useQuery<any[]>({
    queryKey: ["branches"],
    queryFn: () => apiFetch("/api/branches", token!),
    enabled: !!token,
  });

  const warehouses = branches.filter(b => b.type === "warehouse");
  const salesBranches = branches.filter(b => b.type === "sales" && !b.hasDelivery);
  const deliveryBranches = branches.filter(b => b.hasDelivery);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الفروع والمخازن</h1>
          <p className="text-muted-foreground text-sm mt-1">إدارة مخازن البضاعة وفروع المبيعات والدليفري</p>
        </div>
        <Dialog open={open} onOpenChange={o => { setOpen(o); if (!o) setEditing(null); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 ml-2" />إضافة فرع / مخزن</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editing ? "تعديل الفرع" : "إضافة فرع / مخزن جديد"}</DialogTitle>
            </DialogHeader>
            <BranchForm branch={editing} onClose={() => { setOpen(false); setEditing(null); }} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Warehouse className="h-4 w-4 text-blue-600" />المخازن</CardTitle>
          </CardHeader>
          <CardContent><p className="text-3xl font-bold text-blue-600">{warehouses.length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Store className="h-4 w-4 text-green-600" />فروع المبيعات</CardTitle>
          </CardHeader>
          <CardContent><p className="text-3xl font-bold text-green-600">{salesBranches.length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Bike className="h-4 w-4 text-orange-600" />فروع الدليفري</CardTitle>
          </CardHeader>
          <CardContent><p className="text-3xl font-bold text-orange-600">{deliveryBranches.length}</p></CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">جاري التحميل...</div>
      ) : branches.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Warehouse className="h-12 w-12 mx-auto mb-3 opacity-20" />
          <p>لا توجد فروع أو مخازن بعد</p>
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">الكود</TableHead>
                <TableHead className="text-right">الاسم</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الدليفري</TableHead>
                <TableHead className="text-right">العنوان</TableHead>
                <TableHead className="text-right">الهاتف</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {branches.map(b => {
                const Icon = TYPE_ICONS[b.type] ?? Store;
                return (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-sm font-bold">{b.code}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{b.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[b.type]}`}>
                        {TYPE_LABELS[b.type]}
                      </span>
                    </TableCell>
                    <TableCell>
                      {b.hasDelivery ? (
                        <Badge variant="outline" className="text-orange-600 border-orange-300 bg-orange-50">
                          <Bike className="h-3 w-3 ml-1" />دليفري
                        </Badge>
                      ) : <span className="text-muted-foreground text-sm">—</span>}
                    </TableCell>
                    <TableCell className="text-sm">
                      {b.address ? <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{b.address}</span> : "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {b.phone ? <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{b.phone}</span> : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={b.active ? "default" : "secondary"}>
                        {b.active ? "نشط" : "موقوف"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(b); setOpen(true); }}>
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
