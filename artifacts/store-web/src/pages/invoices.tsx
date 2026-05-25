import { useState } from "react";
import { useListInvoices, useDeleteInvoice, useUpdateInvoice, getListInvoicesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Eye, Trash2, Edit } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";

export default function Invoices() {
  const [filterType, setFilterType] = useState<"sale" | "purchase" | "all">("all");
  const [filterStatus, setFilterStatus] = useState<"pending" | "paid" | "cancelled" | "all">("all");
  
  const { data: invoices, isLoading } = useListInvoices({
    type: filterType === "all" ? undefined : filterType,
    status: filterStatus === "all" ? undefined : filterStatus
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const deleteInvoice = useDeleteInvoice();
  const updateInvoice = useUpdateInvoice();

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذه الفاتورة؟")) {
      deleteInvoice.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
          toast({ title: "تم الحذف بنجاح" });
        }
      });
    }
  };

  const handleUpdateStatus = (id: number, status: "pending" | "paid" | "cancelled") => {
    updateInvoice.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
        toast({ title: "تم تحديث الحالة بنجاح" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">الفواتير</h1>
        <div className="flex gap-2 flex-wrap">
          <Select value={filterType} onValueChange={(val: any) => setFilterType(val)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="النوع" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              <SelectItem value="sale">مبيعات</SelectItem>
              <SelectItem value="purchase">مشتريات</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={(val: any) => setFilterStatus(val)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="pending">معلقة</SelectItem>
              <SelectItem value="paid">مدفوعة</SelectItem>
              <SelectItem value="cancelled">ملغاة</SelectItem>
            </SelectContent>
          </Select>
          <Button asChild data-testid="btn-add-invoice">
            <Link href="/invoices/new"><Plus className="mr-2 h-4 w-4" /> فاتورة جديدة</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>رقم الفاتورة</TableHead>
                <TableHead>النوع</TableHead>
                <TableHead>العميل / المورد</TableHead>
                <TableHead>الإجمالي</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>التاريخ</TableHead>
                <TableHead className="w-[150px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center">جاري التحميل...</TableCell></TableRow>
              ) : invoices?.map(invoice => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium font-mono">{invoice.invoiceNumber}</TableCell>
                  <TableCell>
                    <Badge variant={invoice.type === 'sale' ? 'default' : 'secondary'}>
                      {invoice.type === 'sale' ? 'مبيعات' : 'مشتريات'}
                    </Badge>
                  </TableCell>
                  <TableCell>{invoice.type === 'sale' ? invoice.customerName : invoice.supplierName}</TableCell>
                  <TableCell>SAR {Number(invoice.total).toFixed(2)}</TableCell>
                  <TableCell>
                    <Select 
                      value={invoice.status} 
                      onValueChange={(val: any) => handleUpdateStatus(invoice.id, val)}
                    >
                      <SelectTrigger className={`h-8 text-xs ${
                        invoice.status === 'paid' ? 'border-green-500 text-green-700' :
                        invoice.status === 'pending' ? 'border-yellow-500 text-yellow-700' :
                        'border-red-500 text-red-700'
                      }`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">معلقة</SelectItem>
                        <SelectItem value="paid">مدفوعة</SelectItem>
                        <SelectItem value="cancelled">ملغاة</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>{format(new Date(invoice.createdAt), "P", { locale: arSA })}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button asChild variant="ghost" size="icon">
                        <Link href={`/invoices/${invoice.id}`}><Eye className="h-4 w-4" /></Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(invoice.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && !invoices?.length && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">لا توجد فواتير</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}