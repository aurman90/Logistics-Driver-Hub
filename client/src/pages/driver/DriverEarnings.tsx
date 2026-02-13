import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { MetricCard } from "@/components/MetricCard";
import { Wallet, CalendarDays } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function DriverEarnings() {
  return (
    <AppShell variant="driver" dir="rtl">
      <DriverGate>
        <DriverEarningsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverEarningsInner() {
  const { data: unread } = useUnreadCount();
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");

  const params = useMemo(() => {
    const p: { fromDate?: string; toDate?: string } = {};
    if (fromDate) p.fromDate = fromDate;
    if (toDate) p.toDate = toDate;
    return p;
  }, [fromDate, toDate]);

  const { data, isLoading, isError, refetch, isFetching } = useEarningsSummary(params);

  return (
    <div className="space-y-4">
      <DriverTopBar
        title="الأرباح"
        subtitle="ملخص مبسط للأرباح وعدد الرحلات."
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <Card className="glass rounded-3xl p-5 shadow-premium">
        <div className="flex items-center gap-2">
          <div className="grid h-11 w-11 place-items-center rounded-3xl bg-gradient-to-br from-primary/18 to-accent/12 ring-1 ring-border">
            <CalendarDays className="h-5 w-5 text-foreground/75" />
          </div>
          <div>
            <div className="text-sm font-semibold">تصفية بالتاريخ (اختياري)</div>
            <div className="text-xs text-muted-foreground ltr-numbers">YYYY-MM-DD</div>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <Input
            data-testid="earnings-from"
            className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15 ltr-numbers"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            placeholder="من"
          />
          <Input
            data-testid="earnings-to"
            className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15 ltr-numbers"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            placeholder="إلى"
          />
          <Button
            data-testid="earnings-refresh"
            className="h-12 rounded-2xl btn-shimmer shadow-premium"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? "تحديث..." : "حساب"}
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2" data-testid="earnings-loading">
          <div className="h-24 rounded-2xl bg-muted animate-pulse" />
          <div className="h-24 rounded-2xl bg-muted animate-pulse" />
        </div>
      ) : isError ? (
        <div className="glass rounded-3xl p-6 text-sm text-destructive" data-testid="earnings-error">
          تعذر تحميل ملخص الأرباح.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2" data-testid="earnings-metrics">
          <MetricCard
            testId="earnings-total-trips"
            title="عدد الرحلات"
            value={data?.totalTrips ?? 0}
            hint={rangeHint(data?.fromDate, data?.toDate)}
            icon={<Wallet className="h-5 w-5 text-foreground/70" />}
            tone="neutral"
          />
          <MetricCard
            testId="earnings-total"
            title="إجمالي الأرباح"
            value={`${data?.totalEarnings ?? 0} SAR`}
            hint={rangeHint(data?.fromDate, data?.toDate)}
            icon={<Wallet className="h-5 w-5 text-foreground/70" />}
            tone="primary"
          />
        </div>
      )}

      <Card className="glass rounded-3xl p-5">
        <div className="text-sm font-semibold">ملاحظة</div>
        <p className="mt-1 text-sm text-muted-foreground">
          هذا الملخص مبسط حسب API الحالي. يمكن توسيعه لاحقًا لعرض تفاصيل يومية/أسبوعية ورواتب شهرية.
        </p>
      </Card>
    </div>
  );
}

function rangeHint(fromDate?: string, toDate?: string) {
  if (!fromDate && !toDate) return "كامل الفترة";
  if (fromDate && toDate) return `من ${fromDate} إلى ${toDate}`;
  if (fromDate) return `من ${fromDate}`;
  return `حتى ${toDate}`;
}
