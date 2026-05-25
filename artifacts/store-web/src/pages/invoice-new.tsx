import { useState } from "react";
import { useCreateInvoice, useListProducts, useListCustomers, useListSuppliers } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

const itemSchema = z.object({
  productId: z.coerce.number().min(1, "اختر منتج"),
  quantity: z.coerce.number().min(1, "الكمية مطلوبة"),
  unitPrice: z.coerce.number().min(0, "السعر مطلوب"),
});

const formSchema = z.object({
  type: z.enum(["sale", "purchase"]),
  customerId: z.coerce.number().optional(),
  supplierId: z.coerce.number().optional(),
  discount: z.coerce.number().optional().default(0),
  tax: z.coerce.number().optional().default(0),
  notes: z.string().optional(),
  items: z.array(itemSchema).min(1, "أضف صنف واحد على الأقل"),
});

export default function InvoiceNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createInvoice = useCreateInvoice();

  const { data: products } = useListProducts();
  const { data: customers } = useListCustomers();
  const { data: suppliers } = useListSuppliers();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "sale",
      discount: 0,
      tax: 0,
      notes: "",
      items: [{ productId: 0, quantity: 1, unitPrice: 0 }],
    },
  });

  const invoiceType = form.watch("type");
  const items = form.watch("items");
  const discount = form.watch("discount") || 0;
  const tax = form.watch("tax") || 0;

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const subtotal = items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  const total = subtotal - discount + tax;

  const handleProductSelect = (index: number, productIdStr: string) => {
    const pId = parseInt(productIdStr);
    const product = products?.find(p => p.id === pId);
    if (product) {
      form.setValue(`items.${index}.productId`, pId);
      form.setValue(`items.${index}.unitPrice`, invoiceType === 'sale' ? product.price : product.costPrice);
    }
  };

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (values.type === 'sale' && !values.customerId) {
      toast({ title: "خطأ", description: "يجب اختيار العميل", variant: "destructive" });
      return;
    }
    if (values.type === 'purchase' && !values.supplierId) {
      toast({ title: "خطأ", description: "يجب اختيار المورد", variant: "destructive" });
      return;
    }

    createInvoice.mutate({ data: {
      ...values,
      customerId: values.type === 'sale' ? values.customerId : undefined,
      supplierId: values.type === 'purchase' ? values.supplierId : undefined,
    } }, {
      onSuccess: (data) => {
        toast({ title: "تم إنشاء الفاتورة بنجاح" });
        setLocation(`/invoices/${data.id}`);
      }
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">إنشاء فاتورة جديدة</h1>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>البيانات الأساسية</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>نوع الفاتورة</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="sale">فاتورة مبيعات</SelectItem>
                      <SelectItem value="purchase">فاتورة مشتريات</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              
              {invoiceType === 'sale' ? (
                <FormField control={form.control} name="customerId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>العميل</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر العميل" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {customers?.map(c => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
              ) : (
                <FormField control={form.control} name="supplierId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>المورد</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value?.toString() || ""}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر المورد" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers?.map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>الأصناف</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ productId: 0, quantity: 1, unitPrice: 0 })}>
                <Plus className="mr-2 h-4 w-4" /> إضافة صنف
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>المنتج</TableHead>
                    <TableHead className="w-[120px]">الكمية</TableHead>
                    <TableHead className="w-[150px]">السعر</TableHead>
                    <TableHead className="w-[150px]">الإجمالي</TableHead>
                    <TableHead className="w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((field, index) => (
                    <TableRow key={field.id}>
                      <TableCell>
                        <FormField control={form.control} name={`items.${index}.productId`} render={({ field }) => (
                          <FormItem>
                            <Select onValueChange={(val) => handleProductSelect(index, val)} value={field.value?.toString() || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="اختر منتج..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {products?.map(p => (
                                  <SelectItem key={p.id} value={p.id.toString()}>{p.name} ({p.sku})</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormItem>
                        )} />
                      </TableCell>
                      <TableCell>
                        <FormField control={form.control} name={`items.${index}.quantity`} render={({ field }) => (
                          <FormItem><FormControl><Input type="number" {...field} /></FormControl></FormItem>
                        )} />
                      </TableCell>
                      <TableCell>
                        <FormField control={form.control} name={`items.${index}.unitPrice`} render={({ field }) => (
                          <FormItem><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
                        )} />
                      </TableCell>
                      <TableCell className="align-middle">
                        SAR {(items[index].quantity * items[index].unitPrice).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Button type="button" variant="ghost" size="icon" className="text-destructive" onClick={() => remove(index)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {fields.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">لا توجد أصناف، أضف صنفاً جديداً.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row gap-8">
                <div className="flex-1 space-y-4">
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>ملاحظات إضافية</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
                <div className="w-full md:w-[300px] space-y-3">
                  <div className="flex justify-between font-medium">
                    <span>المجموع الفرعي:</span>
                    <span>SAR {subtotal.toFixed(2)}</span>
                  </div>
                  <FormField control={form.control} name="discount" render={({ field }) => (
                    <FormItem className="flex items-center justify-between space-y-0 gap-2">
                      <FormLabel className="shrink-0 w-24">الخصم:</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} className="h-8" /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="tax" render={({ field }) => (
                    <FormItem className="flex items-center justify-between space-y-0 gap-2">
                      <FormLabel className="shrink-0 w-24">الضريبة:</FormLabel>
                      <FormControl><Input type="number" step="0.01" {...field} className="h-8" /></FormControl>
                    </FormItem>
                  )} />
                  <div className="pt-4 border-t flex justify-between text-lg font-bold">
                    <span>الإجمالي:</span>
                    <span className="text-primary">SAR {total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 flex justify-end">
                <Button type="submit" size="lg" disabled={createInvoice.isPending}>
                  إنشاء الفاتورة
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}