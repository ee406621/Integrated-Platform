import { useState } from "react";
import { useAuth, type UserPermissions } from "@/contexts/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit2, Trash2, UserCog, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface AppUser {
  id: number;
  username: string;
  name: string;
  role: string;
  email: string | null;
  active: boolean;
  isAdmin: boolean;
  canViewDashboard: boolean;
  canViewReports: boolean;
  canViewProducts: boolean;
  canManageProducts: boolean;
  canViewInventory: boolean;
  canManageInventory: boolean;
  canCreateSales: boolean;
  canCreateReturns: boolean;
  canViewInvoices: boolean;
  canManageCustomers: boolean;
  canManageSuppliers: boolean;
  canManageUsers: boolean;
  createdAt: string;
}

type PermKey = keyof UserPermissions;

const PERM_GROUPS = [
  {
    label: "📊 التقارير والإحصائيات",
    perms: [
      { key: "viewDashboard" as PermKey, label: "عرض لوحة التحكم", dbKey: "canViewDashboard" },
      { key: "viewReports" as PermKey, label: "عرض التقارير وسجل النشاطات", dbKey: "canViewReports" },
    ],
  },
  {
    label: "📦 المنتجات والمخزون",
    perms: [
      { key: "viewProducts" as PermKey, label: "عرض المنتجات", dbKey: "canViewProducts" },
      { key: "manageProducts" as PermKey, label: "إضافة وتعديل وحذف المنتجات", dbKey: "canManageProducts" },
      { key: "viewInventory" as PermKey, label: "عرض حركات المخزون", dbKey: "canViewInventory" },
      { key: "manageInventory" as PermKey, label: "تعديل المخزون يدوياً (يُسجَّل)", dbKey: "canManageInventory" },
    ],
  },
  {
    label: "🧾 الفواتير",
    perms: [
      { key: "viewInvoices" as PermKey, label: "عرض الفواتير", dbKey: "canViewInvoices" },
      { key: "createSales" as PermKey, label: "إنشاء فواتير مبيعات", dbKey: "canCreateSales" },
      { key: "createReturns" as PermKey, label: "إنشاء فواتير مرتجعات", dbKey: "canCreateReturns" },
    ],
  },
  {
    label: "👥 العملاء والموردون",
    perms: [
      { key: "manageCustomers" as PermKey, label: "إدارة العملاء", dbKey: "canManageCustomers" },
      { key: "manageSuppliers" as PermKey, label: "إدارة الموردين", dbKey: "canManageSuppliers" },
    ],
  },
];

const PRESETS: Record<string, { label: string; emoji: string; perms: Partial<Record<PermKey, boolean>> }> = {
  monitor: {
    label: "مراقب الحركات", emoji: "👁️",
    perms: { viewDashboard: true, viewInventory: true, viewProducts: true, viewReports: true },
  },
  cashier: {
    label: "محاسب / كاشير", emoji: "💳",
    perms: { viewDashboard: true, viewInvoices: true, createSales: true, viewProducts: true, manageCustomers: true },
  },
  sales: {
    label: "مبيعات", emoji: "🛒",
    perms: { viewDashboard: true, viewInvoices: true, createSales: true, createReturns: true, viewProducts: true, manageCustomers: true },
  },
  stock: {
    label: "مسؤول المخزون", emoji: "📦",
    perms: { viewDashboard: true, viewProducts: true, manageProducts: true, viewInventory: true, manageInventory: true, manageSuppliers: true },
  },
  manager: {
    label: "مدير فرع", emoji: "👔",
    perms: { viewDashboard: true, viewReports: true, viewProducts: true, manageProducts: true, viewInventory: true, manageInventory: true, viewInvoices: true, createSales: true, createReturns: true, manageCustomers: true, manageSuppliers: true },
  },
};

const ALL_FALSE: Record<PermKey, boolean> = {
  viewDashboard: false, viewReports: false, viewProducts: false, manageProducts: false,
  viewInventory: false, manageInventory: false, createSales: false, createReturns: false,
  viewInvoices: false, manageCustomers: false, manageSuppliers: false, manageUsers: false,
};

