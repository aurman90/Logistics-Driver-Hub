import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { useRequestOtp, useVerifyOtp, getDriverSession, clearDriverSession } from "@/hooks/use-driver-auth";
import { useToast } from "@/hooks/use-toast";
import { Phone, ShieldCheck, Sparkles } from "lucide-react";

export default function DriverLogin() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const session = getDriverSession();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState(session?.phoneNumber ?? "");
  const [code, setCode] = useState("");

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();

  useEffect(() => {
    document.documentElement.setAttribute("dir", "rtl");
    return () => document.documentElement.removeAttribute("dir");
  }, []);

  useEffect(() => {
    if (session) {
      // allow user to continue to dashboard quickly
      // but keep UI here as explicit action
    }
  }, [session]);

  const canRequest = useMemo(() => phoneNumber.trim().length >= 7, [phoneNumber]);
  const canVerify = useMemo(() => code.trim().length >= 4 && phoneNumber.trim().length >= 7, [code, phoneNumber]);

  const onRequest = async () => {
    try {
      await requestOtp.mutateAsync({ phoneNumber });
      toast({
        title: "تم إرسال رمز (محاكاة)",
        description: "أدخل رمز OTP للتأكيد. (في وضع المحاكاة قد يكون ثابتًا أو معروضًا في السيرفر)",
      });
      setStep("otp");
    } catch (e: any) {
      toast({ title: "تعذر الإرسال", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  const onVerify = async () => {
    try {
      const res = await verifyOtp.mutateAsync({ phoneNumber, code });
      if (!res.ok) {
        toast({ title: "رمز غير صحيح", description: "تحقق من الرمز وحاول مرة أخرى.", variant: "destructive" });
        return;
      }
      toast({ title: "تم تسجيل الدخول", description: "مرحبًا بك! جاري تحويلك للوحة السائق." });
      navigate("/driver");
    } catch (e: any) {
      toast({ title: "تعذر التحقق", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  return (
    <AppShell variant="driver" dir="rtl">
      <div className="mx-auto max-w-md">
        <div className="mb-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary/70 px-3 py-1.5 ring-1 ring-border">
            <Sparkles className="h-4 w-4 text-foreground/80" />
            <span className="text-xs font-semibold text-foreground/80">واجهة السائق — تسجيل OTP</span>
          </div>
          <h1 className="mt-3 text-2xl">تسجيل دخول سريع</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            أدخل رقم هاتفك ثم رمز OTP. لا توجد رسائل SMS في وضع المحاكاة.
          </p>
        </div>

        <Card className="glass rounded-3xl p-5 shadow-float animate-hemays-in" data-testid="driver-login-card">
          <div className="flex items-start gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-3xl bg-gradient-to-br from-primary/18 to-accent/12 ring-1 ring-border">
              <Phone className="h-5 w-5 text-foreground/75" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold">رقم الهاتف</div>
              <div className="text-xs text-muted-foreground">
                مثال: <span className="ltr-numbers">+9665xxxxxxx</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3">
            <Input
              data-testid="driver-phone-input"
              className="control-lg rounded-2xl bg-background/70 ring-1 ring-border focus:border-primary focus:ring-4 focus:ring-ring/15"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+966..."
              inputMode="tel"
            />

            {step === "otp" && (
              <div className="rounded-2xl bg-secondary/55 p-4 ring-1 ring-border" data-testid="driver-otp-box">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-foreground/75" />
                  <div className="text-sm font-semibold">أدخل رمز OTP</div>
                </div>
                <div className="mt-3 flex justify-center">
                  <InputOTP
                    data-testid="driver-otp-input"
                    maxLength={6}
                    value={code}
                    onChange={(v) => setCode(v)}
                  >
                    <InputOTPGroup dir="ltr">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <InputOTPSlot key={i} index={i} />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <div className="mt-3 text-center text-xs text-muted-foreground">
                  (محاكاة) — الرمز قد يكون ثابتًا حسب إعدادات السيرفر.
                </div>
              </div>
            )}

            <div className="grid gap-2">
              {step === "phone" ? (
                <Button
                  data-testid="driver-request-otp"
                  className="btn-shimmer h-12 rounded-2xl shadow-premium"
                  disabled={!canRequest || requestOtp.isPending}
                  onClick={onRequest}
                >
                  {requestOtp.isPending ? "جارٍ الإرسال..." : "إرسال رمز OTP"}
                </Button>
              ) : (
                <Button
                  data-testid="driver-verify-otp"
                  className="btn-shimmer h-12 rounded-2xl shadow-premium"
                  disabled={!canVerify || verifyOtp.isPending}
                  onClick={onVerify}
                >
                  {verifyOtp.isPending ? "جارٍ التحقق..." : "تأكيد الدخول"}
                </Button>
              )}

              <Button
                data-testid="driver-change-phone"
                variant="secondary"
                className="h-12 rounded-2xl"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                }}
              >
                تغيير الرقم
              </Button>

              <Button
                data-testid="driver-clear-session"
                variant="ghost"
                className="h-12 rounded-2xl"
                onClick={() => {
                  clearDriverSession();
                  toast({ title: "تم مسح الجلسة", description: "يمكنك تسجيل الدخول من جديد." });
                }}
              >
                مسح الجلسة المحلية
              </Button>

              {session && (
                <Button
                  data-testid="driver-continue"
                  className="h-12 rounded-2xl"
                  onClick={() => navigate("/driver")}
                >
                  متابعة إلى لوحة السائق
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
