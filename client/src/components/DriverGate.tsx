import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useDriverSession } from "@/hooks/use-driver-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";
import { useI18n, useT } from "@/lib/i18n";

export function DriverGate({ children }: { children: ReactNode }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const t = useT();
  const { dir } = useI18n();

  const { data: me, isLoading, isError, error } = useDriverSession();

  useEffect(() => {
    if (!isLoading && (me === null || me === undefined) && !isError) {
      navigate("/driver/login");
    }
  }, [isLoading, me, isError, navigate]);

  useEffect(() => {
    if (!isLoading && isError) {
      if (error) console.error(error);
      toast({
        title: t("loginRequired"),
        description: t("loginRequiredDesc"),
        variant: "destructive",
      });
      navigate("/driver/login");
    }
  }, [isLoading, isError, toast, navigate, error, t]);

  if (isLoading) {
    return (
      <div className="animate-hemays-in" dir={dir}>
        <Card className="glass rounded-2xl p-5">
          <div className="h-5 w-40 rounded-lg bg-muted animate-pulse" />
          <div className="mt-3 h-10 w-full rounded-xl bg-muted animate-pulse" />
          <div className="mt-2 h-10 w-11/12 rounded-xl bg-muted animate-pulse" />
        </Card>
      </div>
    );
  }

  if (me === null || me === undefined || isError) {
    return (
      <div className="animate-hemays-in" dir={dir}>
        <Card className="glass rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg">{t("verificationFailed")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("verificationFailedDesc")}
              </p>
              <div className="mt-4 flex gap-2">
                <Button data-testid="driver-gate-login" className="btn-shimmer rounded-2xl" onClick={() => navigate("/driver/login")}>
                  {t("login")}
                </Button>
                <Button data-testid="driver-gate-retry" variant="secondary" className="rounded-2xl" onClick={() => window.location.reload()}>
                  {t("retry")}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return <div dir={dir}>{children}</div>;
}
