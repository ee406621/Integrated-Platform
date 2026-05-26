import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Package, Tags, ArrowRightLeft,
  FileText, Users, Truck, UserCog, LogOut,
  ChevronDown, History, Warehouse, Bike, Store,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarHeader, SidebarMenu,
  SidebarMenuItem, SidebarMenuButton, SidebarProvider,
  SidebarTrigger, SidebarFooter,
} from "@/components/ui/sidebar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ReactNode } from "react";
import { useAuth, type UserPermissions } from "@/contexts/auth";

type NavGroup = { group: string; items: NavItem[] };
type NavItem = {
  name: string; href: string; icon: any;
  perm?: keyof UserPermissions; adminOnly?: boolean;
};

const navGroups: NavGroup[] = [
  {
    group: "الرئيسية",
    items: [
      { name: "لوحة التحكم", href: "/", icon: LayoutDashboard, perm: "viewDashboard" },
    ],
  },
  {
    group: "المنتجات والمخزون",
    items: [
      { name: "المنتجات", href: "/products", icon: Package, perm: "viewProducts" },
      { name: "الفئات", href: "/categories", icon: Tags, perm: "viewProducts" },
      { name: "حركة المخزون", href: "/inventory", icon: ArrowRightLeft, perm: "viewInventory" },
    ],
  },
  {
    group: "الفروع والنقل",
    items: [
      { name: "الفروع والمخازن", href: "/branches", icon: Warehouse, perm: "viewInventory" },
      { name: "أذونات النقل", href: "/stock-transfers", icon: Store, perm: "viewInventory" },
    ],
  },
  {
    group: "المبيعات",
    items: [
      { name: "الفواتير", href: "/invoices", icon: FileText, perm: "viewInvoices" },
      { name: "طلبات الدليفري", href: "/delivery-orders", icon: Bike, perm: "createSales" },
      { name: "العملاء", href: "/customers", icon: Users, perm: "manageCustomers" },
      { name: "الموردون", href: "/suppliers", icon: Truck, perm: "manageSuppliers" },
    ],
  },
  {
    group: "الإدارة",
    items: [
      { name: "سجل النشاطات", href: "/activity-log", icon: History, perm: "viewReports" },
      { name: "المستخدمون", href: "/users", icon: UserCog, adminOnly: true },
    ],
  },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logout, can } = useAuth();

  const filterItem = (item: NavItem) => {
    if (!user) return false;
    if (user.isAdmin) return true;
    if (item.adminOnly) return false;
    if (item.perm) return can(item.perm);
    return true;
  };

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background" dir="rtl">
        <Sidebar className="border-l border-r-0">
          <SidebarHeader className="p-4 border-b">
            <h1 className="text-xl font-bold text-primary">نظام إدارة المخازن</h1>
          </SidebarHeader>
          <SidebarContent className="overflow-y-auto">
            <div className="p-2 space-y-3">
              {navGroups.map((group) => {
                const visible = group.items.filter(filterItem);
                if (visible.length === 0) return null;
                return (
                  <div key={group.group}>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-1">
                      {group.group}
                    </p>
                    <SidebarMenu className="gap-0.5">
                      {visible.map((item) => (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton asChild isActive={isActive(item.href)}>
                            <Link href={item.href} className="flex items-center gap-3">
                              <item.icon className="h-4 w-4" />
                              <span className="font-medium text-sm">{item.name}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </div>
                );
              })}
            </div>
          </SidebarContent>
          <SidebarFooter className="p-3 border-t">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex w-full items-center gap-3 rounded-lg p-2 hover:bg-muted transition-colors text-right">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold shrink-0">
                    {user?.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{user?.name}</p>
                    <Badge variant={user?.isAdmin ? "default" : "secondary"} className="text-xs mt-0.5">
                      {user?.isAdmin ? "مدير النظام" : (user?.role || "مستخدم")}
                    </Badge>
                  </div>
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-52" dir="rtl">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-semibold">{user?.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{user?.username}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive cursor-pointer"
                  onClick={logout}
                >
                  <LogOut className="ml-2 h-4 w-4" />
                  تسجيل الخروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col min-w-0">
          <header className="h-16 border-b flex items-center px-6 bg-card shrink-0 gap-4">
            <SidebarTrigger className="ml-4" />
            <div className="flex-1" />
            <span className="text-sm text-muted-foreground hidden sm:block">
              مرحباً، <span className="font-semibold text-foreground">{user?.name}</span>
            </span>
          </header>
          <div className="flex-1 overflow-auto p-6">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
