import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useEarningsSummary, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPinned, Wallet } from "lucide-react";
import { useI18n, useT } from "@/lib/i18n";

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
            {isLoading ? "..." : data?.totalTrips ?? 0}
          </div>
        </Card>
        <Card className="rounded-xl p-4" data-testid="earnings-total">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Wallet className="h-4 w-4" />
            <span className="text-xs">{t("totalEarnings")}</span>
          </div>
          <div className="mt-2 text-2xl font-semibold ltr-numbers">
            {isLoading ? "..." : data?.totalEarnings ?? 0}
            <span className="mx-1 text-sm font-normal text-muted-foreground">{t("currency")}</span>
          </div>
        </Card>
      </div>

      <Card className="rounded-xl p-4">
        <h3 className="mb-3 text-sm font-medium">{t("filterByDate")}</h3>
        <div className="grid grid-cols-2 gap-2">
          <Input
            data-testid="earnings-from"
            className="h-10 rounded-lg text-sm ltr-numbers"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            placeholder={t("fromDate")}
            type="date"
          />
          <Input
            data-testid="earnings-to"
            className="h-10 rounded-lg text-sm ltr-numbers"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            placeholder={t("toDate")}
            type="date"
          />
        </div>
        <Button
          data-testid="earnings-refresh"
          className="mt-3 h-10 w-full rounded-xl text-sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? t("refreshing") : t("refresh")}
        </Button>
      </Card>

      {isError && (
        <Card className="rounded-xl p-4 text-sm text-destructive" data-testid="earnings-error">
          {t("loadEarningsFailed")}
        </Card>
      )}
    </div>
  );
}
