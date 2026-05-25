import { useGetInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function InvoiceDetail() {
  const params = useParams();
  const invoiceId = parseInt(params.id || "0");
  
  const { data: invoice, isLoading } = useGetInvoice(invoiceId, {
    query: {
      enabled: !!invoiceId,
      queryKey: getGetInvoiceQueryKey(invoiceId)
    }
  });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-10 w-[200px]" /><Skeleton className="h-[400px] w-full" /></div>;
  }

  if (!invoice) {
    return <div className="text-center py-20 text-muted-foreground">الفاتورة غير موجودة</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">فاتورة #{invoice.invoiceNumber}</h1>
        <Button variant="outline" onClick={() => window.print()} className="hidden sm:flex">
          <Printer className="mr-2 h-4 w-4" /> طباعة
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>تفاصيل الفاتورة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">النوع:</span>
              <Badge variant={invoice.type === 'sale' ? 'default' : 'secondary'}>
                {invoice.type === 'sale' ? 'مبيعات' : 'مشتريات'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">الحالة:</span>
              <Badge variant={invoice.status === 'paid' ? 'outline' : invoice.status === 'pending' ? 'secondary' : 'destructive'}>
                {invoice.status === 'paid' ? 'مدفوعة' : invoice.status === 'pending' ? 'معلقة' : 'ملغاة'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">التاريخ:</span>
              <span className="font-medium">{format(new Date(invoice.createdAt), "PPP p", { locale: arSA })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{invoice.type === 'sale' ? 'العميل' : 'المورد'}:</span>
              <span className="font-bold">{invoice.type === 'sale' ? invoice.customerName : invoice.supplierName}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>الملخص</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">المجموع الفرعي:</span>
              <span>SAR {Number(invoice.subtotal ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">الخصم:</span>
              <span className="text-destructive">- SAR {Number(invoice.discount ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-b pb-4">
              <span className="text-muted-foreground">الضريبة:</span>
              <span>+ SAR {Number(invoice.tax ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold">
              <span>الإجمالي:</span>
              <span className="text-primary">SAR {Number(invoice.total).toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>الأصناف</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>رقم المنتج</TableHead>
                <TableHead>المنتج</TableHead>
                <TableHead className="text-center">الكمية</TableHead>
                <TableHead className="text-center">السعر</TableHead>
                <TableHead className="text-left">الإجمالي</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item, index) => (
                <TableRow key={index}>
                  <TableCell className="font-mono text-xs">{item.productId}</TableCell>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell className="text-center">{item.quantity}</TableCell>
                  <TableCell className="text-center">SAR {Number(item.unitPrice).toFixed(2)}</TableCell>
                  <TableCell className="text-left font-medium">SAR {Number(item.total).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {invoice.notes && (
        <Card>
          <CardHeader>
            <CardTitle>ملاحظات</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{invoice.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}