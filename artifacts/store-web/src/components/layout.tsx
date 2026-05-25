import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Package, 
  Tags, 
  ArrowRightLeft, 
  FileText, 
  Users, 
  Truck
} from "lucide-react";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ReactNode } from "react";

const navigation = [
  { name: "لوحة التحكم", href: "/", icon: LayoutDashboard },
  { name: "المنتجات", href: "/products", icon: Package },
  { name: "الفئات", href: "/categories", icon: Tags },
  { name: "حركة المخزون", href: "/inventory", icon: ArrowRightLeft },
  { name: "الفواتير", href: "/invoices", icon: FileText },
  { name: "العملاء", href: "/customers", icon: Users },
  { name: "الموردون", href: "/suppliers", icon: Truck },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background" dir="rtl">
        <Sidebar className="border-l border-r-0">
          <SidebarHeader className="p-4 border-b">
            <h1 className="text-xl font-bold text-primary">نظام إدارة المخازن</h1>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu className="gap-2 p-2">
              {navigation.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={location === item.href}>
                    <Link href={item.href} className="flex items-center gap-3">
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 flex flex-col min-w-0">
          <header className="h-16 border-b flex items-center px-6 bg-card shrink-0">
            <SidebarTrigger className="ml-4" />
          </header>
          <div className="flex-1 overflow-auto p-6">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
