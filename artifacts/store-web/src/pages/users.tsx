import { useState } from "react";
import { useAuth } from "@/contexts/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit2, Trash2, ShieldCheck, UserCog } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface AppUser {
  id: number;
  username: string;
  name: string;
  role: "admin" | "manager" | "cashier";
  email: string | null;
  active: boolean;
  createdAt: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "مدير النظام",
  manager: "مدير",
  cashier: "كاشير",
};
const ROLE_COLORS: Record<string, "default" | "secondary" | "outline"> = {
  admin: "default",
  manager: "secondary",
  cashier: "outline",
};

function fetchUsers(token: string): Promise<AppUser[]> {
  return fetch(`${BASE}/api/users`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then((r) => r.json());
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
  const [role, setRole] = useState<"admin" | "manager" | "cashier">("cashier");
  const [email, setEmail] = useState("");

  const { data: users, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => fetchUsers(token!),
    enabled: !!token,
  });

  const resetForm = () => {
    setUsername(""); setPassword(""); setName(""); setRole("cashier"); setEmail("");
    setEditing(null);
  };

  const createMutation = useMutation({
    mutationFn: (data: object) =>
      fetch(`${BASE}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error);
        return r.json();
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: "تم إضافة المستخدم" }); setIsOpen(false); resetForm(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: object }) =>
      fetch(`${BASE}/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      }).then(async (r) => {
        if (!r.ok) throw new Error((await r.json()).error);
        return r.json();
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: "تم تحديث المستخدم" }); setIsOpen(false); resetForm(); },
    onError: (e: any) => toast({ title: "خطأ", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      fetch(`${BASE}/api/users/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["users"] }); toast({ title: "تم حذف المستخدم" }); },
  });

  const toggleActive = (u: AppUser) => {
    updateMutation.mutate({ id: u.id, data: { active: !u.active } });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      const data: Record<string, unknown> = { name, role };
      if (email) data["email"] = email;
      if (password) data["password"] = password;
      updateMutation.mutate({ id: editing.id, data });
    } else {
      createMutation.mutate({ username, password, name, role, email: email || undefined });
    }
  };

  const openEdit = (u: AppUser) => {
    setEditing(u);
    setName(u.name);
    setRole(u.role);
    setEmail(u.email ?? "");
    setPassword("");
    setUsername(u.username);
    setIsOpen(true);
  };

  if (me?.role !== "admin") {
    return <div className="text-center py-20 text-muted-foreground">ليس لديك صلاحية</div>;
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
            <Button><Plus className="ml-2 h-4 w-4" /> إضافة مستخدم</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editing ? "تعديل مستخدم" : "مستخدم جديد"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!editing && (
                <div className="space-y-1">
                  <Label>اسم المستخدم</Label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="مثال: ahmed99" />
                </div>
              )}
              <div className="space-y-1">
                <Label>الاسم الكامل</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="مثال: أحمد محمد" />
              </div>
              <div className="space-y-1">
                <Label>{editing ? "كلمة مرور جديدة (اتركها فارغة للإبقاء)" : "كلمة المرور"}</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} placeholder="6 أحرف على الأقل" />
              </div>
              <div className="space-y-1">
                <Label>الصلاحية</Label>
                <Select value={role} onValueChange={(v: any) => setRole(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">🛡️ مدير النظام — كل الصلاحيات</SelectItem>
                    <SelectItem value="manager">👔 مدير — بدون إدارة المستخدمين</SelectItem>
                    <SelectItem value="cashier">🧾 كاشير — فواتير ومنتجات فقط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>البريد الإلكتروني (اختياري)</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" />
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>
                {editing ? "حفظ التعديلات" : "إضافة المستخدم"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {(["admin", "manager", "cashier"] as const).map((r) => (
          <Card key={r}>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-primary opacity-70" />
              <div>
                <div className="font-bold text-lg">{users?.filter((u) => u.role === r).length ?? 0}</div>
                <div className="text-sm text-muted-foreground">{ROLE_LABELS[r]}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>اسم المستخدم</TableHead>
                <TableHead>الصلاحية</TableHead>
                <TableHead>البريد</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={6} className="text-center">جاري التحميل...</TableCell></TableRow>
              )}
              {users?.map((u) => (
                <TableRow key={u.id} className={!u.active ? "opacity-50" : ""}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="font-mono text-sm">{u.username}</TableCell>
                  <TableCell>
                    <Badge variant={ROLE_COLORS[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email ?? "—"}</TableCell>
                  <TableCell>
                    <Switch
                      checked={u.active}
                      onCheckedChange={() => toggleActive(u)}
                      disabled={u.id === me?.id}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)}><Edit2 className="h-4 w-4" /></Button>
                      {u.id !== me?.id && (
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
