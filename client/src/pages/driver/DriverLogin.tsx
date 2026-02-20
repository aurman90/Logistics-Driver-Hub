import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { AppShell } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Button } from "@/components/ui/button";
import { useRequestOtp, useVerifyOtp, useDriverSession } from "@/hooks/use-driver-auth";
import { useToast } from "@/hooks/use-toast";
import { Phone, ShieldCheck, Languages, Shield } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n, useT } from "@/lib/i18n";

export default function DriverLogin() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const t = useT();
  const { lang, setLang, dir } = useI18n();

  const { data: me, isLoading: sessionLoading } = useDriverSession();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();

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
        title: t("otpSent"),
        description: t("otpSentDesc"),
      });
      setStep("otp");
    } catch (e: any) {
      toast({ title: t("sendFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
    }
  };

  const onVerify = async () => {
    try {
      const res = await verifyOtp.mutateAsync({ phoneNumber, code });
      if (!res.ok) {
        toast({ title: t("wrongCode"), description: t("wrongCodeDesc"), variant: "destructive" });
        return;
      }
      toast({ title: t("loginSuccess"), description: t("welcome") });
      navigate("/driver");
    } catch (e: any) {
      toast({ title: t("verifyFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
    }
  };

  return (
    <AppShell variant="driver" dir={dir}>
      <div className="flex min-h-[80dvh] items-center justify-center px-4">
        <div className="w-full max-w-sm animate-hemays-in">
          <div className="mb-2 flex items-center justify-end gap-1">
            <ThemeToggle />
            <Button
              data-testid="login-lang-toggle"
              variant="ghost"
              size="sm"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="gap-1.5 text-sm text-muted-foreground"
            >
              <Languages className="h-4 w-4" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </Button>
          </div>

          <div className="mb-8 text-center">
            <div className="mx-auto mb-4">
              <img src="/logo.png" alt="Homais" className="h-16 w-16 mx-auto rounded-2xl object-contain ring-1 ring-border shadow-sm bg-background" />
            </div>
            <h1 className="text-2xl font-semibold" data-testid="login-title">{t("login")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("loginSubtitle")}
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium" data-testid="label-phone">{t("phoneNumber")}</label>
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
                  <span>{t("enterOtp")}</span>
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
                {requestOtp.isPending ? t("sending") : t("sendOtp")}
              </Button>
            ) : (
              <div className="space-y-2">
                <Button
                  data-testid="driver-verify-otp"
                  className="h-12 w-full rounded-xl text-base"
                  disabled={!canVerify || verifyOtp.isPending}
                  onClick={onVerify}
                >
                  {verifyOtp.isPending ? t("verifying") : t("confirmLogin")}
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
                  {t("changeNumber")}
                </Button>
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-border text-center">
            <a
              href="/admin"
              data-testid="link-admin-login"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors"
            >
              <Shield className="h-4 w-4" />
              <span>{lang === "ar" ? "دخول الإداريين" : "Admin Login"}</span>
            </a>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
