import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import NotFound from "@/pages/not-found";

import Home from "@/pages/Home";
import Landing from "@/pages/Landing";

import AdminHome from "@/pages/admin/AdminHome";
import AdminTemplates from "@/pages/admin/AdminTemplates";
import AdminLogs from "@/pages/admin/AdminLogs";
import AdminNotifications from "@/pages/admin/AdminNotifications";
import AdminDrivers from "@/pages/admin/AdminDrivers";
import AdminRoles from "@/pages/admin/AdminRoles";
import AdminActivityLog from "@/pages/admin/AdminActivityLog";
import AdminVehicles from "@/pages/admin/AdminVehicles";
import AdminTripApprovals from "@/pages/admin/AdminTripApprovals";
import AdminExpenseReport from "@/pages/admin/AdminExpenseReport";
import AdminMaintenance from "@/pages/admin/AdminMaintenance";
import AdminInventory from "@/pages/admin/AdminInventory";

import DriverLogin from "@/pages/driver/DriverLogin";
import DriverDashboard from "@/pages/driver/DriverDashboard";
import DriverTripNew from "@/pages/driver/DriverTripNew";
import DriverTrips from "@/pages/driver/DriverTrips";

import DriverEarnings from "@/pages/driver/DriverEarnings";
import DriverNotifications from "@/pages/driver/DriverNotifications";
import DriverFuel from "@/pages/driver/DriverFuel";

function Router() {
  return (
    <Switch>
      {/* Public / Root */}
      <Route path="/" component={Home} />
      <Route path="/landing" component={Landing} />

      {/* Admin */}
      <Route path="/admin" component={AdminHome} />
      <Route path="/admin/templates" component={AdminTemplates} />
      <Route path="/admin/logs" component={AdminLogs} />
      <Route path="/admin/notifications" component={AdminNotifications} />
      <Route path="/admin/drivers" component={AdminDrivers} />
      <Route path="/admin/roles" component={AdminRoles} />
      <Route path="/admin/activity" component={AdminActivityLog} />
      <Route path="/admin/vehicles" component={AdminVehicles} />
      <Route path="/admin/trips" component={AdminTripApprovals} />
      <Route path="/admin/expenses" component={AdminExpenseReport} />
      <Route path="/admin/maintenance" component={AdminMaintenance} />
      <Route path="/admin/inventory" component={AdminInventory} />

      {/* Driver (Mobile RTL) */}
      <Route path="/driver/login" component={DriverLogin} />
      <Route path="/driver" component={DriverDashboard} />
      <Route path="/driver/trips/new" component={DriverTripNew} />
      <Route path="/driver/trips" component={DriverTrips} />

      <Route path="/driver/earnings" component={DriverEarnings} />
      <Route path="/driver/fuel" component={DriverFuel} />
      <Route path="/driver/notifications" component={DriverNotifications} />

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <I18nProvider>
          <Toaster />
          <Router />
        </I18nProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
