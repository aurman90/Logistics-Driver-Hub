import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { useRequestOtp, useVerifyOtp, useDriverSession } from "@/hooks/use-driver-auth";
import { useToast } from "@/hooks/use-toast";
import { Phone, ShieldCheck } from "lucide-react";

export default function DriverLogin() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: me, isLoading: sessionLoading } = useDriverSession();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();

  useEffect(() => {
    document.documentElement.setAttribute("dir", "rtl");
    return () => document.documentElement.removeAttribute("dir");
  }, []);

  useEffect(() => {
    if (!sessionLoading && me) {
      navigate("/driver");
    }
  }, [sessionLoading, me, navigate]);

  const canRequest = useMemo(() => phoneNumber.trim().length >= 7, [phoneNumber]);
  const canVerify = useMemo(() => code.trim().length >= 6 && phoneNumber.trim().length >= 7, [code, phoneNumber]);

  const onRequest = async () => {
    try {
      await requestOtp.mutateAsync({ phoneNumber });
      toast({
        title: "تم إرسال رمز التحقق",
        description: "أدخل رمز OTP المرسل إلى هاتفك.",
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
      toast({ title: "تم تسجيل الدخول", description: "مرحبًا بك!" });
      navigate("/driver");
    } catch (e: any) {
      toast({ title: "تعذر التحقق", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  return (
    <AppShell variant="driver" dir="rtl">
      <div className="flex min-h-[80dvh] items-center justify-center px-4">
        <div className="w-full max-w-sm animate-hemays-in">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
              <Phone className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold">تسجيل الدخول</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              أدخل رقم هاتفك لتلقي رمز التحقق
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium" data-testid="label-phone">رقم الهاتف</label>
              <Input
                data-testid="driver-phone-input"
                className="h-12 rounded-xl text-base ltr-numbers"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+966..."
                inputMode="tel"
              />
            </div>

            {step === "otp" && (
              <div className="space-y-3 rounded-xl bg-muted/50 p-4" data-testid="driver-otp-box">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>أدخل رمز التحقق</span>
                </div>
                <div className="flex justify-center">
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
              </div>
            )}

            {step === "phone" ? (
              <Button
                data-testid="driver-request-otp"
                className="h-12 w-full rounded-xl text-base"
                disabled={!canRequest || requestOtp.isPending}
                onClick={onRequest}
              >
                {requestOtp.isPending ? "جارٍ الإرسال..." : "إرسال رمز التحقق"}
              </Button>
            ) : (
              <div className="space-y-2">
                <Button
                  data-testid="driver-verify-otp"
                  className="h-12 w-full rounded-xl text-base"
                  disabled={!canVerify || verifyOtp.isPending}
                  onClick={onVerify}
                >
                  {verifyOtp.isPending ? "جارٍ التحقق..." : "تأكيد الدخول"}
                </Button>
                <Button
                  data-testid="driver-change-phone"
                  variant="ghost"
                  className="h-10 w-full rounded-xl text-sm"
                  onClick={() => {
                    setStep("phone");
                    setCode("");
                  }}
                >
                  تغيير الرقم
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
