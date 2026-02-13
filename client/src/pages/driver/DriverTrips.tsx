import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useDriverTrips, useUnreadCount } from "@/hooks/use-driver";
import { TripCard } from "@/components/TripCard";
import { EmptyState } from "@/components/EmptyState";
import { MapPinned, Plus } from "lucide-react";
import { Link } from "wouter";
import { SectionHeader } from "@/components/SectionHeader";

export default function DriverTrips() {
  return (
    <AppShell variant="driver" dir="rtl">
      <DriverGate>
        <DriverTripsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverTripsInner() {
  const { data: unread } = useUnreadCount();
  const { data, isLoading, isError, refetch, isFetching } = useDriverTrips({ limit: 200 });

  return (
    <div className="space-y-4">
      <DriverTopBar
        title="سجل الرحلات"
        subtitle="جميع رحلاتك المسجلة."
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <SectionHeader
        testId="driver-trips-header"
        title="الرحلات"
        description="ابحث بصريًا عبر رقم الفاتورة والتاريخ."
        right={
          <div className="flex items-center gap-2">
            <button
              data-testid="driver-trips-refresh"
              onClick={() => refetch()}
              className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
            >
              {isFetching ? "تحديث..." : "تحديث"}
            </button>
            <Link
              href="/driver/trips/new"
              data-testid="driver-trips-new"
              className="btn-shimmer focus-ring inline-flex items-center gap-2 rounded-2xl bg-gradient-to-br from-primary to-primary/85 px-3 py-2 text-sm font-semibold text-primary-foreground shadow-premium transition-all duration-200 hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              رحلة جديدة
            </Link>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid gap-2" data-testid="driver-trips-loading">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="glass rounded-3xl p-6 text-sm text-destructive" data-testid="driver-trips-error">
          تعذر تحميل الرحلات.
        </div>
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          icon={<MapPinned className="h-6 w-6 text-foreground/70" />}
          title="لا توجد رحلات"
          description="ابدأ بتسجيل رحلتك الأولى."
          actionLabel="تسجيل رحلة"
          onAction={() => (window.location.href = "/driver/trips/new")}
          testId="driver-trips-empty-action"
        />
      ) : (
        <div className="grid gap-2" data-testid="driver-trips-list">
          {(data ?? []).map((trip) => (
            <TripCard key={trip.id} trip={trip} testId={`driver-trip-${trip.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}
