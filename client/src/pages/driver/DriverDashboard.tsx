import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { OfflineSyncBanner } from "@/components/OfflineSyncBanner";
import { useDriverMe, useDriverTrips, useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { MapPinned, Plus, DollarSign } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { useI18n, useT } from "@/lib/i18n";

export default function DriverDashboard() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverDashboardInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverDashboardInner() {
  const t = useT();
  const { data: me } = useDriverMe();
  const { data: unread } = useUnreadCount();
  const { data: trips, isLoading: tLoading } = useDriverTrips({ limit: 5 });
  const { data: earnings, isLoading: eLoading } = useEarningsSummary();

  const driverName = me?.fullName ?? t("driver");

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={`${t("hello")} ${driverName}`}
        unreadCount={unread?.count ?? 0}
      />

      <OfflineSyncBanner />

      <Link
        href="/driver/trips/new"
        data-testid="driver-quick-new-trip"
        className="flex items-center gap-4 rounded-xl bg-primary p-4 text-primary-foreground"
      >
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/15">
          <Plus className="h-6 w-6" />
        </div>
        <div>
          <div className="text-lg font-semibold">{t("registerNewTrip")}</div>
          <div className="text-sm opacity-80">{t("enterTripQuick")}</div>
        </div>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-xl p-4" data-testid="driver-metric-trips">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPinned className="h-4 w-4" />
            <span className="text-xs">{t("trips")}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {eLoading ? "..." : (earnings?.totalTrips ?? 0)}
          </div>
        </Card>
        <Card className="rounded-xl p-4" data-testid="driver-metric-earnings">
          <div className="flex items-center gap-2 text-muted-foreground">
            <DollarSign className="h-4 w-4" />
            <span className="text-xs">{t("earnings")}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {eLoading ? "..." : (earnings?.totalEarnings ?? 0)} <span className="text-xs text-muted-foreground">{t("currency")}</span>
          </div>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{t("recentTrips")}</h2>
          <Link
            href="/driver/trips"
            data-testid="driver-go-trips"
            className="text-sm text-primary font-medium"
          >
            {t("viewAll")}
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
            {t("noTripsYet")}
          </Card>
        ) : (
          <div className="space-y-2">
            {(trips ?? []).map((tr) => (
              <Card
                key={tr.id}
                className="flex items-center justify-between gap-3 rounded-xl p-3"
                data-testid={`driver-trip-mini-${tr.id}`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium ltr-numbers">{tr.invoiceNumber}</div>
                  <div className="text-xs text-muted-foreground">
                    {tr.origin || "—"} &larr; {tr.destination || "—"}
                  </div>
                </div>
                <div className="shrink-0 text-sm font-semibold ltr-numbers">
                  {tr.fareAmount ?? 0} <span className="text-xs text-muted-foreground">{t("currency")}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
