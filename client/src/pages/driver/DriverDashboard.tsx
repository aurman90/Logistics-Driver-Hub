import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { MetricCard } from "@/components/MetricCard";
import { SectionHeader } from "@/components/SectionHeader";
import { useDriverMe, useDriverNotifications, useDriverTrips, useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { Bell, MapPinned, Wallet, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

export default function DriverDashboard() {
  return (
    <AppShell variant="driver" dir="rtl">
      <DriverGate>
        <DriverDashboardInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverDashboardInner() {
  const { data: me } = useDriverMe();
  const { data: unread } = useUnreadCount();
  const { data: earnings, isLoading: eLoading } = useEarningsSummary();
  const { data: trips, isLoading: tLoading } = useDriverTrips({ limit: 5 });
  const { data: notifications, isLoading: nLoading } = useDriverNotifications({ limit: 5 });

  const driverName = me?.fullName ?? "السائق";

  return (
    <div className="space-y-4">
      <DriverTopBar
        title="لوحة السائق"
        subtitle={`مرحبًا، ${driverName}`}
        unreadCount={unread?.count ?? 0}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/driver/trips/new"
          data-testid="driver-quick-new-trip"
          className="btn-shimmer focus-ring glass shadow-float rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">إجراء سريع</div>
              <div className="mt-1 text-xl font-semibold">تسجيل رحلة جديدة</div>
              <div className="mt-1 text-sm text-muted-foreground">
                أدخل رقم الفاتورة + الأجرة خلال ثوانٍ.
              </div>
              <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-background/70 px-3 py-2 ring-1 ring-border">
                <Zap className="h-4 w-4 text-foreground/70" />
                <span className="text-sm font-semibold">سريع جدًا</span>
              </div>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-3xl bg-gradient-to-br from-primary/22 to-accent/10 ring-1 ring-border">
              <MapPinned className="h-6 w-6 text-foreground/75" />
            </div>
          </div>
        </Link>

        <Card className="glass shadow-premium rounded-3xl p-5">
          <div className="text-xs text-muted-foreground">إشعارات</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="text-xl font-semibold">غير مقروء</div>
            <Badge className="bg-accent text-accent-foreground shadow-sm ltr-numbers" data-testid="driver-unread-count">
              {unread?.count ?? 0}
            </Badge>
          </div>
          <div className="mt-2 text-sm text-muted-foreground">
            افتح قائمة الإشعارات وعلِّم المقروء.
          </div>
          <div className="mt-4">
            <Link
              href="/driver/notifications"
              data-testid="driver-go-notifications"
              className="focus-ring inline-flex h-12 w-full items-center justify-center rounded-2xl bg-background/70 font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
            >
              عرض الإشعارات
            </Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCard
          testId="driver-metric-trips"
          title="عدد الرحلات"
          value={eLoading ? "…" : earnings?.totalTrips ?? 0}
          hint="ملخص إجمالي"
          icon={<MapPinned className="h-5 w-5 text-foreground/70" />}
          tone="neutral"
        />
        <MetricCard
          testId="driver-metric-earnings"
          title="إجمالي الأرباح"
          value={eLoading ? "…" : `${earnings?.totalEarnings ?? 0} SAR`}
          hint="ملخص إجمالي"
          icon={<Wallet className="h-5 w-5 text-foreground/70" />}
          tone="primary"
        />
      </div>

      <Card className="glass rounded-3xl p-5">
        <SectionHeader
          testId="driver-recent-trips-header"
          title="آخر الرحلات"
          description="آخر 5 رحلات تم تسجيلها."
          right={
            <Link
              href="/driver/trips"
              data-testid="driver-go-trips"
              className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
            >
              الكل
            </Link>
          }
        />
        <div className="mt-4 grid gap-2">
          {tLoading ? (
            <div className="grid gap-2" data-testid="driver-recent-trips-loading">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (trips ?? []).length === 0 ? (
            <div className="text-sm text-muted-foreground" data-testid="driver-recent-trips-empty">
              لم يتم تسجيل رحلات بعد.
            </div>
          ) : (
            (trips ?? []).map((t) => (
              <div
                key={t.id}
                className="rounded-2xl bg-background/60 p-3 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
                data-testid={`driver-trip-mini-${t.id}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">فاتورة</div>
                    <div className="truncate text-sm font-semibold ltr-numbers">{t.invoiceNumber}</div>
                  </div>
                  <Badge className="bg-secondary text-foreground ring-1 ring-border ltr-numbers">
                    {t.fareAmount ?? 0} SAR
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="glass rounded-3xl p-5">
        <SectionHeader
          testId="driver-notif-panel-header"
          title="تنبيهات سريعة"
          description="آخر 5 تنبيهات"
          right={
            <Link
              href="/driver/notifications"
              data-testid="driver-notif-panel-open"
              className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
            >
              فتح
            </Link>
          }
        />
        <div className="mt-4 grid gap-2">
          {nLoading ? (
            <div className="grid gap-2" data-testid="driver-notif-panel-loading">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (notifications ?? []).length === 0 ? (
            <div className="text-sm text-muted-foreground" data-testid="driver-notif-panel-empty">
              لا توجد إشعارات بعد.
            </div>
          ) : (
            (notifications ?? []).map((n) => (
              <div
                key={n.id}
                className="rounded-2xl bg-background/60 p-3 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
                data-testid={`driver-notif-mini-${n.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 text-foreground/70" />
                      <div className="truncate text-sm font-semibold">{n.title}</div>
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.message}</div>
                    <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
                      {formatDistanceToNow(new Date(n.createdAt as any), { addSuffix: true })}
                    </div>
                  </div>
                  {!n.isRead && (
                    <Badge className="bg-accent text-accent-foreground shadow-sm">جديد</Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Link
            href="/driver/trips/new"
            data-testid="driver-secondary-new-trip"
            className="focus-ring inline-flex h-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/85 text-primary-foreground shadow-premium transition-all duration-200 hover:-translate-y-0.5"
          >
            تسجيل رحلة
          </Link>
          <Button
            data-testid="driver-refresh-dashboard"
            variant="secondary"
            className="h-12 rounded-2xl"
            onClick={() => window.location.reload()}
          >
            تحديث الشاشة
          </Button>
        </div>
      </Card>
    </div>
  );
}
