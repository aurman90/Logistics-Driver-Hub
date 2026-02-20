import { useMemo, useState, useEffect } from "react";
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
import { Calendar, WifiOff, Wifi } from "lucide-react";
import { savePendingTrip, isOnline } from "@/lib/offlineQueue";

const ORIGINS: Record<Lang, string[]> = {
  ar: [
    "مصنع ينبع",
    "مصنع المتحدة",
    "مصنع ام القرى",
    "مصنع العربية",
    "مستودع ينبع",
    "مستودع جدة",
  ],
  en: [
    "Yanbu Factory",
    "Al Muttahida Factory",
    "Umm Al Qura Factory",
    "Al Arabiya Factory",
    "Yanbu Warehouse",
    "Jeddah Warehouse",
  ],
};

const DESTINATIONS: Record<Lang, string[]> = {
  ar: [
    "مكة", "وسط جدة", "الخمرة", "الشعيبة", "الصناعية الثالث",
    "الصناعية الثانية", "عسفان", "ذهبان", "شمال جدة", "الحمدانية",
    "الميناء", "أملج", "ينبع", "شرما", "ضبا",
    "تبوك", "تروجينا", "رابغ", "المدينة المنورة", "أخرى",
  ],
  en: [
    "Mecca", "Central Jeddah", "Al Khumra", "Al Shuaiba", "Industrial 3rd",
    "Industrial 2nd", "Asfan", "Dhahban", "North Jeddah", "Al Hamdaniya",
    "The Port", "Amlaj", "Yanbu", "Sharma", "Duba",
    "Tabuk", "Trojena", "Rabigh", "Madinah", "Other",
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
  const origins = ORIGINS[lang];
  const destinations = DESTINATIONS[lang];

  const createTrip = useCreateDriverTrip();

  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [weightTons, setWeightTons] = useState("");
  const [fareAmount, setFareAmount] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [purchaseOrder, setPurchaseOrder] = useState("");
  const [dateMode, setDateMode] = useState<"now" | "custom">("now");
  const [customDate, setCustomDate] = useState("");
  const [online, setOnline] = useState(isOnline());
  const [savingOffline, setSavingOffline] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const canSave = useMemo(() => invoiceNumber.trim().length >= 1, [invoiceNumber]);

  const onSave = async () => {
    const driverId = me?.id;
    if (!driverId) {
      toast({ title: t("driverDataUnavailable"), description: t("tryRelogin"), variant: "destructive" });
      navigate("/driver/login");
      return;
    }

    const tripDate = dateMode === "custom" && customDate
      ? new Date(customDate)
      : new Date();

    const tripData = {
      driverId,
      invoiceNumber: invoiceNumber.trim(),
      origin: origin || undefined,
      destination: destination || undefined,
      weightTons: weightTons.trim() || undefined,
      purchaseOrder: purchaseOrder.trim() || undefined,
      fareAmount: parseFloat(fareAmount) || 0,
      customerPhoneNumber: customerPhone.trim() || undefined,
      tripDate,
    };

    if (!online) {
      try {
        setSavingOffline(true);
        await savePendingTrip({
          driverId,
          invoiceNumber: invoiceNumber.trim(),
          origin: origin || undefined,
          destination: destination || undefined,
          weightTons: weightTons.trim() || undefined,
          purchaseOrder: purchaseOrder.trim() || undefined,
          fareAmount: parseFloat(fareAmount) || 0,
          customerPhoneNumber: customerPhone.trim() || undefined,
          tripDate: tripDate.toISOString(),
        });
        toast({
          title: t("tripSavedOffline"),
          description: t("tripSavedOfflineDesc"),
        });
        navigate("/driver/trips");
      } catch (e: any) {
        toast({ title: t("saveFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
      } finally {
        setSavingOffline(false);
      }
      return;
    }

    try {
      const created = await createTrip.mutateAsync(tripData);
      toast({
        title: t("tripSaved"),
        description: `${t("invoice")} ${created.invoiceNumber}`,
      });
      navigate("/driver/trips");
    } catch (e: any) {
      try {
        await savePendingTrip({
          driverId,
          invoiceNumber: invoiceNumber.trim(),
          origin: origin || undefined,
          destination: destination || undefined,
          weightTons: weightTons.trim() || undefined,
          purchaseOrder: purchaseOrder.trim() || undefined,
          fareAmount: parseFloat(fareAmount) || 0,
          customerPhoneNumber: customerPhone.trim() || undefined,
          tripDate: tripDate.toISOString(),
        });
        toast({
          title: t("tripSavedOffline"),
          description: t("tripSavedOfflineDesc"),
        });
        navigate("/driver/trips");
      } catch {
        toast({ title: t("saveFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
      }
    }
  };

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("newTrip")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      {!online && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200" data-testid="offline-banner">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t("offlineMode")}</span>
        </div>
      )}

      <div className="space-y-4">
        <FormField label={t("invoiceNumber")} testId="trip-invoice">
          <Input
            data-testid="trip-invoice"
            className="h-12 rounded-xl text-base ltr-numbers"
            dir="ltr"
            value={invoiceNumber}
            onChange={(e) => {
              const v = e.target.value.replace(/[^a-zA-Z0-9\-]/g, "");
              setInvoiceNumber(v);
            }}
            placeholder="INV-0001"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label={t("from")} testId="trip-origin-field">
            <Select value={origin} onValueChange={setOrigin} dir={dir}>
              <SelectTrigger data-testid="trip-origin" className="h-12 rounded-xl text-base">
                <SelectValue placeholder={t("selectOrigin")} />
              </SelectTrigger>
              <SelectContent>
                {origins.map((place, i) => (
                  <SelectItem key={i} value={ORIGINS.ar[i]}>{place}</SelectItem>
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
                {destinations.map((place, i) => (
                  <SelectItem key={i} value={DESTINATIONS.ar[i]}>{place}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>

        <FormField label={t("tripDate")} testId="trip-date-field">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={dateMode === "now" ? "default" : "outline"}
              className="flex-1 h-12 rounded-xl text-base toggle-elevate"
              onClick={() => { setDateMode("now"); setCustomDate(""); }}
              data-testid="trip-date-now"
            >
              {t("now")}
            </Button>
            <Button
              type="button"
              variant={dateMode === "custom" ? "default" : "outline"}
              className="flex-1 h-12 rounded-xl text-base gap-2 toggle-elevate"
              onClick={() => setDateMode("custom")}
              data-testid="trip-date-custom"
            >
              <Calendar className="h-4 w-4" />
              {t("customDate")}
            </Button>
          </div>
          {dateMode === "custom" && (
            <Input
              data-testid="trip-date-input"
              type="date"
              className="mt-2 h-12 rounded-xl text-base ltr-numbers"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              dir="ltr"
            />
          )}
        </FormField>

        <FormField label={t("fareAmount")} testId="trip-fare">
          <Input
            data-testid="trip-fare"
            className="h-12 rounded-xl text-base ltr-numbers"
            value={fareAmount}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.]/g, "");
              setFareAmount(v);
            }}
            placeholder={t("enterFare")}
            inputMode="decimal"
          />
        </FormField>

        <FormField label={t("customerPhone")} testId="trip-customer-phone">
          <Input
            data-testid="trip-customer-phone"
            className="h-12 rounded-xl text-base ltr-numbers"
            dir="ltr"
            value={customerPhone}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9+]/g, "");
              setCustomerPhone(v);
            }}
            placeholder={t("enterCustomerPhone")}
            inputMode="tel"
          />
        </FormField>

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
            disabled={!canSave || createTrip.isPending || savingOffline}
            onClick={onSave}
          >
            {createTrip.isPending || savingOffline
              ? t("saving")
              : !online
                ? t("saveOffline")
                : t("saveTrip")
            }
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
