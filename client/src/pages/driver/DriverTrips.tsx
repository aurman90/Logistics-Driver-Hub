import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { OfflineSyncBanner } from "@/components/OfflineSyncBanner";
import { useDriverTrips, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPinned, Plus, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useI18n, useT } from "@/lib/i18n";

export default function DriverTrips() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverTripsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverTripsInner() {
  const t = useT();
  const { data: unread } = useUnreadCount();
  const { data, isLoading, isError, refetch, isFetching } = useDriverTrips({ limit: 200 });

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("tripLog")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <OfflineSyncBanner />

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {isLoading ? "..." : `${(data ?? []).length} ${t("trip")}`}
        </span>
        <div className="flex items-center gap-2">
          <Button
            data-testid="driver-trips-refresh"
            variant="ghost"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <Link href="/driver/trips/new">
            <Button data-testid="driver-trips-new" size="sm">
              <Plus className="h-4 w-4" />
              <span>{t("newTripBtn")}</span>
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2" data-testid="driver-trips-loading">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="rounded-xl p-4 text-sm text-destructive" data-testid="driver-trips-error">
          {t("loadTripsFailed")}
        </Card>
      ) : (data ?? []).length === 0 ? (
        <Card className="rounded-xl p-8 text-center" data-testid="driver-trips-empty">
          <MapPinned className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">{t("noTrips")}</p>
          <Link href="/driver/trips/new">
            <Button data-testid="driver-trips-empty-action" className="mt-4" size="sm">
              {t("registerTrip")}
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2" data-testid="driver-trips-list">
          {(data ?? []).map((trip) => {
            const created = (trip as any).tripDate ? new Date((trip as any).tripDate) : trip.createdAt ? new Date(trip.createdAt as any) : null;
            return (
              <Card
                key={trip.id}
                className="rounded-xl p-3"
                data-testid={`driver-trip-${trip.id}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium ltr-numbers">{trip.invoiceNumber}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {trip.origin || "—"} &larr; {trip.destination || "—"}
                    </div>
                    {(trip as any).purchaseOrder && (
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {t("purchaseOrder")}: {(trip as any).purchaseOrder}
                      </div>
                    )}
                    {(trip as any).weightTons && (
                      <div className="mt-0.5 text-xs text-muted-foreground ltr-numbers">
                        {(trip as any).weightTons} {t("ton")}
                      </div>
                    )}
                    {created && (
                      <div className="mt-0.5 text-xs text-muted-foreground ltr-numbers">
                        {format(created, "yyyy-MM-dd HH:mm")}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-left">
                    <div className="text-sm font-semibold ltr-numbers">
                      {trip.fareAmount ?? 0}
                    </div>
                    <div className="text-xs text-muted-foreground">{t("currency")}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
