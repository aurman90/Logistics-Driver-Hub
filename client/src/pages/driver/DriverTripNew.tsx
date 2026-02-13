import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCreateDriverTrip, useDriverMe, useUnreadCount } from "@/hooks/use-driver";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Receipt, Route, Wallet } from "lucide-react";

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
        title: "تم حفظ الرحلة بنجاح",
        description: `رقم الفاتورة: ${created.invoiceNumber}`,
      });

      // WhatsApp simulation note (UI)
      toast({
        title: "واتساب (محاكاة)",
        description: "تم إنشاء رسائل تلقائية حسب القوالب المفعّلة.",
      });

      navigate("/driver/trips");
    } catch (e: any) {
      toast({ title: "تعذر الحفظ", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <DriverTopBar
        title="تسجيل رحلة"
        subtitle="أدخل الحد الأدنى واحفظ فورًا."
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <Card className="glass rounded-3xl p-5 shadow-premium animate-hemays-in" data-testid="driver-new-trip-card">
        <div className="grid gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-accent/8 p-4 ring-1 ring-border">
            <div className="flex items-start gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-3xl bg-background/60 ring-1 ring-border">
                <Receipt className="h-5 w-5 text-foreground/75" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold">رقم الفاتورة (مطلوب)</div>
                <div className="text-xs text-muted-foreground">
                  يظهر في رسائل واتساب والإشعارات.
                </div>
              </div>
            </div>
            <Input
              data-testid="trip-invoice"
              className="control-lg mt-3 rounded-2xl bg-background/75 ring-1 ring-border focus:ring-4 focus:ring-ring/15 ltr-numbers"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="INV-0001"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نقطة الانطلاق" icon={<Route className="h-4 w-4" />}>
              <Input
                data-testid="trip-origin"
                className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="الرياض"
              />
            </Field>
            <Field label="الوجهة" icon={<Route className="h-4 w-4" />}>
              <Input
                data-testid="trip-destination"
                className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="جدة"
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="هاتف العميل (اختياري)" icon={<span className="ltr-numbers text-sm font-semibold">+?</span>}>
              <Input
                data-testid="trip-customer-phone"
                className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15 ltr-numbers"
                value={customerPhoneNumber}
                onChange={(e) => setCustomerPhoneNumber(e.target.value)}
                placeholder="+966..."
                inputMode="tel"
              />
            </Field>
            <Field label="الأجرة" icon={<Wallet className="h-4 w-4" />}>
              <Input
                data-testid="trip-fare"
                className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15 ltr-numbers"
                value={fareAmount}
                onChange={(e) => setFareAmount(e.target.value)}
                placeholder="0"
                inputMode="numeric"
              />
            </Field>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              data-testid="trip-save"
              className="btn-shimmer h-12 rounded-2xl shadow-premium"
              disabled={!canSave || createTrip.isPending}
              onClick={onSave}
            >
              {createTrip.isPending ? "جارٍ الحفظ..." : "حفظ الرحلة"}
            </Button>
            <Button
              data-testid="trip-cancel"
              variant="secondary"
              className="h-12 rounded-2xl"
              onClick={() => navigate("/driver")}
            >
              إلغاء
            </Button>
          </div>

          <div className="rounded-2xl bg-secondary/55 p-4 ring-1 ring-border">
            <div className="text-sm font-semibold">ماذا يحدث بعد الحفظ؟</div>
            <ul className="mt-2 list-disc pr-5 text-sm text-muted-foreground space-y-1">
              <li>يتم إنشاء رحلة جديدة في السجل.</li>
              <li>يتم إنشاء رسائل واتساب تلقائية حسب القوالب (محاكاة).</li>
              <li>يتم إنشاء إشعار للنظام ويمكن ظهوره للإدارة/السائق.</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-background/60 p-4 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <span className="grid h-8 w-8 place-items-center rounded-2xl bg-secondary ring-1 ring-border text-foreground/80">
          {icon}
        </span>
        {label}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}
