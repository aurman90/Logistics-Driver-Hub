import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCreateDriverTrip, useDriverMe, useUnreadCount } from "@/hooks/use-driver";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

export default function DriverTripNew() {
  return (
    <AppShell variant="driver" dir="rtl">
      <DriverGate>
        <DriverTripNewInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverTripNewInner() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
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
        toast({ title: "بيانات السائق غير متاحة", description: "حاول إعادة تسجيل الدخول.", variant: "destructive" });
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
        title: "تم حفظ الرحلة",
        description: `فاتورة: ${created.invoiceNumber}`,
      });

      navigate("/driver/trips");
    } catch (e: any) {
      toast({ title: "تعذر الحفظ", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title="رحلة جديدة"
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <div className="space-y-4">
        <FormField label="رقم الفاتورة *" testId="trip-invoice">
          <Input
            data-testid="trip-invoice"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            placeholder="INV-0001"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="من" testId="trip-origin-field">
            <Input
              data-testid="trip-origin"
              className="h-12 rounded-xl text-base"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="الرياض"
            />
          </FormField>
          <FormField label="إلى" testId="trip-destination-field">
            <Input
              data-testid="trip-destination"
              className="h-12 rounded-xl text-base"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="جدة"
            />
          </FormField>
        </div>

        <FormField label="هاتف العميل" testId="trip-customer-field">
          <Input
            data-testid="trip-customer-phone"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={customerPhoneNumber}
            onChange={(e) => setCustomerPhoneNumber(e.target.value)}
            placeholder="+966..."
            inputMode="tel"
          />
        </FormField>

        <FormField label="الأجرة (SAR)" testId="trip-fare-field">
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
            {createTrip.isPending ? "جارٍ الحفظ..." : "حفظ الرحلة"}
          </Button>
          <Button
            data-testid="trip-cancel"
            variant="ghost"
            className="h-10 w-full rounded-xl text-sm"
            onClick={() => navigate("/driver")}
          >
            إلغاء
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
