import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useDriverMe, useDriverTrips, useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { MapPinned, Plus, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";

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

  const driverName = me?.fullName ?? "السائق";

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={`مرحبًا، ${driverName}`}
        unreadCount={unread?.count ?? 0}
      />

      <Link
        href="/driver/trips/new"
        data-testid="driver-quick-new-trip"
        className="flex items-center gap-4 rounded-xl bg-primary p-4 text-primary-foreground"
      >
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/15">
          <Plus className="h-6 w-6" />
        </div>
        <div>
          <div className="text-lg font-semibold">تسجيل رحلة جديدة</div>
          <div className="text-sm opacity-80">أدخل بيانات الرحلة بسرعة</div>
        </div>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-xl p-4" data-testid="driver-metric-trips">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPinned className="h-4 w-4" />
            <span className="text-xs">الرحلات</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {eLoading ? "..." : earnings?.totalTrips ?? 0}
          </div>
        </Card>
        <Card className="rounded-xl p-4" data-testid="driver-metric-earnings">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-4 w-4" />
            <span className="text-xs">الأرباح</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {eLoading ? "..." : `${earnings?.totalEarnings ?? 0}`}
            <span className="mr-1 text-sm font-normal text-muted-foreground">SAR</span>
          </div>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">آخر الرحلات</h2>
          <Link
            href="/driver/trips"
            data-testid="driver-go-trips"
            className="text-sm text-primary font-medium"
          >
            عرض الكل
          </Link>
        </div>

        {tLoading ? (
          <div className="space-y-2" data-testid="driver-recent-trips-loading">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (trips ?? []).length === 0 ? (
          <Card className="rounded-xl p-4 text-center text-sm text-muted-foreground" data-testid="driver-recent-trips-empty">
            لم يتم تسجيل رحلات بعد
          </Card>
        ) : (
          <div className="space-y-2">
            {(trips ?? []).map((t) => (
              <Card
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-xl p-3"
                data-testid={`driver-trip-mini-${t.id}`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium ltr-numbers">{t.invoiceNumber}</div>
                  <div className="text-xs text-muted-foreground">
                    {t.origin || "—"} ← {t.destination || "—"}
                  </div>
                </div>
                <div className="shrink-0 text-sm font-semibold ltr-numbers">
                  {t.fareAmount ?? 0} <span className="text-xs text-muted-foreground">SAR</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
