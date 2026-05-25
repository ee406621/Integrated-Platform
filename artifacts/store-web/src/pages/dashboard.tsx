import {
  useGetDashboardStats,
  useGetLowStockProducts,
  useGetRecentInvoices,
  useGetSalesByCategory,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Users, Truck, DollarSign, FileText, AlertTriangle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: lowStock, isLoading: lowStockLoading } = useGetLowStockProducts();
  const { data: recentInvoices, isLoading: recentInvoicesLoading } = useGetRecentInvoices();
  const { data: salesByCategory, isLoading: salesByCategoryLoading } = useGetSalesByCategory();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">لوحة التحكم</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="إجمالي المبيعات" value={stats?.totalRevenue} icon={DollarSign} prefix="SAR " loading={statsLoading} />
        <StatCard title="إجمالي المشتريات" value={stats?.monthlyPurchases} icon={DollarSign} prefix="SAR " loading={statsLoading} />
        <StatCard title="الفواتير" value={stats?.totalInvoices} icon={FileText} loading={statsLoading} />
        <StatCard title="منتجات قليلة المخزون" value={stats?.lowStockCount} icon={AlertTriangle} variant="destructive" loading={statsLoading} />
        <StatCard title="إجمالي المنتجات" value={stats?.totalProducts} icon={Package} loading={statsLoading} />
        <StatCard title="العملاء" value={stats?.totalCustomers} icon={Users} loading={statsLoading} />
        <StatCard title="الموردون" value={stats?.totalSuppliers ?? 0} icon={Truck} loading={statsLoading} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>المبيعات حسب الفئة</CardTitle>
          </CardHeader>
          <CardContent>
            {salesByCategoryLoading ? <Skeleton className="h-[200px] w-full" /> : (
              <div className="h-[250px] w-full mt-4" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesByCategory || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="categoryName" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `SAR ${value}`} />
                    <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="totalAmount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>نواقص المخزون</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockLoading ? <Skeleton className="h-[200px] w-full" /> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>المنتج</TableHead>
                    <TableHead>المخزون الحالي</TableHead>
                    <TableHead>الحد الأدنى</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStock?.map(product => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell className="text-destructive font-bold">{product.quantity}</TableCell>
                      <TableCell>{product.minQuantity}</TableCell>
                    </TableRow>
                  ))}
                  {!lowStock?.length && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">لا يوجد نواقص في المخزون</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>أحدث الفواتير</CardTitle>
          </CardHeader>
          <CardContent>
            {recentInvoicesLoading ? <Skeleton className="h-[200px] w-full" /> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الفاتورة</TableHead>
                    <TableHead>النوع</TableHead>
                    <TableHead>الإجمالي</TableHead>
                    <TableHead>الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentInvoices?.map(invoice => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                      <TableCell>
                        <Badge variant={invoice.type === 'sale' ? 'default' : 'secondary'}>
                          {invoice.type === 'sale' ? 'مبيعات' : 'مشتريات'}
                        </Badge>
                      </TableCell>
                      <TableCell>SAR {Number(invoice.total).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={invoice.status === 'paid' ? 'outline' : invoice.status === 'pending' ? 'secondary' : 'destructive'}>
                          {invoice.status === 'paid' ? 'مدفوعة' : invoice.status === 'pending' ? 'معلقة' : 'ملغاة'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!recentInvoices?.length && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">لا توجد فواتير حديثة</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, prefix = "", variant = "default", loading = false }: any) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${variant === 'destructive' ? 'text-destructive' : 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold">
            {prefix}{typeof value === 'number' ? (value % 1 === 0 ? value : value.toFixed(2)) : value}
          </div>
        )}
      </CardContent>
    </Card>
  );
}