function userToPerms(u: AppUser): Record<PermKey, boolean> {
  return {
    viewDashboard: u.canViewDashboard, viewReports: u.canViewReports,
    viewProducts: u.canViewProducts, manageProducts: u.canManageProducts,
    viewInventory: u.canViewInventory, manageInventory: u.canManageInventory,
    createSales: u.canCreateSales, createReturns: u.canCreateReturns,
    viewInvoices: u.canViewInvoices, manageCustomers: u.canManageCustomers,
    manageSuppliers: u.canManageSuppliers, manageUsers: u.canManageUsers,
  };
}

function PermissionEditor({ perms, onChange }: { perms: Record<PermKey, boolean>; onChange: (p: Record<PermKey, boolean>) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 pb-2 border-b">
        <span className="text-xs text-muted-foreground self-center">قوالب جاهزة:</span>
        {Object.entries(PRESETS).map(([key, preset]) => (
          <Button key={key} type="button" variant="outline" size="sm" className="h-7 text-xs"
            onClick={() => onChange({ ...ALL_FALSE, ...preset.perms })}>
            {preset.emoji} {preset.label}
          </Button>
        ))}
        <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground"
          onClick={() => onChange({ ...ALL_FALSE })}>
          مسح الكل
        </Button>
      </div>
      {PERM_GROUPS.map((group) => (
        <div key={group.label} className="space-y-2">
          <p className="text-sm font-semibold text-muted-foreground">{group.label}</p>
          {group.perms.map(({ key, label }) => (
            <div key={key} className="flex items-center gap-2 pr-2">
              <Checkbox
                id={key}
                checked={perms[key] ?? false}
                onCheckedChange={(v) => onChange({ ...perms, [key]: !!v })}
              />
              <label htmlFor={key} className="text-sm cursor-pointer select-none">{label}</label>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function UsersPage() {
  const { user: me, token } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [perms, setPerms] = useState<Record<PermKey, boolean>>({ ...ALL_FALSE, viewDashboard: true, viewProducts: true });

  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const { data: users, isLoading } = useQuery<AppUser[]>({
    queryKey: ["users"],
    queryFn: () => fetch(`${BASE}/api/users`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
    enabled: !!token && !!me?.isAdmin,
  });

  const resetForm = () => {
    setUsername(""); setPassword(""); setName(""); setRole(""); setEmail("");
    setPerms({ ...ALL_FALSE, viewDashboard: true, viewProducts: true });
    setEditing(null);
  };

  const saveMutation = useMutation({
    mutationFn: (payload: { id?: number; data: object }) => {
      const url = payload.id ? `${BASE}/api/users/${payload.id}` : `${BASE}/api/users`;
      const method = payload.id ? "PATCH" : "POST";
      return fetch(url, { method, headers, body: JSON.stringify(payload.data) }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error ?? "خطأ");
        return r.json();
      });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: editing ? "تم التعديل" : "تمت الإضافة" }); setIsOpen(false); resetForm(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => fetch(`${BASE}/api/users/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: "تم الحذف" }); },
  });

  const toggleActive = (u: AppUser) => {
    saveMutation.mutate({ id: u.id, data: { active: !u.active } });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      const data: Record<string, unknown> = { permissions: perms };
      if (name) data["name"] = name;
      if (role) data["role"] = role;
      if (email !== undefined) data["email"] = email;
      if (password) data["password"] = password;
      saveMutation.mutate({ id: editing.id, data });
    } else {
      saveMutation.mutate({ data: { username, password, name, role, email: email || undefined, permissions: perms } });
    }
  };

  const openEdit = (u: AppUser) => {
    setEditing(u);
    setName(u.name); setRole(u.role); setEmail(u.email ?? ""); setPassword(""); setUsername(u.username);
    setPerms(userToPerms(u));
    setIsOpen(true);
  };

  if (!me?.isAdmin) {
    return <div className="text-center py-20 text-muted-foreground">ليس لديك صلاحية لهذه الصفحة</div>;
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <UserCog className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">إدارة المستخدمين</h1>
        </div>
        <Dialog open={isOpen} onOpenChange={(o) => { setIsOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="ml-2 h-4 w-4" />مستخدم جديد</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editing ? `تعديل: ${editing.name}` : "إضافة مستخدم جديد"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Tabs defaultValue="info">
                <TabsList className="w-full">
                  <TabsTrigger value="info" className="flex-1">البيانات الأساسية</TabsTrigger>
                  <TabsTrigger value="perms" className="flex-1">الصلاحيات</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="space-y-3 pt-2">
                  {!editing && (
                    <div className="space-y-1">
                      <Label>اسم المستخدم <span className="text-destructive">*</span></Label>
                      <Input value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="مثال: ahmed99" />
                    </div>
                  )}
                  {editing && (
                    <div className="space-y-1">
                      <Label>اسم المستخدم</Label>
                      <Input value={username} disabled className="bg-muted" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label>الاسم الكامل <span className="text-destructive">*</span></Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} required={!editing} placeholder="مثال: أحمد محمد" />
                  </div>
                  <div className="space-y-1">
                    <Label>{editing ? "كلمة مرور جديدة (اتركها فارغة للإبقاء)" : "كلمة المرور *"}</Label>
                    <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} placeholder="6 أحرف على الأقل" />
                  </div>
                  <div className="space-y-1">
                    <Label>الوظيفة / المسمى الوظيفي</Label>
                    <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="مثال: محاسب، كاشير، مدير فرع..." />
                  </div>
                  <div className="space-y-1">
                    <Label>البريد الإلكتروني</Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="اختياري" />
                  </div>
                </TabsContent>

                <TabsContent value="perms" className="pt-2">
                  <PermissionEditor perms={perms} onChange={setPerms} />
                </TabsContent>
              </Tabs>

              <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
                {editing ? "حفظ التعديلات" : "إضافة المستخدم"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>اسم المستخدم</TableHead>
                <TableHead>الوظيفة</TableHead>
                <TableHead>الصلاحيات الرئيسية</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="w-[90px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={6} className="text-center">جاري التحميل...</TableCell></TableRow>
              )}
              {users?.map((u) => (
                <TableRow key={u.id} className={!u.active ? "opacity-50" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-sm shrink-0">
                        {u.name.charAt(0)}
                      </div>
                      <span className="font-medium">{u.name}</span>
                      {u.isAdmin && <ShieldCheck className="h-4 w-4 text-amber-500" title="مدير النظام" />}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">{u.username}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{u.role || "—"}</Badge>
                  </TableCell>
                  <TableCell>
                    {u.isAdmin ? (
                      <Badge variant="default">كل الصلاحيات</Badge>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {u.canCreateSales && <Badge variant="secondary" className="text-xs">مبيعات</Badge>}
                        {u.canCreateReturns && <Badge variant="secondary" className="text-xs">مرتجعات</Badge>}
                        {u.canManageProducts && <Badge variant="secondary" className="text-xs">منتجات</Badge>}
                        {u.canManageInventory && <Badge variant="secondary" className="text-xs">مخزون</Badge>}
                        {u.canViewReports && <Badge variant="secondary" className="text-xs">تقارير</Badge>}
                        {!u.canCreateSales && !u.canCreateReturns && !u.canManageProducts && !u.canManageInventory && !u.canViewReports && (
                          <span className="text-xs text-muted-foreground">عرض فقط</span>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {!u.isAdmin && (
                      <Switch checked={u.active} onCheckedChange={() => toggleActive(u)} />
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)}><Edit2 className="h-4 w-4" /></Button>
                      {u.id !== me?.id && !u.isAdmin && (
                        <Button variant="ghost" size="icon" className="text-destructive"
                          onClick={() => confirm(`حذف ${u.name}؟`) && deleteMutation.mutate(u.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
