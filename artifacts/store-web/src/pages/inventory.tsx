import { useState } from "react";
import { useListInventoryTransactions, useCreateInventoryTransaction, useListProducts, useListSuppliers, getListInventoryTransactionsQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";

const formSchema = z.object({
  productId: z.coerce.number().min(1, "المنتج مطلوب"),
  type: z.enum(["in", "out", "adjustment"], { required_error: "نوع الحركة مطلوب" }),
  quantity: z.coerce.number().min(1, "الكمية يجب أن تكون 1 أو أكثر"),
  notes: z.string().optional(),
  supplierId: z.coerce.number().optional().or(z.literal(0)),
});

export default function Inventory() {
  const [filterType, setFilterType] = useState<"in" | "out" | "adjustment" | "all">("all");
  const { data: transactions, isLoading } = useListInventoryTransactions({ 
    type: filterType === "all" ? undefined : filterType 
  });
  const { data: products } = useListProducts();
  const { data: suppliers } = useListSuppliers();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createTransaction = useCreateInventoryTransaction();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { type: "in", quantity: 1, notes: "", productId: 0, supplierId: 0 },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createTransaction.mutate({ 
      data: {
        ...values,
        supplierId: values.supplierId ? values.supplierId : undefined
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInventoryTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setIsCreateOpen(false);
        form.reset();
        toast({ title: "تم تسجيل الحركة بنجاح" });
      }
    });
  };

  const typeMap = {
    in: { label: "إدخال (وارد)", variant: "default" as const },
    out: { label: "إخراج (منصرف)", variant: "secondary" as const },
    adjustment: { label: "تسوية", variant: "outline" as const }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">حركة المخزون</h1>
        <div className="flex gap-2 w-full sm:w-auto">
          <Select value={filterType} onValueChange={(val: any) => setFilterType(val)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="تصفية حسب النوع" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="in">إدخال (وارد)</SelectItem>
              <SelectItem value="out">إخراج (منصرف)</SelectItem>
              <SelectItem value="adjustment">تسوية</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={isCreateOpen} onOpenChange={(open) => { setIsCreateOpen(open); if(!open) form.reset(); }}>
            <DialogTrigger asChild>
              <Button data-testid="btn-add-transaction"><Plus className="mr-2 h-4 w-4" /> حركة جديدة</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>تسجيل حركة مخزون</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="productId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>المنتج</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر المنتج" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {products?.map(p => (
                            <SelectItem key={p.id} value={p.id.toString()}>{p.name} (المخزون: {p.quantity})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="type" render={({ field }) => (
                      <FormItem>
                        <FormLabel>نوع الحركة</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="in">إدخال (وارد)</SelectItem>
                            <SelectItem value="out">إخراج (منصرف)</SelectItem>
                            <SelectItem value="adjustment">تسوية</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="quantity" render={({ field }) => (
                      <FormItem>
                        <FormLabel>الكمية</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  {form.watch("type") === "in" && (
                    <FormField control={form.control} name="supplierId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>المورد (اختياري)</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value?.toString() || "0"}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="اختر المورد" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="0">بدون مورد</SelectItem>
                            {suppliers?.map(s => (
                              <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createTransaction.isPending}>
                    حفظ الحركة
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المنتج</TableHead>
                <TableHead>نوع الحركة</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>المورد</TableHead>
                <TableHead>التاريخ</TableHead>
                <TableHead>ملاحظات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center">جاري التحميل...</TableCell></TableRow>
              ) : transactions?.map(tx => (
                <TableRow key={tx.id}>
                  <TableCell className="font-medium">{tx.productName}</TableCell>
                  <TableCell>
                    <Badge variant={typeMap[tx.type].variant}>
                      {typeMap[tx.type].label}
                    </Badge>
                  </TableCell>
                  <TableCell dir="ltr" className="text-right font-mono">
                    {tx.type === 'in' ? '+' : tx.type === 'out' ? '-' : ''}{tx.quantity}
                  </TableCell>
                  <TableCell>{tx.supplierName || "-"}</TableCell>
                  <TableCell>{format(new Date(tx.createdAt), "PPp", { locale: arSA })}</TableCell>
                  <TableCell>{tx.notes || "-"}</TableCell>
                </TableRow>
              ))}
              {!isLoading && !transactions?.length && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">لا توجد حركات مخزون</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}