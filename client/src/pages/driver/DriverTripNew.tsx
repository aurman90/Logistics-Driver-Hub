import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateDriverTrip, useDriverMe, useUnreadCount } from "@/hooks/use-driver";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useI18n, useT, type Lang } from "@/lib/i18n";

const CITIES: Record<Lang, string[]> = {
  ar: [
    "الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "الدمام",
    "الخبر", "الظهران", "الطائف", "تبوك", "بريدة",
    "حائل", "أبها", "خميس مشيط", "جازان", "نجران",
    "الجبيل", "ينبع", "القصيم", "الأحساء", "عرعر",
    "سكاكا", "الباحة",
  ],
  en: [
    "Riyadh", "Jeddah", "Mecca", "Medina", "Dammam",
    "Khobar", "Dhahran", "Taif", "Tabuk", "Buraydah",
    "Hail", "Abha", "Khamis Mushait", "Jazan", "Najran",
    "Jubail", "Yanbu", "Qassim", "Al Ahsa", "Arar",
    "Sakaka", "Al Baha",
  ],
};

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
  const { lang, dir } = useI18n();
  const { data: me } = useDriverMe();
  const { data: unread } = useUnreadCount();
  const cities = CITIES[lang];

  const createTrip = useCreateDriverTrip();

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [weightTons, setWeightTons] = useState("");
  const [purchaseOrder, setPurchaseOrder] = useState("");

  const canSave = useMemo(() => invoiceNumber.trim().length >= 1, [invoiceNumber]);

  const onSave = async () => {
    try {
      const driverId = me?.id;
      if (!driverId) {
        toast({ title: t("driverDataUnavailable"), description: t("tryRelogin"), variant: "destructive" });
        navigate("/driver/login");
        return;
      }

      const created = await createTrip.mutateAsync({
        driverId,
        invoiceNumber: invoiceNumber.trim(),
        origin: origin || undefined,
        destination: destination || undefined,
        weightTons: weightTons.trim() || undefined,
        purchaseOrder: purchaseOrder.trim() || undefined,
        fareAmount: 0,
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
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9]/g, "");
              setInvoiceNumber(v);
            }}
            placeholder="0001"
            inputMode="numeric"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("from")} testId="trip-origin-field">
            <Select value={origin} onValueChange={setOrigin} dir={dir}>
              <SelectTrigger data-testid="trip-origin" className="h-12 rounded-xl text-base">
                <SelectValue placeholder={t("selectOrigin")} />
              </SelectTrigger>
              <SelectContent>
                {cities.map((city, i) => (
                  <SelectItem key={i} value={CITIES.ar[i]}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label={t("to")} testId="trip-destination-field">
            <Select value={destination} onValueChange={setDestination} dir={dir}>
              <SelectTrigger data-testid="trip-destination" className="h-12 rounded-xl text-base">
                <SelectValue placeholder={t("selectDestination")} />
              </SelectTrigger>
              <SelectContent>
                {cities.map((city, i) => (
                  <SelectItem key={i} value={CITIES.ar[i]}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>

        <FormField label={t("purchaseOrder")} testId="trip-purchase-order">
          <Input
            data-testid="trip-purchase-order"
            className="h-12 rounded-xl text-base"
            dir="ltr"
            value={purchaseOrder}
            onChange={(e) => {
              const v = e.target.value.replace(/[^a-zA-Z0-9\-_/ ]/g, "");
              setPurchaseOrder(v);
            }}
            placeholder={t("enterPurchaseOrder")}
          />
        </FormField>

        <FormField label={t("weightTons")} testId="trip-weight">
          <Input
            data-testid="trip-weight"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={weightTons}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.]/g, "");
              setWeightTons(v);
            }}
            placeholder={t("enterWeight")}
            inputMode="decimal"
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
