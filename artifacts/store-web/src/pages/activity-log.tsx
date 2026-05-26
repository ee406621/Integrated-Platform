import { useState } from "react";
import { useAuth } from "@/contexts/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { History, RefreshCw } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface ActivityLog {
  id: number;
  userId: number | null;
  username: string;
  userName: string;
  action: string;
  entity: string;
  entityId: number | null;
  details: string | null;
  createdAt: string;
}

const ACTION_LABELS: Record<string, { label: string; color: "default" | "secondary" | "destructive" | "outline" }> = {
  LOGIN: { label: "دخول", color: "secondary" },
  LOGOUT: { label: "خروج", color: "outline" },
  CREATE: { label: "إضافة", color: "default" },
  UPDATE: { label: "تعديل", color: "secondary" },
  DELETE: { label: "حذف", color: "destructive" },
  INVENTORY_ADJUST: { label: "تعديل مخزون", color: "default" },
};

const ENTITY_LABELS: Record<string, string> = {
  auth: "المصادقة", product: "منتج", inventory: "مخزون",
  invoice: "فاتورة", user: "مستخدم",
};

export default function ActivityLogPage() {
  const { token, can } = useAuth();
  const [days, setDays] = useState("7");
  const [entity, setEntity] = useState("all");

  const params = new URLSearchParams();
  if (days !== "all") params.set("days", days);
  if (entity !== "all") params.set("entity", entity);

  const { data: logs, isLoading, refetch } = useQuery<ActivityLog[]>({
    queryKey: ["activity-logs", days, entity],
    queryFn: () =>
      fetch(`${BASE}/api/activity-logs?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json()),
    enabled: !!token && (can("viewReports")),
    refetchInterval: 30000,
  });

  if (!can("viewReports")) {
    return <div className="text-center py-20 text-muted-foreground">ليس لديك صلاحية لعرض سجل النشاطات</div>;
  }

  const stats = {
    total: logs?.length ?? 0,
    logins: logs?.filter((l) => l.action === "LOGIN").length ?? 0,
    inventory: logs?.filter((l) => l.action === "INVENTORY_ADJUST").length ?? 0,
    creates: logs?.filter((l) => l.action === "CREATE").length ?? 0,
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <History className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">سجل النشاطات</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 ml-2" />تحديث
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "إجمالي السجلات", value: stats.total, color: "text-primary" },
          { label: "عمليات دخول", value: stats.logins, color: "text-blue-600" },
          { label: "تعديلات مخزون", value: stats.inventory, color: "text-amber-600" },
          { label: "إضافات جديدة", value: stats.creates, color: "text-green-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="pt-4 pb-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-sm text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-3">
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">آخر 24 ساعة</SelectItem>
            <SelectItem value="7">آخر 7 أيام</SelectItem>
            <SelectItem value="30">آخر 30 يوماً</SelectItem>
            <SelectItem value="all">كل السجلات</SelectItem>
          </SelectContent>
        </Select>
        <Select value={entity} onValueChange={setEntity}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأنواع</SelectItem>
            <SelectItem value="auth">تسجيل الدخول</SelectItem>
            <SelectItem value="product">المنتجات</SelectItem>
            <SelectItem value="inventory">المخزون</SelectItem>
            <SelectItem value="invoice">الفواتير</SelectItem>
            <SelectItem value="user">المستخدمون</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>التاريخ والوقت</TableHead>
                <TableHead>المستخدم</TableHead>
                <TableHead>العملية</TableHead>
                <TableHead>التفاصيل</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow><TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell></TableRow>
              )}
              {!isLoading && (!logs || logs.length === 0) && (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">لا توجد سجلات</TableCell></TableRow>
              )}
              {logs?.map((log) => {
                const actionMeta = ACTION_LABELS[log.action] ?? { label: log.action, color: "outline" as const };
                return (
                  <TableRow key={log.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("ar-SA", { dateStyle: "short", timeStyle: "short" })}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{log.userName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{log.username}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant={actionMeta.color}>{actionMeta.label}</Badge>
                        {log.entity !== "auth" && (
                          <Badge variant="outline" className="text-xs">{ENTITY_LABELS[log.entity] ?? log.entity}</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate" title={log.details ?? ""}>
                      {log.details ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
