import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCreateFuelRecord, useDriverFuelRecords, useDriverMe, useUnreadCount } from "@/hooks/use-driver";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useI18n, useT } from "@/lib/i18n";
import { Fuel, Plus, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";

export default function DriverFuel() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverFuelInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverFuelInner() {
  const t = useT();
  const { data: unread } = useUnreadCount();
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("fuelLog")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      {showForm ? (
        <FuelForm onDone={() => setShowForm(false)} />
      ) : (
        <FuelList onNew={() => setShowForm(true)} />
      )}
    </div>
  );
}

function FuelForm({ onDone }: { onDone: () => void }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const t = useT();
  const { data: me } = useDriverMe();
  const createFuel = useCreateFuelRecord();

  const [liters, setLiters] = useState("");
  const [pricePerLiter, setPricePerLiter] = useState("");
  const [kilometers, setKilometers] = useState("");

  const totalCost = useMemo(() => {
    const l = parseFloat(liters) || 0;
    const p = parseFloat(pricePerLiter) || 0;
    return (l * p).toFixed(2);
  }, [liters, pricePerLiter]);

  const canSave = useMemo(() => {
    return (parseFloat(liters) > 0) && (parseFloat(pricePerLiter) > 0) && (parseFloat(kilometers) > 0);
  }, [liters, pricePerLiter, kilometers]);

  const onSave = async () => {
    try {
      const driverId = me?.id;
      if (!driverId) {
        toast({ title: t("driverDataUnavailable"), description: t("tryRelogin"), variant: "destructive" });
        navigate("/driver/login");
        return;
      }

      await createFuel.mutateAsync({
        liters: liters.trim(),
        pricePerLiter: pricePerLiter.trim(),
        kilometers: kilometers.trim(),
      });

      toast({ title: t("fuelSaved") });
      onDone();
    } catch (e: any) {
      toast({ title: t("saveFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <FormField label={t("liters")} testId="fuel-liters">
        <Input
          data-testid="fuel-liters"
          className="h-12 rounded-xl text-base ltr-numbers"
          value={liters}
          onChange={(e) => setLiters(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder={t("enterLiters")}
          inputMode="decimal"
        />
      </FormField>

      <FormField label={t("pricePerLiter")} testId="fuel-price">
        <Input
          data-testid="fuel-price"
          className="h-12 rounded-xl text-base ltr-numbers"
          value={pricePerLiter}
          onChange={(e) => setPricePerLiter(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder={t("enterPricePerLiter")}
          inputMode="decimal"
        />
      </FormField>

      <FormField label={t("kilometers")} testId="fuel-km">
        <Input
          data-testid="fuel-km"
          className="h-12 rounded-xl text-base ltr-numbers"
          value={kilometers}
          onChange={(e) => setKilometers(e.target.value.replace(/[^0-9.]/g, ""))}
          placeholder={t("enterKilometers")}
          inputMode="decimal"
        />
      </FormField>

      {(parseFloat(liters) > 0 && parseFloat(pricePerLiter) > 0) && (
        <Card className="rounded-xl p-3" data-testid="fuel-total">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">{t("totalCost")}</span>
            <span className="text-base font-semibold ltr-numbers">{totalCost} {t("currency")}</span>
          </div>
        </Card>
      )}

      <div className="pt-2 space-y-2">
        <Button
          data-testid="fuel-save"
          className="h-12 w-full rounded-xl text-base"
          disabled={!canSave || createFuel.isPending}
          onClick={onSave}
        >
          {createFuel.isPending ? t("saving") : t("saveFuelRecord")}
        </Button>
        <Button
          data-testid="fuel-cancel"
          variant="ghost"
          className="h-10 w-full rounded-xl text-sm"
          onClick={onDone}
        >
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}

function FuelList({ onNew }: { onNew: () => void }) {
  const t = useT();
  const { data, isLoading, isError, refetch, isFetching } = useDriverFuelRecords({ limit: 200 });

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {isLoading ? "..." : `${(data ?? []).length} ${t("fuel")}`}
        </span>
        <div className="flex items-center gap-2">
          <Button
            data-testid="fuel-refresh"
            variant="ghost"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
          <Button data-testid="fuel-new" size="sm" onClick={onNew}>
            <Plus className="h-4 w-4" />
            <span>{t("newFuelRecord")}</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2" data-testid="fuel-loading">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="rounded-xl p-4 text-sm text-destructive" data-testid="fuel-error">
          {t("loadFuelFailed")}
        </Card>
      ) : (data ?? []).length === 0 ? (
        <Card className="rounded-xl p-8 text-center" data-testid="fuel-empty">
          <Fuel className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">{t("noFuelRecords")}</p>
          <Button data-testid="fuel-empty-action" className="mt-4" size="sm" onClick={onNew}>
            {t("newFuelRecord")}
          </Button>
        </Card>
      ) : (
        <div className="space-y-2" data-testid="fuel-list">
          {(data ?? []).map((record) => {
            const created = record.createdAt ? new Date(record.createdAt as any) : null;
            return (
              <Card
                key={record.id}
                className="rounded-xl p-3"
                data-testid={`fuel-record-${record.id}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium ltr-numbers">
                      {record.liters} {t("liter")}
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground ltr-numbers">
                      {record.pricePerLiter} {t("currency")}/{t("liter")} &middot; {record.kilometers} {t("km")}
                    </div>
                    {created && (
                      <div className="mt-0.5 text-xs text-muted-foreground ltr-numbers">
                        {format(created, "yyyy-MM-dd HH:mm")}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-left">
                    <div className="text-sm font-semibold ltr-numbers">
                      {record.totalCost ?? "—"}
                    </div>
                    <div className="text-xs text-muted-foreground">{t("currency")}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

function FormField({ label, testId, children }: { label: string; testId: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium" data-testid={`label-${testId}`}>{label}</label>
      {children}
    </div>
  );
}
