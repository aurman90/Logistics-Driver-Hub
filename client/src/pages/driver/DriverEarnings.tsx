import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n, useT } from "@/lib/i18n";
import { MapPinned, DollarSign, RefreshCw } from "lucide-react";

export default function DriverEarnings() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverEarningsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverEarningsInner() {
  const t = useT();
  const { data: unread } = useUnreadCount();
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedFrom, setAppliedFrom] = useState<string | undefined>();
  const [appliedTo, setAppliedTo] = useState<string | undefined>();

  const { data: earnings, isLoading, isFetching } = useEarningsSummary({
    fromDate: appliedFrom,
    toDate: appliedTo,
  });

  const onFilter = () => {
    setAppliedFrom(fromDate || undefined);
    setAppliedTo(toDate || undefined);
  };

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("earnings")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-xl p-4" data-testid="earnings-total-trips">
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPinned className="h-4 w-4" />
            <span className="text-xs">{t("totalTrips")}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {isLoading ? "..." : (earnings?.totalTrips ?? 0)}
          </div>
        </Card>
        <Card className="rounded-xl p-4" data-testid="earnings-total-amount">
          <div className="flex items-center gap-2 text-muted-foreground">
            <DollarSign className="h-4 w-4" />
            <span className="text-xs">{t("totalEarnings")}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {isLoading ? "..." : (earnings?.totalEarnings ?? 0)} <span className="text-xs text-muted-foreground">{t("currency")}</span>
          </div>
        </Card>
      </div>

      <Card className="rounded-xl p-4 space-y-3" data-testid="earnings-filter">
        <h3 className="text-sm font-medium">{t("filterByDate")}</h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            data-testid="earnings-from-date"
            type="date"
            className="h-10 rounded-xl text-sm ltr-numbers"
            dir="ltr"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            placeholder={t("fromDate")}
          />
          <Input
            data-testid="earnings-to-date"
            type="date"
            className="h-10 rounded-xl text-sm ltr-numbers"
            dir="ltr"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            placeholder={t("toDate")}
          />
        </div>
        <Button
          data-testid="earnings-refresh"
          className="w-full h-10 rounded-xl text-sm gap-2"
          onClick={onFilter}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? t("refreshing") : t("refresh")}
        </Button>
      </Card>
    </div>
  );
}
