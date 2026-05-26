import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Products from "@/pages/products";
import Categories from "@/pages/categories";
import Inventory from "@/pages/inventory";
import Invoices from "@/pages/invoices";
import InvoiceDetail from "@/pages/invoice-detail";
import InvoiceNew from "@/pages/invoice-new";
import Customers from "@/pages/customers";
import Suppliers from "@/pages/suppliers";
import UsersPage from "@/pages/users";
import ActivityLogPage from "@/pages/activity-log";
import BranchesPage from "@/pages/branches";
import StockTransfersPage from "@/pages/stock-transfers";
import DeliveryOrdersPage from "@/pages/delivery-orders";
import LoginPage from "@/pages/login";
import { AuthProvider, useAuth } from "@/contexts/auth";

const queryClient = new QueryClient();

function ProtectedRouter() {
  const { user } = useAuth();
  if (!user) return <LoginPage />;
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/products" component={Products} />
        <Route path="/categories" component={Categories} />
        <Route path="/inventory" component={Inventory} />
        <Route path="/invoices" component={Invoices} />
        <Route path="/invoices/new" component={InvoiceNew} />
        <Route path="/invoices/:id" component={InvoiceDetail} />
        <Route path="/customers" component={Customers} />
        <Route path="/suppliers" component={Suppliers} />
        <Route path="/users" component={UsersPage} />
        <Route path="/activity-log" component={ActivityLogPage} />
        <Route path="/branches" component={BranchesPage} />
        <Route path="/stock-transfers" component={StockTransfersPage} />
        <Route path="/delivery-orders" component={DeliveryOrdersPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <ProtectedRouter />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
