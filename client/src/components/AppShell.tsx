import { ReactNode, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Activity,
  Bell,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  NotebookPen,
  PanelsTopLeft,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useMyPermissions } from "@/hooks/use-admin-roles";
import { useDriverLogout } from "@/hooks/use-driver-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

  if (isAdmin && !isLoading && !isAuthenticated) {
    return (
      <div className="min-h-dvh app-ambient tap-highlight-none flex items-center justify-center">
        <div className="glass rounded-3xl p-8 text-center max-w-sm mx-4 space-y-4">
          <div className="grid h-14 w-14 mx-auto place-items-center rounded-2xl bg-gradient-to-br from-primary/18 to-accent/12 ring-1 ring-border">
            <Shield className="h-7 w-7 text-foreground/80" />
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
    ],
    [],
  );

  const adminNav = useMemo(
    () => allAdminNav.filter((item) => !item.permission || myPerms.includes(item.permission)),
    [allAdminNav, myPerms],
  );

  const driverNav: NavItem[] = useMemo(
    () => [
      {
        href: "/driver",
        label: "الرئيسية",
        icon: <LayoutDashboard className="h-5 w-5" />,
        testId: "nav-driver-home",
      },
      {
        href: "/driver/trips/new",
        label: "تسجيل رحلة",
        icon: <Sparkles className="h-5 w-5" />,
        testId: "nav-driver-new-trip",
      },
      {
        href: "/driver/trips",
        label: "سجل الرحلات",
        icon: <MessageSquareText className="h-5 w-5" />,
        testId: "nav-driver-trips",
      },
      {
        href: "/driver/earnings",
        label: "الأرباح",
        icon: <Wallet className="h-5 w-5" />,
        testId: "nav-driver-earnings",
      },
      {
        href: "/driver/notifications",
        label: "الإشعارات",
        icon: <Bell className="h-5 w-5" />,
        testId: "nav-driver-notifications",
      },
    ],
    [],
  );

  const nav = isAdmin ? adminNav : isDriver ? driverNav : [];
  const showTop = variant !== "driver";

  return (
    <div className="min-h-dvh app-ambient tap-highlight-none">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showTop && (
          <header className="pt-5 sm:pt-7">
            <div className="glass animate-hemays-in rounded-2xl px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary/18 to-accent/12 ring-1 ring-border shadow-sm">
                    <Shield className="h-5 w-5 text-foreground/80" />
                    <span className="pointer-events-none absolute -bottom-2 -left-2 hidden sm:inline-flex rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground shadow-sm">
                      Hemays
                    </span>
                  </div>
                  <div className="leading-tight">
                    <div className="text-[13px] text-muted-foreground">نظام اللوجستيات</div>
                    <h1 className="text-lg sm:text-xl">{title ?? (isAdmin ? "الإشعارات والواتساب" : "لوحة التحكم")}</h1>
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
                <nav className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2">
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
                          "group relative flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold ring-1 transition-all duration-200",
                          active
                            ? "bg-gradient-to-br from-primary to-primary/85 text-primary-foreground ring-primary/20 shadow-sm"
                            : "bg-background/70 text-foreground ring-border hover:bg-background hover:shadow-sm",
                        )}
                      >
                        <span
                          className={cn(
                            "grid h-8 w-8 place-items-center rounded-xl transition-colors",
                            active
                              ? "bg-white/15"
                              : "bg-secondary/80 group-hover:bg-secondary",
                          )}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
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

        {/* Driver mobile has its own bottom nav; keep content roomy */}
        <main className={cn("pb-24", showTop ? "pt-5 sm:pt-7" : "pt-4")}>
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

  const items: Array<{
    href: string;
    label: string;
    icon: ReactNode;
    testId: string;
  }> = [
    { href: "/driver", label: "الرئيسية", icon: <LayoutDashboard className="h-5 w-5" />, testId: "bottomnav-home" },
    { href: "/driver/trips/new", label: "رحلة", icon: <Sparkles className="h-5 w-5" />, testId: "bottomnav-new-trip" },
    { href: "/driver/trips", label: "السجل", icon: <MessageSquareText className="h-5 w-5" />, testId: "bottomnav-trips" },
    { href: "/driver/notifications", label: "تنبيهات", icon: <Bell className="h-5 w-5" />, testId: "bottomnav-notifications" },
  ];

  const handleLogout = async () => {
    await driverLogout.mutateAsync();
    navigate("/driver/login");
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="glass mb-3 rounded-2xl px-2 py-2 shadow-float">
          <div className="grid grid-cols-5 gap-1">
            {items.map((it) => {
              const active = location === it.href;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  data-testid={it.testId}
                  className={cn(
                    "focus-ring flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-semibold transition-all duration-200",
                    active
                      ? "bg-gradient-to-br from-primary to-primary/85 text-primary-foreground shadow-sm"
                      : "text-foreground/80 hover:bg-secondary/70",
                  )}
                >
                  <span className={cn("grid h-9 w-9 place-items-center rounded-2xl", active ? "bg-white/15" : "bg-background/60 ring-1 ring-border")}>
                    {it.icon}
                  </span>
                  <span className="leading-none">{it.label}</span>
                </Link>
              );
            })}
            <button
              data-testid="bottomnav-logout"
              onClick={handleLogout}
              disabled={driverLogout.isPending}
              className={cn(
                "focus-ring flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-semibold transition-all duration-200",
                "text-foreground/80 hover:bg-secondary/70",
              )}
            >
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-background/60 ring-1 ring-border">
                <LogOut className="h-5 w-5" />
              </span>
              <span className="leading-none">خروج</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
