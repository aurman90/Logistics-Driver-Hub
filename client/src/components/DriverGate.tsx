import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useDriverMe } from "@/hooks/use-driver";
import { getDriverSession } from "@/hooks/use-driver-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

export function DriverGate({ children }: { children: ReactNode }) {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const session = getDriverSession();
  const { data: me, isLoading, isError, error } = useDriverMe();

  useEffect(() => {
    // If no local driver session, always go to driver login
    if (!session) {
      navigate("/driver/login");
      return;
    }
  }, [session, navigate]);

  useEffect(() => {
    if (!isLoading && (isError || me === null)) {
      if (error) console.error(error);
      toast({
        title: "يلزم تسجيل الدخول",
        description: "يرجى تسجيل الدخول برقم الهاتف لإكمال المتابعة.",
        variant: "destructive",
      });
      navigate("/driver/login");
    }
  }, [isLoading, isError, me, toast, navigate, error]);

  if (!session) return null;

  if (isLoading) {
    return (
      <div className="animate-hemays-in" dir="rtl">
        <Card className="glass rounded-2xl p-5">
          <div className="h-5 w-40 rounded-lg bg-muted animate-pulse" />
          <div className="mt-3 h-10 w-full rounded-xl bg-muted animate-pulse" />
          <div className="mt-2 h-10 w-11/12 rounded-xl bg-muted animate-pulse" />
        </Card>
      </div>
    );
  }

  if (me === null || isError) {
    return (
      <div className="animate-hemays-in" dir="rtl">
        <Card className="glass rounded-2xl p-6">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg">تعذر التحقق من الحساب</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                حدثت مشكلة أثناء تحميل بيانات السائق. حاول تسجيل الدخول مجددًا.
              </p>
              <div className="mt-4 flex gap-2">
                <Button data-testid="driver-gate-login" className="btn-shimmer rounded-2xl" onClick={() => navigate("/driver/login")}>
                  تسجيل الدخول
                </Button>
                <Button data-testid="driver-gate-retry" variant="secondary" className="rounded-2xl" onClick={() => window.location.reload()}>
                  إعادة المحاولة
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return <div dir="rtl">{children}</div>;
}
