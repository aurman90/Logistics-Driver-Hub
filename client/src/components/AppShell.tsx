import { ReactNode, useEffect, useMemo } from "react";
import { Link, useLocation } from "wouter";
import {
  Activity,
  Bell,
  CheckCircle,
  DollarSign,
  Fuel,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  NotebookPen,
  Package,
  PanelsTopLeft,
  Plus,
  Shield,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useMyPermissions } from "@/hooks/use-admin-roles";
import { useDriverLogout } from "@/hooks/use-driver-auth";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  testId: string;
  permission?: string;
};

export function AppShell({
  children,
  variant,
  dir,
  title,
  rightSlot,
}: {
  children: ReactNode;
  variant: "public" | "admin" | "driver";
  dir?: "rtl" | "ltr";
  title?: string;
  rightSlot?: ReactNode;
}) {
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading, logout, isLoggingOut } = useAuth();
  const { data: permsData } = useMyPermissions();

  useEffect(() => {
    if (dir) document.documentElement.setAttribute("dir", dir);
    else document.documentElement.removeAttribute("dir");
  }, [dir]);

  const isDriver = variant === "driver";
  const isAdmin = variant === "admin";

  const myPerms = permsData?.permissions ?? [];

  const allAdminNav: NavItem[] = useMemo(
    () => [
      {
        href: "/admin",
        label: "لوحة الإدارة",
        icon: <PanelsTopLeft className="h-5 w-5" />,
        testId: "nav-admin-home",
      },
      {
        href: "/admin/templates",
        label: "قوالب الرسائل",
        icon: <NotebookPen className="h-5 w-5" />,
        testId: "nav-admin-templates",
        permission: "manage_templates",
      },
      {
        href: "/admin/logs",
        label: "سجل واتساب",
        icon: <MessageSquareText className="h-5 w-5" />,
        testId: "nav-admin-logs",
        permission: "view_logs",
      },
      {
        href: "/admin/notifications",
        label: "الإشعارات",
        icon: <Bell className="h-5 w-5" />,
        testId: "nav-admin-notifications",
        permission: "view_notifications",
      },
      {
        href: "/admin/drivers",
        label: "السائقون",
        icon: <Users className="h-5 w-5" />,
        testId: "nav-admin-drivers",
        permission: "manage_drivers",
      },
      {
        href: "/admin/roles",
        label: "الصلاحيات",
        icon: <ShieldCheck className="h-5 w-5" />,
        testId: "nav-admin-roles",
        permission: "manage_roles",
      },
      {
        href: "/admin/activity",
        label: "سجل النشاطات",
        icon: <Activity className="h-5 w-5" />,
        testId: "nav-admin-activity",
        permission: "view_activity",
      },
      {
        href: "/admin/vehicles",
        label: "المركبات",
        icon: <Truck className="h-5 w-5" />,
        testId: "nav-admin-vehicles",
        permission: "manage_vehicles",
      },
      {
        href: "/admin/trips",
        label: "الموافقات",
        icon: <CheckCircle className="h-5 w-5" />,
        testId: "nav-admin-trips",
        permission: "approve_trips",
      },
      {
        href: "/admin/expenses",
        label: "المصروفات",
        icon: <DollarSign className="h-5 w-5" />,
        testId: "nav-admin-expenses",
        permission: "view_reports",
      },
      {
        href: "/admin/maintenance",
        label: "الصيانة",
        icon: <Wrench className="h-5 w-5" />,
        testId: "nav-admin-maintenance",
        permission: "manage_vehicles",
      },
      {
        href: "/admin/inventory",
        label: "المخزون",
        icon: <Package className="h-5 w-5" />,
        testId: "nav-admin-inventory",
        permission: "manage_vehicles",
      },
    ],
    [],
  );

  const adminNav = useMemo(
    () => allAdminNav.filter((item) => !item.permission || myPerms.includes(item.permission)),
    [allAdminNav, myPerms],
  );

  if (isAdmin && !isLoading && !isAuthenticated) {
    return (
      <div className="min-h-dvh app-ambient tap-highlight-none flex items-center justify-center">
        <div className="glass rounded-3xl p-8 text-center max-w-sm mx-4 space-y-4">
          <div className="mx-auto">
            <img src="/logo.png" alt="Homais" className="h-14 w-14 mx-auto rounded-2xl object-contain ring-1 ring-border shadow-sm bg-background" />
          </div>
          <h2 className="text-lg font-semibold">تسجيل الدخول مطلوب</h2>
          <p className="text-sm text-muted-foreground">
            يجب تسجيل الدخول للوصول إلى لوحة الإدارة
          </p>
          <Button
            data-testid="btn-admin-login"
            onClick={() => { window.location.href = "/api/login"; }}
          >
            تسجيل الدخول
          </Button>
        </div>
      </div>
    );
  }

  if (isAdmin && isLoading) {
    return (
      <div className="min-h-dvh app-ambient tap-highlight-none flex items-center justify-center">
        <div className="text-muted-foreground text-sm">جارٍ التحميل...</div>
      </div>
    );
  }

  const nav = isAdmin ? adminNav : [];
  const showTop = variant !== "driver";

  return (
    <div className="min-h-dvh app-ambient tap-highlight-none">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showTop && (
          <header className="pt-5 sm:pt-7">
            <div className="glass animate-hemays-in rounded-2xl px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <img src="/logo.png" alt="Homais" className="h-11 w-11 rounded-2xl object-contain ring-1 ring-border shadow-sm bg-background" />
                    <span className="pointer-events-none absolute -bottom-2 -left-2 hidden sm:inline-flex rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground shadow-sm">
                      Homais
                    </span>
                  </div>
                  <div className="leading-tight">
                    <div className="text-[13px] text-muted-foreground">نظام اللوجستيات</div>
                    <h1 className="text-lg sm:text-xl">{title ?? (isAdmin ? "الإشعارات والواتساب" : "لوحة التحكم")}</h1>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  {rightSlot}
                  {isAdmin && (
                    <div className="hidden sm:flex items-center gap-2 rounded-2xl bg-secondary/70 px-3 py-2 ring-1 ring-border">
                      <div className="grid h-9 w-9 place-items-center rounded-xl bg-background ring-1 ring-border">
                        <span className="text-sm font-semibold">
                          {(user?.firstName?.[0] ?? user?.email?.[0] ?? "H").toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold">
                          {user?.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : "Admin"}
                        </div>
                        <div className="truncate text-[12px] text-muted-foreground">
                          {user?.email ?? "—"}
                          {(user as any)?.adminRole && (
                            <span className="mr-1">
                              ({(user as any).adminRole === "super_admin" ? "مدير عام" : (user as any).adminRole === "accountant" ? "محاسب" : "مشرف"})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {isAdmin && (
                    <Button
                      data-testid="btn-logout-admin"
                      variant="secondary"
                      className="rounded-2xl"
                      disabled={isLoading || !isAuthenticated || isLoggingOut}
                      onClick={() => logout()}
                    >
                      <LogOut className="h-4 w-4" />
                      <span className="hidden sm:inline">خروج</span>
                    </Button>
                  )}
                </div>
              </div>

              {nav.length > 0 && (
                <nav className="mt-4 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                  {nav.map((item) => {
                    const active =
                      location === item.href ||
                      (item.href !== "/" && location.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        data-testid={item.testId}
                        className={cn(
                          "group relative flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold ring-1 transition-all duration-200 sm:flex-row sm:gap-2 sm:rounded-2xl sm:px-3 sm:py-2.5 sm:text-sm",
                          active
                            ? "bg-gradient-to-br from-primary to-primary/85 text-primary-foreground ring-primary/20 shadow-sm"
                            : "bg-background/70 text-foreground ring-border hover:bg-background hover:shadow-sm",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-7 w-7 place-items-center rounded-lg transition-colors sm:h-8 sm:w-8 sm:rounded-xl",
                            active
                              ? "bg-white/15"
                              : "bg-secondary/80 group-hover:bg-secondary",
                          )}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate max-w-full text-center">{item.label}</span>
                        {active && (
                          <Badge className="absolute -top-2 -left-2 hidden sm:inline-flex bg-accent text-accent-foreground shadow-sm">
                            الآن
                          </Badge>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              )}
            </div>
          </header>
        )}

        <main className={cn("pb-24", showTop ? "pt-5 sm:pt-7" : "pt-2 px-1")}>
          {children}
        </main>
      </div>

      {isDriver && <DriverBottomNav />}
    </div>
  );
}

function DriverBottomNav() {
  const [location] = useLocation();
  const [, navigate] = useLocation();
  const driverLogout = useDriverLogout();
  const t = useT();

  const items = [
    { href: "/driver", label: t("home"), icon: Home, testId: "bottomnav-home" },
    { href: "/driver/trips/new", label: t("newTrip"), icon: Plus, testId: "bottomnav-new-trip" },
    { href: "/driver/trips", label: t("trips"), icon: LayoutDashboard, testId: "bottomnav-trips" },
    { href: "/driver/fuel", label: t("fuel"), icon: Fuel, testId: "bottomnav-fuel" },
  ];

  const handleLogout = async () => {
    await driverLogout.mutateAsync();
    navigate("/driver/login");
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-card/95 backdrop-blur-md border-t border-border safe-area-bottom">
      <div className="mx-auto max-w-md">
        <div className="grid grid-cols-5">
          {items.map((it) => {
            const active = location === it.href;
            const Icon = it.icon;
            return (
              <Link
                key={it.href}
                href={it.href}
                data-testid={it.testId}
                className={cn(
                  "focus-ring flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-primary")} />
                <span>{it.label}</span>
              </Link>
            );
          })}
          <button
            data-testid="bottomnav-logout"
            onClick={handleLogout}
            disabled={driverLogout.isPending}
            className="focus-ring flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
