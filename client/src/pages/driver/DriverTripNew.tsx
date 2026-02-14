import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCreateDriverTrip, useDriverMe, useUnreadCount } from "@/hooks/use-driver";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useI18n, useT } from "@/lib/i18n";

export default function DriverTripNew() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverTripNewInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverTripNewInner() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const t = useT();
  const { data: me } = useDriverMe();
  const { data: unread } = useUnreadCount();

  const createTrip = useCreateDriverTrip();

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [customerPhoneNumber, setCustomerPhoneNumber] = useState("");
  const [fareAmount, setFareAmount] = useState<string>("");

  const canSave = useMemo(() => invoiceNumber.trim().length >= 3, [invoiceNumber]);

  const onSave = async () => {
    try {
      const driverId = me?.id;
      if (!driverId) {
        toast({ title: t("driverDataUnavailable"), description: t("tryRelogin"), variant: "destructive" });
        navigate("/driver/login");
        return;
      }

      const amount = fareAmount.trim() === "" ? 0 : Number(fareAmount);

      const created = await createTrip.mutateAsync({
        driverId,
        invoiceNumber: invoiceNumber.trim(),
        origin: origin.trim() || undefined,
        destination: destination.trim() || undefined,
        customerPhoneNumber: customerPhoneNumber.trim() || undefined,
        fareAmount: amount,
      });

      toast({
        title: t("tripSaved"),
        description: `${t("invoice")} ${created.invoiceNumber}`,
      });

      navigate("/driver/trips");
    } catch (e: any) {
      toast({ title: t("saveFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("newTrip")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <div className="space-y-4">
        <FormField label={t("invoiceNumber")} testId="trip-invoice">
          <Input
            data-testid="trip-invoice"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            placeholder="INV-0001"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("from")} testId="trip-origin-field">
            <Input
              data-testid="trip-origin"
              className="h-12 rounded-xl text-base"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder={t("from")}
            />
          </FormField>
          <FormField label={t("to")} testId="trip-destination-field">
            <Input
              data-testid="trip-destination"
              className="h-12 rounded-xl text-base"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={t("to")}
            />
          </FormField>
        </div>

        <FormField label={t("customerPhone")} testId="trip-customer-field">
          <Input
            data-testid="trip-customer-phone"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={customerPhoneNumber}
            onChange={(e) => setCustomerPhoneNumber(e.target.value)}
            placeholder="+966..."
            inputMode="tel"
          />
        </FormField>

        <FormField label={t("fare")} testId="trip-fare-field">
          <Input
            data-testid="trip-fare"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={fareAmount}
            onChange={(e) => setFareAmount(e.target.value)}
            placeholder="0"
            inputMode="numeric"
          />
        </FormField>

        <div className="pt-2 space-y-2">
          <Button
            data-testid="trip-save"
            className="h-12 w-full rounded-xl text-base"
            disabled={!canSave || createTrip.isPending}
            onClick={onSave}
          >
            {createTrip.isPending ? t("saving") : t("saveTrip")}
          </Button>
          <Button
            data-testid="trip-cancel"
            variant="ghost"
            className="h-10 w-full rounded-xl text-sm"
            onClick={() => navigate("/driver")}
          >
            {t("cancel")}
          </Button>
        </div>
      </div>
    </div>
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
